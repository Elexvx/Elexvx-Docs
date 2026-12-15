import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KEY_DEFS = {
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  Home: { key: 'Home', code: 'Home', keyCode: 36 },
  End: { key: 'End', code: 'End', keyCode: 35 },
  ' ': { key: ' ', code: 'Space', keyCode: 32 },
};

function modifierMask(modifiers = []) {
  let mask = 0;
  for (const mod of modifiers) {
    const m = String(mod).toLowerCase();
    if (m === 'alt') mask |= 1;
    else if (m === 'control' || m === 'ctrl') mask |= 2;
    else if (m === 'meta' || m === 'command' || m === 'cmd') mask |= 4;
    else if (m === 'shift') mask |= 8;
  }
  return mask;
}

function resolveKeyDef(key) {
  if (KEY_DEFS[key]) return KEY_DEFS[key];
  if (key.length === 1) {
    const upper = key.toUpperCase();
    const code = /[A-Z]/.test(upper) ? `Key${upper}` : /[0-9]/.test(upper) ? `Digit${upper}` : '';
    return { key, code, keyCode: upper.charCodeAt(0) };
  }
  return { key, code: key, keyCode: 0 };
}

class CdpConnection {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.eventHandlers = new Set();
    this.closed = false;

    this.ready = new Promise((resolve, reject) => {
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = err => {
        cleanup();
        reject(err instanceof Error ? err : new Error(String(err?.message || 'WebSocket connection failed')));
      };
      const cleanup = () => {
        this.ws.removeEventListener('open', onOpen);
        this.ws.removeEventListener('error', onError);
      };
      this.ws.addEventListener('open', onOpen);
      this.ws.addEventListener('error', onError);
    });

