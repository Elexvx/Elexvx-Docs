import { spawn } from 'node:child_process';
import net from 'node:net';
import { DEV_HOST, DEV_PORT, FORBIDDEN_REPLICA_PORT, ROOT_DIR } from './constants.mjs';

const activeDevServers = new Set();

export async function stopAllDevServers() {
  await Promise.allSettled([...activeDevServers].map(server => server.stop()));
}

export function isPortListening(host, port, timeoutMs = 800) {
  return new Promise(resolve => {
    const socket = new net.Socket();
    let settled = false;
    const done = result => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
    socket.connect(port, host);
  });
}

async function waitForHttpReady(url, timeoutMs, childState) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    if (childState.exited) {
      throw new Error(
        `pnpm dev exited early with code ${childState.code} (signal ${childState.signal}). Logs:\n${childState.logs.join('')}`,
      );
    }
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status >= 200 && res.status < 400) {
        return res.status;
      }
      lastError = new Error(`Unexpected HTTP status ${res.status} from ${url}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise(r => setTimeout(r, 350));
  }
  throw new Error(
    `Timed out waiting for ${url} after ${timeoutMs}ms (${lastError?.message || 'no response'}). Logs:\n${childState.logs.join('')}`,
  );
}

export async function startDevServer({
  cwd = ROOT_DIR,
  host = DEV_HOST,
  port = DEV_PORT,
  forbiddenPort = FORBIDDEN_REPLICA_PORT,
  reuseDev = false,
  timeoutMs = 60000,
} = {}) {
  if (await isPortListening(host, forbiddenPort)) {
    throw new Error(`Forbidden replica port ${host}:${forbiddenPort} is already listening before starting pnpm dev`);
  }

  const alreadyListening = await isPortListening(host, port);
  const origin = `http://${host}:${port}`;

  if (alreadyListening) {
    if (!reuseDev) {
      throw new Error(
        `Port ${host}:${port} is already listening. Stop the existing process or pass --reuse-dev to probe it safely.`,
      );
    }
    const res = await fetch(`${origin}/`);
    if (res.status !== 200) {
      throw new Error(`Existing server at ${origin}/ returned HTTP ${res.status}, expected 200`);
    }
    if (await isPortListening(host, forbiddenPort)) {
      throw new Error(`Forbidden replica port ${host}:${forbiddenPort} is listening alongside ${origin}`);
    }
    return {
      origin,
      managed: false,
      pid: null,
      logs: [],
      checkForbiddenPortClosed: async () => !(await isPortListening(host, forbiddenPort)),
      stop: async () => {},
    };
  }

  const child = spawn('pnpm', ['dev'], {
    cwd,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      CI: '1',
    },
  });

  const childState = {
    exited: false,
    code: null,
    signal: null,
    logs: [],
  };

  const appendLog = chunk => {
    childState.logs.push(chunk.toString('utf8'));
    if (childState.logs.length > 120) {
      childState.logs.shift();
    }
  };
  child.stdout?.on('data', appendLog);
  child.stderr?.on('data', appendLog);

  const exitPromise = new Promise(resolve => {
    child.once('exit', (code, signal) => {
      childState.exited = true;
      childState.code = code;
      childState.signal = signal;
      resolve();
    });
  });

  let stopPromise = null;
  let handle = null;

  const stop = async () => {
    if (handle) activeDevServers.delete(handle);
    if (stopPromise) return stopPromise;
    stopPromise = (async () => {
      if (childState.exited || !child.pid) return;
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        try {
          child.kill('SIGTERM');
        } catch {
          // already exited
        }
      }
      await Promise.race([
        exitPromise,
        new Promise(r => setTimeout(r, 2500)),
      ]);
      if (!childState.exited && child.pid) {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {
          try {
            child.kill('SIGKILL');
          } catch {
            // already exited
          }
        }
        await Promise.race([
          exitPromise,
          new Promise(r => setTimeout(r, 1500)),
        ]);
      }
    })();
    return stopPromise;
  };

  handle = {
    origin,
    managed: true,
    pid: child.pid,
    getLogs: () => childState.logs.join(''),
    checkForbiddenPortClosed: async () => !(await isPortListening(host, forbiddenPort)),
    stop,
  };
  activeDevServers.add(handle);
  exitPromise.then(() => {
    if (handle) activeDevServers.delete(handle);
  });

  try {
    await waitForHttpReady(`${origin}/`, timeoutMs, childState);
    if (await isPortListening(host, forbiddenPort)) {
      throw new Error(`Forbidden replica port ${host}:${forbiddenPort} started during pnpm dev`);
    }
  } catch (err) {
    await stop();
    throw err;
  }

  return handle;
}
