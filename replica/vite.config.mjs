import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
const routes = JSON.parse(readFileSync(new URL('./src/captured/routes.json', import.meta.url), 'utf8'));

export default defineConfig({
  build: { outDir: 'dist/client' },
  server: { host: '127.0.0.1', allowedHosts: ['terminal.local'], strictPort: true },
  plugins: [{
    name: 'captured-source-document',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/';
        if (path !== '/' && Object.hasOwn(routes, path)) {
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end(readFileSync(new URL('./public' + path + '/index.html', import.meta.url), 'utf8'));
          return;
        }
        if (path === '/llms.txt') {
          response.writeHead(302, { Location: 'https://developers.openai.com/llms.txt' });
          response.end();
          return;
        }
        if (request.headers.accept?.includes('text/html') && path !== '/' && path !== '/index.html' && !/\.[a-z0-9]+$/i.test(path)) {
          response.writeHead(302, { Location: 'https://developers.openai.com' + request.url });
          response.end();
          return;
        }
        next();
      });
    },
    // Return the native document after Vite's transforms, preserving original
    // Astro islands, styles and module boundaries without reinterpreting them.
    transformIndexHtml: { order: 'post', handler: () => readFileSync(new URL('./src/replica.html', import.meta.url), 'utf8') },
  }],
});