    this.ws.addEventListener('message', event => {
      let msg;
      try {
        msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
      } catch {
        return;
      }
      if (typeof msg.id === 'number') {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message} (${msg.error.code})`));
          } else {
            entry.resolve(msg.result || {});
          }
        }
      } else if (msg.method) {
        for (const fn of this.eventHandlers) {
          try {
            fn(msg);
          } catch {
            // keep event dispatch resilient
          }
        }
      }
    });

    this.ws.addEventListener('close', () => {
      this.closed = true;
      for (const [, entry] of this.pending) {
        entry.reject(new Error(`CDP WebSocket closed while awaiting ${entry.method}`));
      }
      this.pending.clear();
    });
  }

  onEvent(handler) {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  send(method, params = {}, sessionId = undefined) {
    if (this.closed) {
      return Promise.reject(new Error(`CDP WebSocket already closed (${method})`));
    }
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    this.closed = true;
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function serializeEvalArg(arg) {
  return arg === undefined ? 'undefined' : JSON.stringify(arg);
}

class CdpPage {
  constructor(conn, sessionId, targetId, browserContextId = null) {
    this.conn = conn;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.browserContextId = browserContextId;
    this.mainFrameId = targetId;
    this._closed = false;
    this._consoleErrors = [];
    this._pageErrors = [];
    this._failedRequests = [];
    this._requests = new Map();
    this._loadResolvers = [];
    this._lastDocumentStatus = null;
    this._lastDocumentUrl = null;
    this._viewport = { width: 1280, height: 720 };

    this._unsubscribe = conn.onEvent(msg => {
      if (msg.sessionId !== this.sessionId) return;
      const { method, params } = msg;

      if (method === 'Runtime.consoleAPICalled' && params?.type === 'error') {
        const text = (params.args || [])
          .map(a => (a.value !== undefined ? String(a.value) : a.description || a.type || ''))
          .join(' ');
        this._consoleErrors.push(text || 'console.error');
      } else if (method === 'Log.entryAdded' && params?.entry?.level === 'error') {
        this._consoleErrors.push(params.entry.text || 'Log.entryAdded error');
      } else if (method === 'Runtime.exceptionThrown') {
        const details = params?.exceptionDetails;
        const msgText = details?.exception?.description || details?.text || 'Uncaught exception';
        this._pageErrors.push(msgText);
      } else if (method === 'Network.requestWillBeSent') {
        this._requests.set(params.requestId, {
          url: params.request?.url || '',
          method: params.request?.method || 'GET',
          resourceType: params.type || 'Other',
          frameId: params.frameId,
        });
      } else if (method === 'Network.responseReceived') {
        const reqInfo = this._requests.get(params.requestId) || {};
        const status = params.response?.status;
        const url = params.response?.url || reqInfo.url || '';
        const resourceType = params.type || reqInfo.resourceType || 'Other';
        if (resourceType === 'Document' && (!this.mainFrameId || params.frameId === this.mainFrameId)) {
          this._lastDocumentStatus = status;
          this._lastDocumentUrl = url;
        }
        if (typeof status === 'number' && status >= 400) {
          this._failedRequests.push({
            url,
            status,
            method: reqInfo.method || 'GET',
            resourceType,
          });
        }
      } else if (method === 'Network.loadingFailed') {
        if (!params.canceled) {
          const reqInfo = this._requests.get(params.requestId) || {};
          this._failedRequests.push({
            url: reqInfo.url || '',
            status: 0,
            method: reqInfo.method || 'GET',
            resourceType: params.type || reqInfo.resourceType || 'Other',
            errorText: params.errorText || 'net::ERR_FAILED',
          });
        }
      } else if (method === 'Page.loadEventFired') {
        const pending = this._loadResolvers.splice(0);
        for (const r of pending) r();
      }
    });
  }

  async init() {
    await this.conn.send('Page.enable', {}, this.sessionId);
    await this.conn.send('Runtime.enable', {}, this.sessionId);
    await this.conn.send('Network.enable', {}, this.sessionId);
    await this.conn.send('Log.enable', {}, this.sessionId);
    await this.conn.send('DOM.enable', {}, this.sessionId);
    const frameTree = await this.conn.send('Page.getFrameTree', {}, this.sessionId);
    if (frameTree?.frameTree?.frame?.id) {
      this.mainFrameId = frameTree.frameTree.frame.id;
    }
    await this.setViewport(this._viewport);
  }

  consoleErrors() {
    return [...this._consoleErrors];
  }

  pageErrors() {
    return [...this._pageErrors];
  }

  failedRequests() {
    return [...this._failedRequests];
  }

  clearDiagnostics() {
    this._consoleErrors = [];
    this._pageErrors = [];
    this._failedRequests = [];
  }

  async evaluate(fnOrExpr, ...args) {
    const expression =
      typeof fnOrExpr === 'function'
        ? `(${fnOrExpr.toString()})(${args.map(serializeEvalArg).join(',')})`
        : String(fnOrExpr);
    const res = await this.conn.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise: true,
        returnByValue: true,
      },
      this.sessionId,
    );
    if (res.exceptionDetails) {
      const text =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Evaluation exception';
      throw new Error(text);
    }
    return res.result?.value;
  }

  async evaluateOnNewDocument(fnOrSource, ...args) {
    const source =
      typeof fnOrSource === 'function'
        ? `(${fnOrSource.toString()})(${args.map(serializeEvalArg).join(',')});`
        : String(fnOrSource);
    await this.conn.send('Page.addScriptToEvaluateOnNewDocument', { source }, this.sessionId);
  }

  async setViewport({ width, height, deviceScaleFactor = 1, mobile = width <= 500 }) {
    this._viewport = { width, height };
    await this.conn.send(
      'Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor, mobile },
      this.sessionId,
    );
  }

  async emulateMedia({ reducedMotion = null } = {}) {
    const features = [];
    if (reducedMotion !== null && reducedMotion !== undefined) {
      features.push({ name: 'prefers-reduced-motion', value: reducedMotion });
    }
    await this.conn.send('Emulation.setEmulatedMedia', { features }, this.sessionId);
  }

  _waitForLoad(timeoutMs = 25000) {
    let timer = null;
    let onLoad = null;
    let canceled = false;

    const loadEventPromise = new Promise((resolve, reject) => {
      onLoad = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        resolve();
      };
      this._loadResolvers.push(onLoad);
      timer = setTimeout(() => {
        timer = null;
        const idx = this._loadResolvers.indexOf(onLoad);
        if (idx >= 0) this._loadResolvers.splice(idx, 1);
        reject(new Error(`Timed out waiting for Page.loadEventFired after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    const cancel = () => {
      if (canceled) return;
      canceled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (onLoad) {
        const idx = this._loadResolvers.indexOf(onLoad);
        if (idx >= 0) this._loadResolvers.splice(idx, 1);
        onLoad();
      }
    };

    const promise = (async () => {
      await loadEventPromise;
      if (canceled) return;
      await this.waitForFunction(() => document.readyState === 'complete', {
        timeout: Math.min(timeoutMs, 10000),
      });
      if (canceled) return;
      await new Promise(r => setTimeout(r, 80));
    })();

    promise.catch(() => {});

    return { promise, cancel };
  }

  async goto(url, { timeout = 25000 } = {}) {
    this._lastDocumentStatus = null;
    this._lastDocumentUrl = null;
    const waiter = this._waitForLoad(timeout);
    try {
      const nav = await this.conn.send('Page.navigate', { url }, this.sessionId);
      if (nav.errorText) {
        throw new Error(`Navigation error for ${url}: ${nav.errorText}`);
      }
      await waiter.promise;
    } catch (err) {
      waiter.cancel();
      throw err;
    }
    const currentUrl = await this.url();
    return {
      status: this._lastDocumentStatus ?? 200,
      url: currentUrl,
    };
  }

  async reload({ timeout = 25000 } = {}) {
    this._lastDocumentStatus = null;
    const waiter = this._waitForLoad(timeout);
    try {
      await this.conn.send('Page.reload', {}, this.sessionId);
      await waiter.promise;
    } catch (err) {
      waiter.cancel();
      throw err;
    }
    return {
      status: this._lastDocumentStatus ?? 200,
      url: await this.url(),
    };
  }

  async url() {
    return this.evaluate(() => window.location.href);
  }

  async waitForSelector(selector, { timeout = 15000, visible = false } = {}) {
    const ok = await this.waitForFunction(
      (sel, mustBeVisible) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        if (!mustBeVisible) return true;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      },
      { timeout },
      selector,
      visible,
    );
    if (!ok) {
      throw new Error(`waitForSelector timed out: ${selector}`);
    }
  }

