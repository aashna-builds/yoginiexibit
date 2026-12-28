// Sculpts the figure from scratch as a distance field, then writes two small files:
//   body.bin   the quiet dark form underneath
//   light.bin  the short dashes of light that lie along it
// Run: node tools/bake.mjs   (only needed if the figure changes)
import { writeFileSync } from 'node:fs';
const out = new URL('../public/data/', import.meta.url);
const { sqrt, abs, min, max, sin, cos, exp, PI, sign, floor, atan2, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rotAbout = (v, k, a) => { const c = cos(a), s = sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

// ---------- primitives: { f: distance, dir: which way light runs over it, k: how softly it joins }
const ell = (c, r, o = {}) => ({ k: o.k ?? .08, dir: o.dir ?? [0, 1, 0], f(x, y, z) {
  const px = x - c[0], py = y - c[1], pz = z - c[2], a = px / r[0], b = py / r[1], d = pz / r[2], k0 = sqrt(a * a + b * b + d * d), e = a / r[0], g = b / r[1], h = d / r[2], k1 = sqrt(e * e + g * g + h * h);
  return k1 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; } });
const cone = (a, b, r1, r2, o = {}) => {
  const ba = sub(b, a), l2 = dot(ba, ba), L = sqrt(l2), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, bump = o.bump;
  return { k: o.k ?? .05, dir: o.dir ?? norm(ba), f(X, Y, Z) {
    const x = X - a[0], y = Y - a[1], z = Z - a[2], t = x * ba[0] + y * ba[1] + z * ba[2], zz = t - l2, qx = x * l2 - ba[0] * t, qy = y * l2 - ba[1] * t, qz = z * l2 - ba[2] * t;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = t * t * l2, z2 = zz * zz * l2, k = sign(rr) * rr * rr * x2; let d;
    if (sign(zz) * a2 * z2 > k) d = sqrt(x2 + z2) * il2 - r2; else if (sign(t) * a2 * y2 < k) d = sqrt(x2 + y2) * il2 - r1; else d = (sqrt(x2 * a2 * il2) + t * rr) * il2 - r1;
    return bump ? d - bump(clamp(t / l2) * L, X, Y, Z) : d; } };
};
const spline = (P, t) => { const n = P.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i, p = j => P[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); };
const tube = (P, n, o = {}) => Array.from({ length: n }, (_, i) => { const a = spline(P, i / n), b = spline(P, (i + 1) / n); return cone(a, b, a[3], b[3], { k: .02, ...o, bump: o.bump && (s => o.bump(i / n + s / 1.6)) }); });
const ring = (c, axis, R, r, o = {}) => { // flattened ring round a limb
  const n = norm(axis), sx = o.sx ?? 1, sz = o.sz ?? 1, h = o.h ?? r;
  return { k: .012, n, c, round: true, f(x, y, z) { const px = x - c[0], py = y - c[1], pz = z - c[2], t = px * n[0] + py * n[1] + pz * n[2]; const qx = (px - n[0] * t) / sx, qy = py - n[1] * t, qz = (pz - n[2] * t) / sz, q = sqrt(qx * qx + qy * qy + qz * qz) - R; const m = min(sx, sz); const a = q * m / r, b = t / h, e = sqrt(a * a + b * b); return (e - 1) * min(r, h) * .9; } };
};

// ---------- the pose: seated at ease, one leg down, one folded; both hands empty and resting
const SH = 1.18, skin = [], cloth = [], gold = [], head = [], seat = [], crown = [];
// torso
skin.push(ell([0, .24, 0], [.36, .25, .26]), ell([0, .55, .015], [.212, .30, .172], { k: .13 }), ell([0, .93, -.015], [.288, .33, .20], { k: .13 }),
  cone([-.345, SH, -.03], [.345, SH, -.03], .092, .092, { k: .10, dir: [1, 0, 0] }), cone([0, 1.22, -.03], [0, 1.54, .01], .125, .165, { k: .12 }),
  cone([0, 1.36, -.04], [-.27, SH + .035, -.03], .09, .06, { k: .09 }), cone([0, 1.36, -.04], [.27, SH + .035, -.03], .09, .06, { k: .09 }));
// arms
const RS = [-.415, SH - .015, -.03], RE = [-.655, .70, .06], RW = [-.50, .545, .56], LS = [.415, SH - .015, -.03], LE = [.70, .68, .0], LW = [.80, .40, .44];
for (const [S, E, W] of [[RS, RE, RW], [LS, LE, LW]]) skin.push(ell(S, [.112, .115, .105], { k: .09, dir: norm(sub(E, S)) }), cone(S, E, .096, .069, { k: .06 }), cone(E, add(E, sub(W, E), .4), .069, .068, { k: .05 }), cone(add(E, sub(W, E), .4), W, .068, .043, { k: .04 }));
// hands
function hand(W, F, U, side, curl, s = 1.9) {
  F = norm(F); const S = norm(cross(F, U)); U = cross(S, F); const P = (f, q, u = 0) => add(add(add(W, F, f * s), S, q * s), U, u * s), o = { k: .022 };
  skin.push(cone(W, P(.03, 0), .042, .042, { k: .04 }), cone(P(.022, -.020), P(.084, -.027), .0185 * s, .0145 * s, o), cone(P(.022, 0), P(.09, 0), .0195 * s, .0145 * s, o), cone(P(.022, .020), P(.084, .027), .0185 * s, .0145 * s, o));
  [.070, .081, .076, .060].forEach((L, i) => { const q = (i - 1.5) * .0185; let p = P(.086 + (i === 1 || i === 2 ? .006 : 0), q * side), d = norm(add(F, S, q * 2.6 * side)); const c = curl * (1 + (i * .13)); [.44, .32, .24].forEach((l, j) => { d = rotAbout(d, S, -c * (j ? 1 : .55)); const e = add(p, d, L * l * s); skin.push(cone(p, e, (.0104 - j * .0012) * s, (.0094 - j * .0014) * s, { k: j ? .006 : .014 })); p = e; }); });
  let p = P(.026, -.024 * side), d = norm(add(add(F, S, -.85 * side), U, -.25)); [[.040, .0125], [.032, .0105], [.026, .009]].forEach(([l, r], j) => { const e = add(p, d, l * s); skin.push(cone(p, e, r * s, (r - .0015) * s, { k: j ? .008 : .03 })); p = e; d = norm(add(d, F, .4)); });
}
hand(RW, [.17, -.10, 1], [0, 1, .10], 1, .34);          // her right hand, laid over the knee
hand(LW, [.42, -.02, 1], [-.10, -1, .06], 1, .22);      // her left hand, open and empty, palm up
// legs under cloth. The fine ridges are the folds
const fold = (amp, per, ph = 0) => s => amp * (sin((s / per + ph) * 2 * PI) * .5 + .5) ** 2;
// thigh cloth pulls into soft slanting folds; below the knee it hangs in pleats that open toward the hem
const drape = (amp, per, sl, ph = 0) => (s, x, y, z) => amp * (sin((s / per + ph + y * sl) * 2 * PI) * .5 + .5) ** 1.5;
const pleat = K => (s, x, y, z) => ss(.03, .55, s) * .022 * (cos(atan2(x - K[0], z - K[2]) * 15 + s * 2) * .5 + .5);
const RK = [-.43, .24, .80], RA = [-.41, -.55, .80], LK = [.87, .13, .46], LA = [.10, .10, .80];
cloth.push(ell([0, .20, .02], [.43, .245, .33], { k: .10, dir: [1, 0, 0] }),
  cone([-.19, .21, .08], RK, .20, .158, { k: .10, bump: drape(.006, .062, 5) }), cone(RK, add(RA, [0, -.05, 0]), .156, .195, { k: .07, bump: pleat(RK) }),
  cone([.19, .21, .08], LK, .20, .158, { k: .11, bump: drape(.006, .062, 5) }), cone(LK, LA, .158, .112, { k: .10, bump: drape(.006, .062, 6, .4) }));
// the fall of pleats between the knees
cloth.push(false && { k: .05, dir: [0, 1, 0], f(x, y, z) { const v = clamp((.16 - y) / .72), w = .10 + .10 * v, cx = .04 + .015 * v, u = (x - cx), zc = .60 + .10 * sin(v * 1.6) - u * u * .8 + .016 * sin(u / w * 14) * ss(0, .3, v), hy = .36 + .035 * cos(u / w * 7), dx = abs(u) - w, dy = abs(y + .20) - hy, dz = abs(z - zc) - .018; return (hypot(max(dx, 0), max(dy, 0), max(dz, 0)) + min(max(dx, dy, dz), 0) - .008) * .72; } });
// bodice, and the scarf that crosses it
const chest = [ell([0, .93, -.012], [.298, .335, .211], { k: .1 }), ell([-.135, .955, .115], [.142, .138, .13], { k: .07 }), ell([.135, .955, .115], [.142, .138, .13], { k: .07 })];
const join = (L, x, y, z) => { let d = 9; for (const p of L) d = smin(d, p.f(x, y, z), p.k); return d; };
cloth.push({ k: .008, dir: [1, .12, 0], f(x, y, z) { const d = join(chest, x, y, z), top = y - (1.075 + .9 * x * x), bot = (.80 - .10 * abs(x)) - y; return max(d - .004 - .004 * sin(y * 150 + x * 12) ** 2, top, bot) * .9; } });
const torso = skin.slice(0, 7);
const onTorso = (x, y, off = .012) => { let z = .6; for (let i = 0; i < 60; i++) { const d = min(join(torso, x, y, z), join(chest, x, y, z)); z -= d * .8; if (d < 1e-3) break; } return [x, y, z + off]; };
const chain = (pts, r, n, beads) => { const P = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = spline(pts, i / n); return [...onTorso(x, y, r + .010), r]; }); gold.push(...tube(P, n, { k: .004 })); if (beads) for (let i = 0; i <= beads; i++) { const p = spline(P, i / beads); gold.push(ell(p.slice(0, 3), [r * 1.7, r * 1.7, r * 1.7], { k: .004 })); } };
chain([[-.225, 1.27], [-.20, 1.19], [-.125, 1.125], [0, 1.09], [.125, 1.125], [.20, 1.19], [.225, 1.27]], .012, 18, 16);
chain([[-.275, 1.26], [-.265, 1.12], [-.21, .95], [0, .78], [.21, .95], [.265, 1.12], [.275, 1.26]], .009, 26, 26);
const scarf = [[.30, 1.265, -.05, .035], [.27, 1.18, .10, .04], [.17, 1.02, .235, .042], [.02, .83, .215, .042], [-.14, .66, .19, .042], [-.27, .47, .15, .045], [-.33, .30, .08, .04]];
for (const o of [-.030, 0, .030]) cloth.push(...tube(scarf.map(([x, y, z, r]) => [x + o * .7, y + o * .7, z, r * .42]), 18, { k: .010 }));
// scarf ends floating behind the arms
for (const m of [-1, 1]) for (const o of [-.034, 0, .034]) cloth.push(...tube([[m * .30, 1.27, -.12, .015], [m * .52, 1.13, -.24, .018], [m * .76, .84, -.20, .019], [m * .90, .58, -.10, .019], [m * 1.03, .40, -.12, .018], [m * 1.20, .33, -.18, .012]].map(([x, y, z, r]) => [x + o * .55, y + o, z, r]), 22, { k: .016 }));
// feet
const foot = (A, F, U, s) => { F = norm(F); const S = norm(cross(F, U)); U = cross(S, F); const P = (f, q, u) => add(add(add(A, F, f), S, q), U, u); skin.push(cone(add(A, U, .13), P(0, 0, .0), .062, .07, { k: .05 }), cone(P(-.04, 0, -.035), P(.18, 0, -.045), .058, .056, { k: .06 }), cone(P(.10, .02 * s, .0), P(.22, 0, -.055), .05, .045, { k: .06 }), cone(P(.15, -.032, -.06), P(.23, -.036, -.066), .038, .034, { k: .03 }), cone(P(.15, .032, -.06), P(.225, .036, -.066), .038, .034, { k: .03 })); [0, 1, 2, 3, 4].forEach(i => { const q = (i - 2) * .029 * s, r = i ? .0165 : .024; skin.push(cone(P(.225 - i * .008, q, -.068), P((i ? .292 : .305) - i * .014, q * 1.12, -.075), r, r * .85, { k: .012 })); }); };
foot([-.41, -.70, .82], [-.10, -.10, 1], [0, 1, .1], -1);
foot([.00, .105, .845], [-1, -.05, .30], [.02, .75, .75], 1);
// anklets, bracelets, armlets, girdle
const at = (a, b, t) => add(a, sub(b, a), t), lim = (a, b, t, R, r, h) => gold.push(ring(at(a, b, t), sub(b, a), R, r, { h }));
for (const [S, E, W] of [[RS, RE, RW], [LS, LE, LW]]) { lim(S, E, .42, .091, .015, .012); lim(S, E, .50, .089, .012, .022); lim(E, W, .80, .056, .012, .011); lim(E, W, .87, .053, .012, .011); lim(E, W, .94, .051, .013, .014); }
gold.push(ring([-.41, -.675, .815], [0, 1, 0], .080, .015, { h: .013 }), ring([.055, .11, .825], [1, .03, -.2], .085, .015, { h: .013 }));
gold.push(ring([0, .395, .01], [0, 1, -.06], .305, .016, { h: .020, sz: .80 }), ring([0, .355, .012], [0, 1, -.06], .350, .012, { h: .012, sz: .80 }));
for (let i = -5; i <= 5; i++) { const a = i * .21; gold.push(ell([sin(a) * .380, .312 - .012 * cos(i * PI), .022 + cos(a) * .318], [.016, .026, .016], { k: .01 })); }

