// Reads the code from the pixels that are really on the screen. Level H, versions 1 to 6.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, inv = a => EXP[255 - LOG[a]];
const H = [, [17, [9]], [28, [16]], [22, [13, 13]], [16, [9, 9, 9, 9]], [22, [11, 11, 12, 12]], [28, [15, 15, 15, 15]]];
function fix(b, ec) { // Reed-Solomon: repairs what a ripple or a lens has damaged
  const n = b.length, S = Array.from({ length: ec }, (_, i) => b.reduce((s, v) => mul(s, EXP[i]) ^ v, 0)); if (S.every(v => !v)) return b;
  let C = [1], B = [1], L = 0, m = 1, q = 1;
  for (let i = 0; i < ec; i++) { let d = S[i]; for (let j = 1; j <= L; j++) d ^= mul(C[j] || 0, S[i - j]); if (!d) { m++; continue; } const T = C.slice(), k = mul(d, inv(q)); for (let j = 0; j < B.length; j++) C[j + m] = (C[j + m] || 0) ^ mul(k, B[j]); if (2 * L <= i) { L = i + 1 - L; B = T; q = d; m = 1; } else m++; }
  if (2 * L > ec) return null; C = Array.from({ length: L + 1 }, (_, i) => C[i] || 0);
  const O = Array(ec).fill(0); for (let i = 0; i < ec; i++) for (let j = 0; j <= Math.min(i, L); j++) O[i] ^= mul(S[i - j], C[j]);
  let found = 0; const at = (p, x) => p.reduceRight((s, v) => mul(s, x) ^ v, 0);
  for (let p = 0; p < n; p++) { const X = EXP[p % 255], Xi = inv(X); if (at(C, Xi)) continue; found++; let dv = 0; for (let j = 1; j <= L; j += 2) { let t = C[j]; for (let k = 1; k < j; k++) t = mul(t, Xi); dv ^= t; } if (!dv) return null; b[n - 1 - p] ^= mul(X, mul(at(O, Xi), inv(dv))); }
  return found === L && !Array.from({ length: ec }, (_, i) => b.reduce((s, v) => mul(s, EXP[i]) ^ v, 0)).some(v => v) ? b : null;
}
export function read(M) {
  const n = M.length, v = (n - 17) / 4, spec = H[v]; if (!spec) return null;
  const fb = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]].map(([r, c]) => M[r][c]), got = fb.reduce((s, b) => s << 1 | b, 0);
  let mask = -1; for (let k = 0; k < 8; k++) { let d = (0b10 << 3 | k) << 10, r = d; for (let i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0x537 << (i - 10); let x = ((d | r) ^ 0x5412) ^ got, c = 0; while (x) { c += x & 1; x >>= 1; } if (c <= 3) mask = k; } if (mask < 0) return null;
  const a = v > 1 ? n - 7 : -9, res = (r, c) => (r < 9 && (c < 9 || c > n - 9)) || (r > n - 9 && c < 9) || r === 6 || c === 6 || (Math.abs(r - a) < 3 && Math.abs(c - a) < 3);
  const F = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + (c / 3 | 0)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2][mask], bits = [];
  for (let c = n - 1, up = true; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const q of [c, c - 1]) if (!res(r, q)) bits.push(M[r][q] ^ (F(r, q) === 0 ? 1 : 0)); } up = !up; }
  const W = []; for (let i = 0; i + 8 <= bits.length; i += 8) W.push(bits.slice(i, i + 8).reduce((s, b) => s << 1 | b, 0));
  const [ec, D] = spec, bl = D.map(() => []); let p = 0; for (let i = 0; i < Math.max(...D); i++) D.forEach((d, j) => { if (i < d) bl[j].push(W[p++]); }); for (let i = 0; i < ec; i++) bl.forEach(b => b.push(W[p++]));
  const data = []; for (let j = 0; j < bl.length; j++) { const f = fix(bl[j], ec); if (!f) return null; data.push(...f.slice(0, D[j])); }
  // the message can switch between plain bytes, digits and capitals part way through
  let o = 0, s = ''; const end = data.length * 8, take = k => { let x = 0; while (k--) { x = x << 1 | (data[o >> 3] >> (7 - (o & 7)) & 1); o++; } return x; }, AN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  while (end - o >= 4) { const m = take(4); if (!m) break;
    if (m === 4) { let k = take(8); while (k--) s += String.fromCharCode(take(8)); }
    else if (m === 2) { let k = take(9); for (; k > 1; k -= 2) { const x = take(11); s += AN[x / 45 | 0] + AN[x % 45]; } if (k) s += AN[take(6)]; }
    else if (m === 1) { let k = take(10); for (; k > 2; k -= 3) s += String(take(10)).padStart(3, '0'); if (k === 2) s += String(take(7)).padStart(2, '0'); else if (k) s += take(4); }
    else return null; }
  return s || null;
}
