import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BASE_PATH = '/shujing-legend';

const BLOCKED_SEGMENTS = new Set([
  'server.js',
  'server.test.js',
  'package.json',
  'package-lock.json',
  'metadata.json',
  'node_modules',
]);

export function isBlockedRequestPath(reqPath) {
  let decoded = reqPath;
  try {
    decoded = decodeURIComponent(reqPath);
  } catch {
    return true;
  }

  const normalized = path.posix.normalize(decoded.replace(/\\/g, '/'));
  const withoutBase =
    normalized === BASE_PATH
      ? '/'
      : normalized.startsWith(`${BASE_PATH}/`)
        ? normalized.slice(BASE_PATH.length)
        : normalized;

  const segments = withoutBase.split('/').filter(Boolean);
  if (segments.length === 0) {
    return false;
  }

  return segments.some(
    (segment) =>
      segment.startsWith('.') ||
      BLOCKED_SEGMENTS.has(segment.toLowerCase()),
  );
}

export function createApp(rootDir = __dirname) {
  const app = express();
  const staticOptions = {
    dotfiles: 'ignore',
    index: 'index.html',
  };

  app.use((req, res, next) => {
    if (isBlockedRequestPath(req.path)) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    next();
  });

  app.use(BASE_PATH, express.static(rootDir, staticOptions));
  app.use('/', express.static(rootDir, staticOptions));

  app.use((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }

    const ext = path.posix.extname(req.path).toLowerCase();
    if (ext && ext !== '.html') {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }

    res.sendFile(path.join(rootDir, 'index.html'));
  });

  return app;
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';
  const app = createApp();

  app.listen(port, host, () => {
    console.log(`Server running at http://${host}:${port}`);
  });
}