cloth.splice(0, cloth.length, ...cloth.filter(Boolean)); { const c = cloth[2], f = c.f; c.f = (x, y, z) => max(f(x, y, z), -.605 - y); }
// a hem of gold
gold.push(ring([-.41, -.595, .80], [0, 1, 0], .205, .013, { h: .014 }));
// ---------- the head
const H = [0, 1.83, .03], h3 = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z];
head.push(ell(h3(0, .02, -.03), [.315, .31, .285], { k: .1 }), ell(h3(-.115, .185, .02), [.175, .165, .19], { k: .07 }), ell(h3(.115, .185, .02), [.175, .165, .19], { k: .07 }),
  ell(h3(0, -.03, .15), [.215, .25, .185], { k: .10 }), ell(h3(-.205, -.14, .11), [.128, .155, .14], { k: .09 }), ell(h3(.205, -.14, .11), [.128, .155, .14], { k: .09 }), ell(h3(0, -.255, .10), [.205, .135, .185], { k: .08, dir: [1, 0, 0] }),
  cone(h3(-.10, .055, .275), h3(-.235, .035, .165), .035, .03, { k: .07 }), cone(h3(.10, .055, .275), h3(.235, .035, .165), .035, .03, { k: .07 }));
const rib = t => .0075 * max(0, sin(t * 2 * PI * 25)) * ss(.12, .3, t);
const TR = [[0, 1.82, .23, .140], [0, 1.66, .335, .118], [-.012, 1.48, .395, .098], [-.045, 1.30, .405, .084], [-.075, 1.13, .392, .072], [-.062, .98, .388, .061], [.0, .865, .405, .052], [.09, .825, .435, .044], [.165, .865, .455, .036], [.180, .935, .450, .029]];
head.push(...tube(TR, 40, { k: .035, bump: rib }));
// ears: broad, thin, softly folded leaves
const EAR = [[.0, .20], [.12, .30], [.30, .345], [.47, .30], [.585, .18], [.62, .02], [.585, -.15], [.50, -.32], [.38, -.47], [.27, -.545], [.20, -.50], [.155, -.37], [.10, -.22], [.02, -.12]];
const Eo = []; for (let i = 0; i < EAR.length; i++) for (let j = 0; j < 4; j++) { const p = q => EAR[(i + q + EAR.length) % EAR.length], f = j / 4, [a, b, c, d] = [p(-1), p(0), p(1), p(2)]; Eo.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3))); }
const poly = (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = Eo.length - 1; i < Eo.length; j = i++) { const a = Eo[i], b = Eo[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const c1 = y >= a[1], c2 = y < b[1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); };
const earRoot = m => h3(m * .262, .02, -.02);
for (const m of [-1, 1]) { const R = earRoot(m); head.push({ k: .045, ear: m, dir: (x, y, z) => { const v = [x - R[0], y - R[1] - .02, 0]; return norm([v[0], v[1], -.2 * abs(v[0])]); }, f(x, y, z) { const u = (x - R[0]) * m, v = y - R[1], w = z - R[2]; const bx = max(u - .75, -u - .1, 0), by = max(abs(v + .1) - .5, 0), bz = max(abs(w) - .3, 0), far = hypot(bx, by, bz); if (far > .1) return far; const e = poly(u, v), a = atan2(v + .02, u + .06), r = hypot(u, v), bend = .02 - .30 * u * u + .10 * ss(.35, .62, r) + .026 * sin(a * 5.5 + .6) * ss(.16, .55, r), t = .016 - .008 * ss(.2, .6, r) + .010 * ss(-.05, .0, e); const dx = max(e, 0), dz = max(abs(w - bend) - t, 0); return (sqrt(dx * dx + dz * dz) + min(max(e, abs(w - bend) - t), 0) - .006) * .68; } }); }
// eyelids stand a little proud
const headD = (x, y, z) => join(head, x, y, z);
const eyes = [-1, 1].map(m => { const d = norm([m * .44, 0, .90]); let p = add(h3(m * .085, -.05, .0), d, .6); for (let i = 0; i < 80; i++) { const v = headD(...p); p = add(p, d, -v * .7); if (abs(v) < 5e-4) break; } return { p, d, m }; });
for (const e of eyes) head.push(ell(add(e.p, e.d, -.022), [.088, .046, .044], { k: .035, dir: [1, 0, -.6 * e.m] }));
// earrings
for (const m of [-1, 1]) { const c = h3(m * .365, -.37, .05); gold.push({ ...ring(c, [m * .5, 0, 1], .052, .012), head: 1 }, { ...ell(add(c, [0, -.078, 0]), [.021, .034, .021], { k: .012 }), head: 1 }); }
// crown: narrowing tiers, each a ring of small domes
const CB = h3(0, .285, -.035), tilt = norm([0, 1, -.10]);
crown.push({ k: .02, round: true, n: tilt, c: CB, f(x, y, z) { const px = x - CB[0], py = y - CB[1], pz = z - CB[2], t = px * tilt[0] + py * tilt[1] + pz * tilt[2], qx = px - tilt[0] * t, qy = py - tilt[1] * t, qz = pz - tilt[2] * t, r = hypot(qx, qy, qz), a = atan2(qx, qz); let d = 9; const T = [[.00, .243, .034], [.085, .212, .038], [.18, .180, .038], [.27, .147, .036], [.355, .113, .033], [.43, .080, .028], [.49, .052, .022]]; for (let i = 0; i < T.length; i++) { const [h, R, q] = T[i], n = 26 - i * 3, s = i ? .006 * cos(a * n) : 0; d = smin(d, hypot((r - R + .012) / .9, t - h) - q - s, .008); } d = smin(d, max(r - mix(.225, .03, clamp(t / .52)), -t - .02, t - .53), .012); d = smin(d, hypot(r, (t - .565) * .8) - .036, .015); d = smin(d, hypot(r, (t - .625) * .55) - .014, .02); return d * .8; } });
for (const [a, h, w] of [[0, .165, .070], [-.62, .125, .055], [.62, .125, .055], [-1.2, .10, .045], [1.2, .10, .045]]) { const s = sin(a), c = cos(a), B = add(CB, [s * .245, .075, c * .245]); crown.push({ k: .008, dir: [0, 1, 0], f(x, y, z) { const px = x - B[0], py = y - B[1], pz = z - B[2], n = px * s + pz * c + py * .10, u = px * c - pz * s, v = py / h, W = w * (1 - max(0, v) ** 1.7) * (.9 + .3 * max(0, -v)); const e = max(abs(u) - max(W, 0), abs(py) - h) * .75, g = abs(n) - .010 - .012 * exp(-((u / w) ** 2 + (v * 1.4 + .15) ** 2) * 9); return (hypot(max(e, 0), max(g, 0)) + min(max(e, g), 0) - .006) * .8; } }); }
// seat
seat.push({ k: .02, dir: [1, 0, 0], round: true, n: [0, 1, 0], c: [0, 0, .04], f(x, y, z) { const e = (hypot(x / 1.02, (z - .04) / .60) - 1) * .60, d = abs(y + .125) - .075; return (hypot(max(e, 0), max(d, 0)) + min(max(e, d), 0) - .035) * .8; } }, { k: .02, round: true, n: [0, 1, 0], c: [-.43, 0, .98], dir: [1, 0, 0], f(x, y, z) { const e = hypot(x + .43, z - .97) - .25, d = abs(y + .885) - .03; return hypot(max(e, 0), max(d, 0)) + min(max(e, d), 0) - .03; } });

// ---------- whole field. Materials: 0 skin, 1 cloth, 2 gold, 3 seat
const parts = [[skin, 0, 0], [cloth, 1, 0], [gold, 2, 0], [head, 0, 1], [crown, 2, 1], [seat, 3, 0]];
const D = (x, y, z) => { let d = smin(join(skin, x, y, z), join(head, x, y, z), .03); d = smin(d, join(cloth, x, y, z), .012); return min(d, join(gold, x, y, z), join(crown, x, y, z), join(seat, x, y, z)); };
const grad = (p, e = .003) => { const [x, y, z] = p; return norm([D(x + e, y, z) - D(x - e, y, z), D(x, y + e, z) - D(x, y - e, z), D(x, y, z + e) - D(x, y, z - e)]); };
const info = (p) => { let best = 9, R; for (const [L, m, h] of parts) { const d = join(L, ...p); if (d < best) { best = d; R = [m, h, L]; } } let [m, hd, L] = R, bp, bd = 9; for (const q of L) { const d = q.f(...p); if (d < bd) { bd = d; bp = q; } } if (bp.head) hd = 1; if (!hd && m === 0) hd = ss(1.34, 1.52, p[1]) * ss(.25, .15, abs(p[0])); return { m, hd, L, bp }; };
const flowDir = (p, n) => { const { L, bp } = info(p); let v = [0, 0, 0]; if (bp.round) v = cross(bp.n, sub(p, bp.c)); else { const b = bp.f(...p); for (const q of L) { if (q.round) continue; const w = exp(-max(0, q.f(...p) - b) / .03); if (w < .01) continue; let d = typeof q.dir === 'function' ? q.dir(...p) : q.dir; if (dot(d, v) < 0) d = d.map(a => -a); v = add(v, d, w); } } const k = dot(v, n); v = sub(v, n.map(a => a * k)); return hypot(...v) < .05 ? norm(cross(n, [1, .2, .1])) : norm(v); };

// ---------- surface nets
const h = .0155, lo = [-1.36, -1.02, -.66], hi = [1.36, 2.84, 1.26], N = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [nx, ny, nz] = N;
console.time('field'); const F = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 6;
for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = B / 2 * h, d = D(lo[0] + I * h + c, lo[1] + J * h + c, lo[2] + K * h + c), skip = abs(d) > B * h * 1.35; for (let k = K; k < min(K + B, nz); k++) for (let j = J; j < min(J + B, ny); j++) for (let i = I; i < min(I + B, nx); i++) F[id(i, j, k)] = skip ? d : D(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); }
console.timeEnd('field');
const V = [], vid = new Int32Array(nx * ny * nz).fill(-1), T = [];
for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let c = 0, s = [0, 0, 0]; const g = q => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; let any = 0; for (let q = 0; q < 8; q++) any += g(q) < 0 ? 1 : 0; if (!any || any === 8) continue; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = g(a), v = g(a | b); if ((u < 0) !== (v < 0)) { const t = u / (u - v), pa = [a & 1, a >> 1 & 1, a >> 2], pb = [(a | b) & 1, (a | b) >> 1 & 1, (a | b) >> 2]; for (let q = 0; q < 3; q++) s[q] += mix(pa[q], pb[q], t); c++; } } vid[id(i, j, k)] = V.length; V.push([lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h]); }
const quad = (a, b, c, d, f) => { if (min(a, b, c, d) < 0) return; f ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)] < 0; if (a !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], a); if (a !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], a); if (a !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], a); }
console.log('verts', V.length, 'tris', T.length / 3);
{ const keep = []; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [V[T[i]], V[T[i + 1]], V[T[i + 2]]], g = cross(sub(b, a), sub(c, a)); const l = hypot(...g) || 1; if (Math.abs(g[2]) / l < .55 || dot(norm(g), grad(a)) * norm(g)[2] > 0 && grad(a)[2] > 0 || grad(a)[2] > -.55) keep.push(T[i], T[i + 1], T[i + 2]); } const map = new Map(), V2 = []; T.length = 0; for (const t of keep) { if (!map.has(t)) { map.set(t, V2.length); V2.push(V[t]); } T.push(map.get(t)); } V.length = 0; for (const v of V2) V.push(v); console.log('front only', V.length, T.length / 3); }
const ao = (p, n) => { let o = 0, w = 1; for (const s of [.02, .05, .11, .2]) { o += w * max(0, s - D(...add(p, n, s))) / s; w *= .72; } return clamp(1 - o / 2.0); };
const order = p => clamp((p[1] + 1) / 3.8);
const Q = 11000, i16 = a => Math.round(clamp(a, -2.97, 2.97) * Q), i8 = a => Math.round(clamp(a, -1, 1) * 127), u8 = a => Math.round(clamp(a) * 255);
console.time('verts'); const n = V.length, P16 = new Int16Array(n * 3), N8 = new Int8Array(n * 3), X8 = new Uint8Array(n * 4);
V.forEach((p, i) => { for (let q = 0; q < 2; q++) { const g = grad(p); p = add(p, g, -clamp(D(...p), -h, h) * .8); } const g = grad(p), I = info(p); P16.set(p.map(i16), i * 3); N8.set(g.map(i8), i * 3); X8.set([u8(ao(p, g)), I.m, u8(order(p)), u8(I.hd)], i * 4); V[i] = p; }); console.timeEnd('verts');
const pack = (name, arrs) => { const b = Buffer.concat(arrs.map(a => { const u = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - u.length % 4) % 4; return Buffer.concat([u, Buffer.alloc(pad)]); })); writeFileSync(new URL(name, out), b); console.log(name, (b.length / 1024).toFixed(0) + 'KB'); };
const big = n > 65535; pack('body.bin', [P16, N8, X8, big ? new Uint32Array(T) : new Uint16Array(T)]);

