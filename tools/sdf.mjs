// Shared sculpting tools for the circle: shapes, faces, hands, and the two ways of turning them into light.
import { deflateSync } from 'node:zlib';
export const { sqrt, abs, min, max, sin, cos, exp, PI, sign, floor, round, atan2, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, at = (a, b, t) => add(a, sub(b, a), t);
export const rotAbout = (v, k, a) => { const c = cos(a), s = sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

export const ell = (c, r, o = {}) => ({ bc: c, br: max(r[0], r[1], r[2]), k: o.k ?? .08, dir: o.dir ?? [0, 1, 0], cut: o.cut, f(x, y, z) {
  const px = x - c[0], py = y - c[1], pz = z - c[2], a = px / r[0], b = py / r[1], d = pz / r[2], k0 = sqrt(a * a + b * b + d * d), e = a / r[0], g = b / r[1], h = d / r[2], k1 = sqrt(e * e + g * g + h * h);
  return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; } });
export const cone = (a, b, r1, r2, o = {}) => {
  const ba = sub(b, a), l2 = dot(ba, ba) || 1e-9, L = sqrt(l2), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, bump = o.bump;
  return { bc: at(a, b, .5), br: L / 2 + max(r1, r2) + (bump ? .04 : 0), k: o.k ?? .05, dir: o.dir ?? norm(ba), f(X, Y, Z) {
    const x = X - a[0], y = Y - a[1], z = Z - a[2], t = x * ba[0] + y * ba[1] + z * ba[2], zz = t - l2, qx = x * l2 - ba[0] * t, qy = y * l2 - ba[1] * t, qz = z * l2 - ba[2] * t;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = t * t * l2, z2 = zz * zz * l2, k = sign(rr) * rr * rr * x2; let d;
    if (sign(zz) * a2 * z2 > k) d = sqrt(x2 + z2) * il2 - r2; else if (sign(t) * a2 * y2 < k) d = sqrt(x2 + y2) * il2 - r1; else d = (sqrt(max(0, x2 * a2 * il2)) + t * rr) * il2 - r1;
    return bump ? d - bump(clamp(t / l2) * L, X, Y, Z) : d; } };
};
export const spline = (P, t) => { const n = P.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i, p = j => P[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); };
export const tube = (P, n, o = {}) => Array.from({ length: n }, (_, i) => { const a = spline(P, i / n), b = spline(P, (i + 1) / n); return cone(a, b, max(.002, a[3]), max(.002, b[3]), { k: .02, ...o }); });
export const ring = (c, axis, R, r, o = {}) => { const n = norm(axis), sx = o.sx ?? 1, sz = o.sz ?? 1, h = o.h ?? r; return { bc: c, br: (R + r) * max(sx, sz, 1) + h, k: o.k ?? .012, n, c, round: true, f(x, y, z) { const px = x - c[0], py = y - c[1], pz = z - c[2], t = px * n[0] + py * n[1] + pz * n[2], qx = (px - n[0] * t) / sx, qy = py - n[1] * t, qz = (pz - n[2] * t) / sz, a = (sqrt(qx * qx + qy * qy + qz * qz) - R) * min(sx, sz) / r, b = t / h; return (sqrt(a * a + b * b) - 1) * min(r, h) * .9; } }; };
// a ring of n petals; each a tilted leaf, open to the air
export const petals = (c, R, sx, sz, n, len, wid, tilt, ph = 0) => { const st = 2 * PI / n, ct = cos(tilt), s_ = sin(tilt), one = ell([0, 0, 0], [wid, len, .022]); return { bc: c, br: (R + len + .05) * max(sx, sz) + .12, k: .012, dir: (x, y, z) => { const a = atan2(x - c[0], z - c[2]); return norm([sin(a) * s_, ct, cos(a) * s_]); }, f(x, y, z) { const X = (x - c[0]) / sx, Z = (z - c[2]) / sz, r = hypot(X, Z); let a = atan2(X, Z) - ph; a -= round(a / st) * st; const u = r * sin(a), w = r * cos(a) - R, v = y - c[1], yy = v * ct + w * s_, zz = -v * s_ + w * ct - yy * yy * .55; return one.f(u * (1 + .9 * max(0, yy / len) ** 2), yy, zz) * min(sx, sz) * .62; } }; };
export const drape = (amp, per, sl = 0, ph = 0) => (s, x, y, z) => amp * (sin((s / per + ph + y * sl) * 2 * PI) * .5 + .5) ** 1.5;
// a shape too far away to matter is skipped; the result is the same
const run = (L, x, y, z, d0, d, i, e) => { for (; i < e; i++) { const p = L[i]; if (p.bc) { const a = x - p.bc[0], b = y - p.bc[1], c = z - p.bc[2], t = (p.cut ? p.k - d : min(d, d0) + p.k) + p.br; if (t < 0 || a * a + b * b + c * c > t * t) continue; } const f = p.f(x, y, z); d = p.cut ? -smin(-d, f, p.k) : smin(d, f, p.k); } return d; };
export const join = (L, x, y, z, d0 = 9) => { const C = L.runs; if (!C) return run(L, x, y, z, d0, 9, 0, L.length); let d = 9; for (let q = 0; q < C.length; q++) { const r = C[q]; if (r.bc) { const a = x - r.bc[0], b = y - r.bc[1], c = z - r.bc[2], t = min(d, d0) + r.k + r.br; if (t < 0 || a * a + b * b + c * c > t * t) continue; } d = run(L, x, y, z, d0, d, r.i, r.e); } return d; };
const runs = L => { const C = []; for (let i = 0; i < L.length; i += 8) { const g = L.slice(i, i + 8), r = { i, e: i + g.length }; if (g.every(p => p.bc && !p.cut)) { const c = [0, 1, 2].map(q => (min(...g.map(p => p.bc[q] - p.br)) + max(...g.map(p => p.bc[q] + p.br))) / 2); r.bc = c; r.br = max(...g.map(p => hypot(...sub(p.bc, c)) + p.br)); r.k = max(...g.map(p => p.k)); } C.push(r); } L.runs = C; };
export const warp = (L, pivot, axis, a) => { const n = norm(axis), back = p => add(pivot, rotAbout(sub(p, pivot), n, -a)), [X0, X1, X2] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => rotAbout(v, n, -a)), [p0, p1, p2] = pivot; return L.map(q => ({ ...q, ...(q.bc && { bc: add(pivot, rotAbout(sub(q.bc, pivot), n, a)) }), ...(q.n && { n: rotAbout(q.n, n, a), c: add(pivot, rotAbout(sub(q.c, pivot), n, a)) }), dir: q.dir && (typeof q.dir === 'function' ? (x, y, z) => rotAbout(q.dir(...back([x, y, z])), n, a) : rotAbout(q.dir, n, a)), f: (x, y, z) => { x -= p0; y -= p1; z -= p2; return q.f(p0 + x * X0[0] + y * X1[0] + z * X2[0], p1 + x * X0[1] + y * X1[1] + z * X2[1], p2 + x * X0[2] + y * X1[2] + z * X2[2]); } })); };

// ---------- a human face, chin to crown about .62 tall. m = 1 masculine, 0 feminine
export function face(H, m = 0) {
  const h = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z], w = mix(.94, 1, m), L = [], hor = [1, 0, 0];
  L.push(ell(h(0, .085, -.035), [.222 * w, .245, .25], { k: .08 }), ell(h(0, -.055, .045), [.178 * w, .245, .185], { k: .09 }),
    cone(h(-.125 * w, -.13, .0), h(-.045, -.262, .105), mix(.055, .070, m), mix(.042, .052, m), { k: .08 }), cone(h(.125 * w, -.13, .0), h(.045, -.262, .105), mix(.055, .070, m), mix(.042, .052, m), { k: .08 }),
    ell(h(0, -.262, .138), [mix(.048, .064, m), .042, .046], { k: .06 }), ell(h(0, -.150, .165), [.078, .062, .062], { k: .06, dir: hor }));
  for (const s of [-1, 1]) L.push(ell(h(s * .112 * w, -.055, .132), [.066, .048, .058], { k: .06, dir: norm([s, .35, 0]) }), ell(h(s * .088, .004, .236), [.056, .034, .036], { k: .045, cut: true }), cone(h(s * .030, mix(.052, .046, m), .205), h(s * .150, mix(.062, .072, m), .135), mix(.014, .021, m), mix(.012, .017, m), { k: .035, dir: hor }), ell(h(s * .086, .000, .158), [.053, .034, .044], { k: .016, dir: hor }));
  L.push(cone(h(0, .050, .206), h(0, -.070, .262), .019, mix(.021, .026, m), { k: .032 }), ell(h(0, -.082, .262), [mix(.023, .029, m), .022, .027], { k: .02 }), ell(h(-mix(.024, .030, m), -.090, .232), [.018, .016, .024], { k: .014 }), ell(h(mix(.024, .030, m), -.090, .232), [.018, .016, .024], { k: .014 }));
  for (const s of [-1, 1]) L.push(cone(h(s * .006, -.139, .230), h(s * .050, -.150, .196), .0125, .006, { k: .008, dir: hor }));
  L.push(cone(h(-.026, -.168, .216), h(.026, -.168, .216), .0155, .0155, { k: .012, dir: hor }));
  for (const s of [-1, 1]) L.push(ell(h(s * .222 * w, -.02, -.02), [.022, .068, .044], { k: .02 }), ell(h(s * .220 * w, -.105, .0), [.017, .038, .020], { k: .02 })); // ears, long lobed
  return L;
}
export function hand(out, W, F, U, side, curl, s = 1.9, spread = 1) {
  F = norm(F); const S = norm(cross(F, U)); U = cross(S, F); const P = (f, q, u = 0) => add(add(add(W, F, f * s), S, q * s * side), U, u * s), o = { k: .026 }, C = Array.isArray(curl) ? curl : [curl, curl, curl, curl];
  out.push(cone(W, P(.02, 0), .024 * s, .023 * s, { k: .04 }), cone(P(.020, -.018), P(.078, -.0255), .0165 * s, .0128 * s, o), cone(P(.02, 0), P(.084, 0), .0172 * s, .0125 * s, o), cone(P(.020, .018), P(.076, .0255), .0165 * s, .0118 * s, o), ell(P(.030, -.024, -.010), [.017 * s, .017 * s, .017 * s], { k: .03 }));
  [.072, .083, .077, .060].forEach((L, i) => { const q = (i - 1.5) * .0176; let p = P(.080 + [0, .007, .005, -.004][i], q), d = norm(add(F, S, q * 2.4 * side * spread)); const c = C[i]; [.46, .31, .23].forEach((l, j) => { d = rotAbout(d, S, -c * [.62, 1, .8][j]); const e = add(p, d, L * l * s); out.push(cone(p, e, (.0098 - j * .0010) * s, (.0089 - j * .0013) * s, { k: j ? .005 : .016 })); p = e; }); });
  const tc = o.thumb ?? 0; let p = P(.022, -.022), d = norm(add(add(F, S, -.95 * side * (1 - min(.7, C[0] * .5))), U, -.3 - C[0] * .5)); [[.036, .0122], [.031, .0102], [.024, .0088]].forEach(([l, r], j) => { const e = add(p, d, l * s); out.push(cone(p, e, r * s, (r - .0014) * s, { k: j ? .007 : .03 })); p = e; d = norm(add(add(d, F, .38), U, -C[0] * .35)); });
}
export function foot(out, A, F, U, s, post = .10) { F = norm(F); const S = norm(cross(F, U)); U = cross(S, F); const P = (f, q, u) => add(add(add(A, F, f), S, q), U, u); out.push(cone(P(0, 0, post), P(0, 0, 0), .058, .064, { k: .05 }), cone(P(-.04, 0, -.03), P(.17, 0, -.04), .054, .052, { k: .06 }), cone(P(.10, .02 * s, 0), P(.21, 0, -.05), .047, .043, { k: .06 }), cone(P(.14, 0, -.055), P(.22, 0, -.062), .052, .046, { k: .03 })); for (let i = 0; i < 5; i++) { const q = (i - 2) * .027 * s, r = i ? .0155 : .022; out.push(cone(P(.215 - i * .008, q, -.062), P((i ? .280 : .292) - i * .014, q * 1.1, -.068), r, r * .85, { k: .010 })); } }

