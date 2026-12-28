// Draws the code for this Mac's current wifi address and writes both pages from words.json.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
const here = p => fileURLToPath(new URL(p, import.meta.url));
export async function build({ wifi = false, port = 4340, site = process.env.YANTRA_URL, out = '../public' } = {}) {
  const nets = networkInterfaces(), all = Object.keys(nets).sort((a, b) => (b === 'en0') - (a === 'en0')).flatMap(k => nets[k]);
  const ip = all.find(n => n.family === 'IPv4' && !n.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))?.address || 'localhost';
  const base = site || `http://${ip}:${port}`, url = base + '/y/1', root = site ? new URL(site).pathname.replace(/\/$/, '') : '';
  const rows = execFileSync(here('./qr'), ['make', url]).toString().trim().split('\n').map(r => r.trim());
  const on = rows.map((r, i) => r.includes('1') ? i : -1).filter(i => i >= 0), a = on[0], b = on.at(-1), M = rows.slice(a, b + 1).map(r => r.slice(a, b + 1));
  mkdirSync(here(out + '/y/1'), { recursive: true });
  writeFileSync(here(out + '/data/code.json'), JSON.stringify({ rows: M }));
  writeFileSync(here(out + '/stills/yantra.svg'), svg(M));
  const w = JSON.parse(readFileSync(here('../words.json'), 'utf8')), T = readFileSync(here('./page.html'), 'utf8');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const C = readFileSync(here('./circle.html'), 'utf8'); mkdirSync(here(out + '/circle'), { recursive: true });
  for (const page of ['home', 'yogini', 'circle']) {
    const ring = page === 'circle', notes = ring ? w.circle.notes : w.about.notes;
    const get = k => k === 'page' ? page : k === 'base' ? root : k === 'phone' ? (wifi ? w.home.phone_hint : '') : k === 'pagetitle' ? (page === 'home' ? w.site_title : ring ? w.circle.title : w.yogini.name) : k.split('.').reduce((o, q) => o?.[q], w) ?? '';
    writeFileSync(here(page === 'home' ? out + '/index.html' : ring ? out + '/circle/index.html' : out + '/y/1/index.html'), (ring ? C : T).replace('{{NOTES}}', notes.map(n => `<li>${esc(n)}</li>`).join('')).replace('{{WORDS}}', JSON.stringify(w).replace(/</g, '\\u003c')).replace(/\{\{([\w.]+)\}\}/g, (_, k) => esc(get(k))));
  }
}
function svg(M) { // the still version, for browsers without 3D
  const n = M.length, q = n + 8, c = 620 / q, C = 600, o = C - n * c / 2, s = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><rect width="1200" height="1200" fill="#03050c"/>`];
  for (const [k, r0, r1, col] of [[16, 400, 545, '#8f86ff'], [8, 360, 500, '#ff7a2e']]) for (let i = 0; i < k; i++) { const w = r0 * Math.PI / k; s.push(`<path transform="rotate(${360 * i / k + (k === 8 ? 22.5 : 0)} 600 600)" d="M${C - w * .6},${C - r0} C${C - w * 1.2},${C - r0 - 70} ${C - 20},${C - r1 + 30} ${C},${C - r1} C${C + 20},${C - r1 + 30} ${C + w * 1.2},${C - r0 - 70} ${C + w * .6},${C - r0}" fill="${col}" fill-opacity=".12" stroke="${col}" stroke-width="2.5"/>`); }
  for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; s.push(`<circle cx="${C + 575 * Math.sin(a)}" cy="${C + 575 * Math.cos(a)}" r="4" fill="#6d5a86"/>`); }
  s.push(`<rect x="290" y="290" width="620" height="620" fill="#ffbe55"/><path fill="#0b0618" d="`); M.forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') s.push(`M${(o + x * c).toFixed(2)},${(o + y * c).toFixed(2)}h${(c + .3).toFixed(2)}v${(c + .3).toFixed(2)}h-${(c + .3).toFixed(2)}z`); })); s.push('"/></svg>'); return s.join('');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
