// Narration server for the course: serves piper-tts-web's dist/ plus the
// harness page test.html on 127.0.0.1 (port from course.config.mjs), with the cross-origin
// isolation headers the threaded wasm needs (SharedArrayBuffer).
// Setup once: `npm ci` in this folder. Run: `node serve.mjs`.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import cfg from '../course.config.mjs';
const PORT = cfg.tts?.port || 8099;

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, 'node_modules', 'piper-tts-web', 'dist');
// Files kept in this folder (versioned) win over the package's dist/.
const LOCAL = new Set(['/test.html']);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
};

createServer(async (req, res) => {
  const urlPath = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const file = LOCAL.has(urlPath) ? join(HERE, urlPath) : join(DIST, urlPath);
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
    res.end(body);
  } catch (err) {
    res.statusCode = 404;
    res.end(String(err.message));
  }
}).listen(PORT, '127.0.0.1', () => console.log('serving', DIST, `+ test.html on http://127.0.0.1:${PORT}`));