// ---------- a finished model: groups of [shapes, material, headness]. 0 skin 1 cloth 2 gold 3 seat 4 hair 5 pale
export function model(groups) {
  const G = groups.filter(g => g[0].length); for (const g of G) runs(g[0]); const D = (x, y, z) => { let a = 9, b = 9; for (const [L, m] of G) { if (m === 0) a = smin(a, join(L, x, y, z, min(a + .03, b + .03)), .03); else b = min(b, join(L, x, y, z, min(a, b))); } return min(a, b, 9); };
  const grad = (p, e = .003) => { const [x, y, z] = p; return norm([D(x + e, y, z) - D(x - e, y, z), D(x, y + e, z) - D(x, y - e, z), D(x, y, z + e) - D(x, y, z - e)]); };
  const info = p => { let best = 9, R; for (const g of G) { const d = join(g[0], ...p); if (d < best) { best = d; R = g; } } let bp, bd = 9; for (const q of R[0]) { if (q.cut) continue; const d = q.f(...p); if (d < bd) { bd = d; bp = q; } } return { m: R[1], hd: R[2] ?? 0, L: R[0], bp }; };
  const flow = (p, n) => { const { L, bp } = info(p); let v = [0, 0, 0]; if (bp.round) v = cross(bp.n, sub(p, bp.c)); else { const b = bp.f(...p); for (const q of L) { if (q.round || q.cut) continue; const w = exp(-max(0, q.f(...p) - b) / .03); if (w < .01) continue; let d = typeof q.dir === 'function' ? q.dir(...p) : q.dir; if (dot(d, v) < 0) d = d.map(a => -a); v = add(v, d, w); } } const k = dot(v, n); v = sub(v, n.map(a => a * k)); return hypot(...v) < .05 ? norm(cross(n, [1, .2, .1])) : norm(v); };
  const ao = (p, n) => { let o = 0, w = 1; for (const s of [.02, .05, .11, .2]) { o += w * max(0, s - D(...add(p, n, s))) / s; w *= .72; } return clamp(1 - o / 2); };
  return { D, grad, info, flow, ao, G };
}
export function mesh(D, h, lo, hi, V, T, keep = () => true) { // surface nets over a box
  const N = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), B = 6;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = B / 2 * h, d = D(lo[0] + I * h + c, lo[1] + J * h + c, lo[2] + K * h + c), skip = abs(d) > B * h * 1.4; for (let k = K; k < min(K + B, nz); k++) for (let j = J; j < min(J + B, ny); j++) for (let i = I; i < min(I + B, nx); i++) F[id(i, j, k)] = skip ? d : D(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); }
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let c = 0, any = 0; const s = [0, 0, 0], g = q => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let q = 0; q < 8; q++) any += g(q) < 0 ? 1 : 0; if (!any || any === 8) continue; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = g(a), v = g(a | b); if ((u < 0) !== (v < 0)) { const t = u / (u - v), z = a | b; s[0] += mix(a & 1, z & 1, t); s[1] += mix(a >> 1 & 1, z >> 1 & 1, t); s[2] += mix(a >> 2, z >> 2, t); c++; } } vid[id(i, j, k)] = V.length; V.push([lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h]); }
  const quad = (a, b, c, d, f) => { if (min(a, b, c, d) < 0 || !keep(V[a])) return; f ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)] < 0; if (a !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], a); if (a !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], a); if (a !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], a); }
}
export function png(w, h, rgb) { // 8 bit RGB, no dependencies
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), 4 + b.length); return o; }, raw = Buffer.alloc((w * 3 + 1) * h), H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H.set([8, 2, 0, 0, 0], 8);
  for (let y = 0; y < h; y++) { const o = y * (w * 3 + 1); raw[o] = 1; for (let x = 0; x < w * 3; x++) raw[o + 1 + x] = rgb[y * w * 3 + x] - (x > 2 ? rgb[y * w * 3 + x - 3] : 0); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', H), ch('IDAT', deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]);
}