// ---------- evenly spaced lines of light over the surface, cut into dashes
console.time('light'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cell = .03, grid = new Map(), key = (x, y, z) => (floor(x / cell) + 200) * 1e6 + (floor(y / cell) + 200) * 1e3 + floor(z / cell) + 200;
const near = (p, r, own) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const L = grid.get(key(p[0] + a * cell, p[1] + b * cell, p[2] + c * cell)); if (L) for (const q of L) if (q[3] !== own) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]; if (dx * dx + dy * dy + dz * dz < r * r) return true; } } return false; };
const sepOf = (p, I) => I.m === 2 ? .013 : I.m === 3 ? .030 : I.hd > .5 ? .0235 : I.m === 1 ? .0265 : .0245;
const idx = V.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const dashes = []; let line = 0; const st = .010;
for (const i of idx) { const p0 = V[i]; if (N8[i * 3 + 2] < -25) continue; const I0 = info(p0), sep = sepOf(p0, I0); if (near(p0, sep, -1)) continue; line++; const run = s => { const L = []; let p = p0, v = null; for (let q = 0; q < 170; q++) { const g = grad(p); if (g[2] < -.3) break; let d = flowDir(p, g); if (!v) d = d.map(a => a * s); else if (dot(d, v) < 0) d = d.map(a => -a); if (v && dot(d, v) < .72) break; if (q && near(p, sep * .62, line)) break; if (q && info(p).m !== I0.m) break; L.push([p, g, d]); v = d; p = add(p, d, st); for (let z = 0; z < 2; z++) p = add(p, grad(p), -D(...p) * .8); } return L; };
  const A = run(1), Bk = run(-1).slice(1).reverse().map(([p, g, d]) => [p, g, d.map(a => -a)]), L = [...Bk, ...A]; if (L.length < 4) { line--; continue; } for (const [p] of L) { const k = key(...p); (grid.get(k) || grid.set(k, []).get(k)).push([...p, line]); }
  const per = I0.m === 2 ? 2 : 4, ph = rnd(); for (let q = 1; q < L.length; q += per) { const [p, g, d] = L[q]; dashes.push({ p, g, d, I: info(p), s: (q * st * 1.3 + ph) % 1 }); } }
console.timeEnd('light'); console.log('dashes', dashes.length);
dashes.sort((a, b) => order(a.p) - order(b.p));
const m = dashes.length, LP = new Int16Array(m * 3), LN = new Int8Array(m * 3), LT = new Int8Array(m * 3), LX = new Uint8Array(m * 4), LS2 = new Uint8Array(m);
dashes.forEach(({ p, g, d, I, s }, i) => { LP.set(p.map(i16), i * 3); LN.set(g.map(i8), i * 3); LT.set(d.map(i8), i * 3); LX.set([u8(ao(p, g)), I.m, u8(order(p)), u8(I.hd)], i * 4); LS2[i] = u8(s); });
pack('light.bin', [LP, LN, LT, LX, LS2]);
const brow = (() => { let p = h3(0, .09, .8); for (let i = 0; i < 80; i++) { const v = headD(...p); p = add(p, [0, 0, -1], v * .8); if (abs(v) < 5e-4) break; } return p; })();
writeFileSync(new URL('figure.json', out), JSON.stringify({ verts: n, tris: T.length / 3, big, dashes: m, q: Q, eyes: eyes.map(e => ({ p: e.p, d: e.d })), brow, neck: [0, 1.46, -.02] }));
