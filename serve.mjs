// node serve.mjs          this Mac only
// node serve.mjs --wifi   also phones on the same wifi
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './tools/build.mjs';
const wifi = process.argv.includes('--wifi'), port = 4340, root = fileURLToPath(new URL('./public/', import.meta.url));
await build({ wifi, port });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.bin': 'application/octet-stream', '.txt': 'text/plain' };
http.createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p === '/y/1' || p === '/circle') p += '/'; if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(root)) throw 0;
    let b = await readFile(f); const h = { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-robots-tag': 'noindex, nofollow' };
    if (/gzip/.test(q.headers['accept-encoding'] || '') && /\.(js|css|html|bin|json|svg)$/.test(f)) { b = gzipSync(b, { level: 4 }); h['content-encoding'] = 'gzip'; }
    r.writeHead(200, h); r.end(b);
  } catch { r.writeHead(404, { 'content-type': 'text/plain' }); r.end('Not found'); }
}).listen(port, wifi ? '0.0.0.0' : '127.0.0.1', () => console.log(`Open http://localhost:${port}/  (${wifi ? 'phones on this wifi can reach it' : 'this Mac only'})`));
