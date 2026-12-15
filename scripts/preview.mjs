import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

const distDir = path.resolve(process.cwd(), 'dist');
const host = '127.0.0.1';
const DEFAULT_PREVIEW_PORT = 4173;
const MAX_TCP_PORT = 65535;

function parsePort(raw) {
  if (raw === undefined || raw === '') {
    return DEFAULT_PREVIEW_PORT;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    console.error(`Invalid PORT value "${raw}". Expected an integer between 0 and ${MAX_TCP_PORT}.`);
    process.exit(1);
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_TCP_PORT) {
    console.error(`Invalid PORT value "${raw}". Expected an integer between 0 and ${MAX_TCP_PORT}.`);
    process.exit(1);
  }
  return parsed;
}

const port = parsePort(process.env.PORT);

const mimeTypes = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.yaml': 'application/yaml; charset=utf-8',
  '.yml': 'application/yaml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
});

function resolveFile(urlPath) {
  let clean;
  try {
    clean = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (clean.includes('\0')) return null;
  if (clean.split(/[/\\]/).includes('..')) return null;

  const safePath = path.normalize(clean).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.resolve(distDir, '.' + path.sep + safePath);
  if (candidate !== distDir && !candidate.startsWith(distDir + path.sep)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  const indexCandidate = path.join(candidate, 'index.html');
  if (fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) {
    return indexCandidate;
  }
  const htmlCandidate = candidate + '.html';
  if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
    return htmlCandidate;
  }
  return null;
}

async function streamFileResponse(req, res, status, contentType, targetPath) {
  let stat;
  try {
    stat = await fs.promises.stat(targetPath);
  } catch {
    if (!res.headersSent) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('404 Not Found');
    return;
  }

  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': String(stat.size),
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  try {
    await pipeline(fs.createReadStream(targetPath), res);
  } catch (err) {
    if (err?.code === 'ERR_STREAM_PREMATURE_CLOSE') {
      return;
    }
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.destroy();
  }
}

const server = http.createServer((req, res) => {
  const filePath = resolveFile(req.url || '/');
  if (!filePath) {
    const notFoundPath = path.join(distDir, '404.html');
    if (fs.existsSync(notFoundPath)) {
      void streamFileResponse(req, res, 404, 'text/html; charset=utf-8', notFoundPath);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    mimeTypes[ext] ||
    (filePath.endsWith(path.join('api', 'search'))
      ? 'application/json; charset=utf-8'
      : 'application/octet-stream');

  void streamFileResponse(req, res, 200, contentType, filePath);
});

server.listen(port, host, () => {
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  console.log(`Serving dist/ at http://${host}:${actualPort}/`);
});
