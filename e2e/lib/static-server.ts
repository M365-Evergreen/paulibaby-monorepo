import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

export interface SpaStaticServer {
  url: string;
  port: number;
  distDir: string;
  requestLog: Array<{ method: string; path: string; status: number }>;
  close: () => Promise<void>;
}

export async function startSpaStaticServer(distDir: string): Promise<SpaStaticServer> {
  const resolvedDist = path.resolve(distDir);
  const indexHtmlPath = path.join(resolvedDist, 'index.html');
  if (!fs.existsSync(resolvedDist) || !fs.existsSync(indexHtmlPath)) {
    throw new Error(
      `[SPA-Server] Missing built SPA entry "${indexHtmlPath}". Build the app before serving.`,
    );
  }

  const requestLog: Array<{ method: string; path: string; status: number }> = [];

  const server = http.createServer((req, res) => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const urlPath = decodeURIComponent(rawUrl.split('?')[0] ?? '/');

    const safeRel = path.posix
      .normalize(urlPath)
      .replace(/^(\.\.(\/|\\|$))+/, '')
      .replace(/^\/+/, '');
    const candidate = path.resolve(resolvedDist, safeRel || 'index.html');

    if (!candidate.startsWith(resolvedDist)) {
      res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      requestLog.push({ method, path: urlPath, status: 403 });
      return;
    }

    let targetFile = candidate;
    let isDirectoryOrRoot = urlPath === '/' || urlPath.endsWith('/');
    if (isDirectoryOrRoot) {
      targetFile = indexHtmlPath;
    }

    if (fs.existsSync(targetFile) && fs.statSync(targetFile).isFile()) {
      const ext = path.extname(targetFile).toLowerCase();
      res.writeHead(200, {
        'content-type': MIME_TYPES[ext] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      fs.createReadStream(targetFile).pipe(res);
      requestLog.push({ method, path: urlPath, status: 200 });
      return;
    }

    // Workers Static Assets `single-page-application` behavior:
    // Asset paths (/assets/* or explicit static file extensions) return 404; navigation paths fall back to index.html.
    const ext = path.extname(urlPath).toLowerCase();
    const looksLikeAsset =
      urlPath.startsWith('/assets/') || (ext !== '' && ext !== '.html');

    if (looksLikeAsset) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      requestLog.push({ method, path: urlPath, status: 404 });
      return;
    }

    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    fs.createReadStream(indexHtmlPath).pipe(res);
    requestLog.push({ method, path: urlPath, status: 200 });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${addr.port}`,
    port: addr.port,
    distDir: resolvedDist,
    requestLog,
    close: async () => {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    },
  };
}
