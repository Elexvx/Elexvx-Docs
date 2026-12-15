import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const activeStaticServers = new Set();

export async function stopAllStaticServers() {
  await Promise.allSettled([...activeStaticServers].map(handle => handle.close()));
}

export const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.yaml': 'application/yaml; charset=utf-8',
  '.yml': 'application/yaml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mdx': 'text/markdown; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
});

function resolveStaticTarget(rootDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const normalized = path.posix.normalize(decoded);
  const rel = normalized.replace(/^\/+/, '');
  const resolvedRoot = path.resolve(rootDir);

  const candidates = [];
  if (!rel) {
    candidates.push(path.join(resolvedRoot, 'index.html'));
  } else {
    const exact = path.resolve(resolvedRoot, rel);
    if (exact === resolvedRoot || exact.startsWith(resolvedRoot + path.sep)) {
      candidates.push(exact);
      candidates.push(path.join(exact, 'index.html'));
      if (!path.extname(exact)) {
        candidates.push(`${exact}.html`);
      }
    }
  }

  for (const candidate of candidates) {
    if (candidate !== resolvedRoot && !candidate.startsWith(resolvedRoot + path.sep)) {
      continue;
    }
    try {
      const stat = fs.statSync(candidate);
      if (stat.isFile()) {
        return candidate;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

function findNotFoundPage(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  for (const rel of ['404.html', path.join('404', 'index.html')]) {
    const p = path.join(resolvedRoot, rel);
    try {
      if (fs.statSync(p).isFile()) return p;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function startStaticServer({
  rootDir = null,
  fixtures = null,
  host = '127.0.0.1',
  port = 0,
} = {}) {
  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url || '/', `http://${host}`);
    const pathname = urlObj.pathname;

    if (fixtures && Object.prototype.hasOwnProperty.call(fixtures, pathname)) {
      const entry = fixtures[pathname];
      const status = typeof entry === 'object' && entry !== null ? (entry.status ?? 200) : 200;
      const contentType = typeof entry === 'object' && entry !== null
        ? (entry.contentType ?? 'text/html; charset=utf-8')
        : 'text/html; charset=utf-8';
      const body = typeof entry === 'object' && entry !== null ? (entry.body ?? '') : String(entry);
      res.writeHead(status, { 'Content-Type': contentType });
      res.end(body);
      return;
    }

    if (!rootDir || !fs.existsSync(rootDir)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const filePath = resolveStaticTarget(rootDir, pathname);
    if (filePath) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = fs.readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': String(data.length),
      });
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(data);
      }
      return;
    }

    const notFoundFile = findNotFoundPage(rootDir);
    if (notFoundFile) {
      const data = fs.readFileSync(notFoundFile);
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': String(data.length),
      });
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(data);
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const origin = `http://${host}:${actualPort}`;

  let closePromise = null;
  let handle = null;
  const close = () => {
    if (handle) activeStaticServers.delete(handle);
    if (closePromise) return closePromise;
    closePromise = new Promise(resolve => {
      server.close(() => resolve());
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
    });
    return closePromise;
  };

  handle = {
    server,
    host,
    port: actualPort,
    origin,
    close,
  };
  activeStaticServers.add(handle);
  server.once('close', () => {
    if (handle) activeStaticServers.delete(handle);
  });

  return handle;
}