  async waitForFunction(fn, { timeout = 15000, polling = 60 } = {}, ...args) {
    const deadline = Date.now() + timeout;
    let lastErr = null;
    while (Date.now() < deadline) {
      try {
        const res = await this.evaluate(fn, ...args);
        if (res) return res;
      } catch (err) {
        lastErr = err;
      }
      await new Promise(r => setTimeout(r, polling));
    }
    throw new Error(
      `waitForFunction timed out after ${timeout}ms${lastErr ? `: ${lastErr.message}` : ''}`,
    );
  }

  async _getElementCenter(selector) {
    await this.waitForSelector(selector, { timeout: 15000, visible: true });
    const rect = await this.evaluate(sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
    }, selector);
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      throw new Error(`Element has zero bounding box: ${selector}`);
    }
    return rect;
  }

  async pointerMove(x, y) {
    await this.conn.send(
      'Input.dispatchMouseEvent',
      { type: 'mouseMoved', x, y, pointerType: 'mouse' },
      this.sessionId,
    );
  }

  async hover(selector) {
    const center = await this._getElementCenter(selector);
    await this.pointerMove(center.x, center.y);
    return center;
  }

  async clickAt(x, y, { clickCount = 1 } = {}) {
    await this.conn.send(
      'Input.dispatchMouseEvent',
      { type: 'mouseMoved', x, y, pointerType: 'mouse' },
      this.sessionId,
    );
    await this.conn.send(
      'Input.dispatchMouseEvent',
      { type: 'mousePressed', x, y, button: 'left', clickCount, pointerType: 'mouse' },
      this.sessionId,
    );
    await this.conn.send(
      'Input.dispatchMouseEvent',
      { type: 'mouseReleased', x, y, button: 'left', clickCount, pointerType: 'mouse' },
      this.sessionId,
    );
  }

  async click(selector) {
    const center = await this._getElementCenter(selector);
    await this.clickAt(center.x, center.y);
    return center;
  }

  async focus(selector) {
    await this.waitForSelector(selector, { timeout: 15000 });
    await this.evaluate(sel => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`Missing element to focus: ${sel}`);
      el.focus();
    }, selector);
  }

  async type(selector, text) {
    await this.click(selector);
    await this.focus(selector);
    await this.conn.send('Input.insertText', { text: String(text) }, this.sessionId);
  }

  async clearAndType(selector, text) {
    await this.click(selector);
    await this.evaluate(sel => {
      const el = document.querySelector(sel);
      if (el) {
        el.focus();
      }
      if (el && 'value' in el) {
        const proto = Object.getPrototypeOf(el);
        const desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc?.set) desc.set.call(el, '');
        else el.value = '';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, selector);
    if (text) {
      await this.evaluate(sel => {
        const el = document.querySelector(sel);
        if (el && document.activeElement !== el) el.focus();
      }, selector);
      await this.conn.send('Input.insertText', { text: String(text) }, this.sessionId);
    }
  }

  async pressKey(key, { modifiers = [] } = {}) {
    const def = resolveKeyDef(key);
    const modMask = modifierMask(modifiers);
    const payload = {
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      nativeVirtualKeyCode: def.keyCode,
      modifiers: modMask,
    };
    const isEnter = def.key === 'Enter' && modMask === 0;
    const text = isEnter ? '\r' : def.key.length === 1 && modMask === 0 ? def.key : undefined;
    await this.conn.send(
      'Input.dispatchKeyEvent',
      {
        ...payload,
        type: text !== undefined ? 'keyDown' : 'rawKeyDown',
        ...(text !== undefined ? { text, unmodifiedText: text } : {}),
      },
      this.sessionId,
    );
    await this.conn.send(
      'Input.dispatchKeyEvent',
      { ...payload, type: 'keyUp' },
      this.sessionId,
    );
  }

  async grantClipboardPermissions(origin) {
    const ctxParam = this.browserContextId ? { browserContextId: this.browserContextId } : {};
    try {
      await this.conn.send('Browser.setPermission', {
        permission: { name: 'clipboard-write' },
        setting: 'granted',
        origin,
        ...ctxParam,
      });
      await this.conn.send('Browser.setPermission', {
        permission: { name: 'clipboard-read' },
        setting: 'granted',
        origin,
        ...ctxParam,
      });
    } catch {
      try {
        await this.conn.send('Browser.grantPermissions', {
          origin,
          permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
          ...ctxParam,
        });
      } catch {
        // Fallback: ignore if browser binary rejects permission grant
      }
    }
  }

  async close() {
    if (this._closed) return;
    this._closed = true;
    const pending = this._loadResolvers.splice(0);
    for (const r of pending) r();
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
    if (this.targetId) {
      await this.conn.send('Target.closeTarget', { targetId: this.targetId }).catch(() => {});
    }
    if (this.browserContextId) {
      await this.conn
        .send('Target.disposeBrowserContext', { browserContextId: this.browserContextId })
        .catch(() => {});
    }
  }
}

export async function launchCdpBrowser({ executablePath, userDataDir, viewport = { width: 1280, height: 720 } }) {
  fs.mkdirSync(userDataDir, { recursive: true });
  const isHeadlessShell = path.basename(executablePath).includes('headless');
  const args = [
    isHeadlessShell ? '--headless' : '--headless=new',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    `--window-size=${viewport.width},${viewport.height}`,
    'about:blank',
  ];

  const child = spawn(executablePath, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const exitPromise = new Promise(resolve => {
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });

  let stderrBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chrome DevTools WS URL. Stderr:\n${stderrBuf}`));
    }, 15000);

    const onData = chunk => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        child.stderr?.off('data', onData);
        resolve(match[1]);
      }
    };

    child.stderr?.on('data', onData);
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely (${code}) before DevTools ready. Stderr:\n${stderrBuf}`));
    });
  });

  const conn = new CdpConnection(wsUrl);
  await conn.ready;

  const pages = new Set();
  let closePromise = null;

  const newPage = async () => {
    const { browserContextId } = await conn.send('Target.createBrowserContext', {
      disposeOnDetach: true,
    });
    const created = await conn.send('Target.createTarget', {
      url: 'about:blank',
      browserContextId,
    });
    const attached = await conn.send('Target.attachToTarget', {
      targetId: created.targetId,
      flatten: true,
    });
    const page = new CdpPage(conn, attached.sessionId, created.targetId, browserContextId);
    const origPageClose = page.close.bind(page);
    page.close = async () => {
      pages.delete(page);
      await origPageClose();
    };
    await page.init();
    await page.setViewport(viewport);
    pages.add(page);
    return page;
  };

  const close = () => {
    if (closePromise) return closePromise;
    closePromise = (async () => {
      for (const p of [...pages]) {
        await p.close().catch(() => {});
      }
      try {
        await Promise.race([
          conn.send('Browser.close'),
          new Promise(r => setTimeout(r, 1000)),
        ]);
      } catch {
        // ignore
      }
      conn.close();
      if (!child.killed && child.exitCode === null) {
        try {
          child.kill('SIGTERM');
        } catch {
          // ignore
        }
        await Promise.race([exitPromise, new Promise(r => setTimeout(r, 1500))]);
        if (child.exitCode === null) {
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
          await Promise.race([exitPromise, new Promise(r => setTimeout(r, 1500))]);
        }
      } else {
        await exitPromise;
      }
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {
        // ignore residual cleanup errors after exit
      }
    })();
    return closePromise;
  };

  return {
    driver: 'cdp',
    executablePath,
    newPage,
    close,
  };
}
