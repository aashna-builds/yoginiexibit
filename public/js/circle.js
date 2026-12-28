import { calm } from './world.js';
import { Circle, HERS, HOME } from './circle-world.js';
const $ = s => document.querySelector(s), root = document.documentElement, W = JSON.parse($('#words').textContent), C = W.circle, Q = new URLSearchParams(location.search);
const still = why => { console.info('Still version:', why); root.classList.remove('js', 'fore', 'him'); $('#card').hidden = true; };
let w, mode = 'drift', holding = 0, hold = 0, sung = false, dead = false, auto = true, rest = 0, sent = -1;

// a low, plain tone, only if asked for. No syllables
const sound = { on: false, toggle() { this.on = !this.on; $('#sound').textContent = this.on ? W.ui.sound_on : W.ui.sound_off; $('#sound').setAttribute('aria-pressed', this.on); if (this.on && !this.c) { const c = this.c = new (window.AudioContext || webkitAudioContext)(); this.g = c.createGain(); this.g.gain.value = 0; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 500; this.f.connect(this.g).connect(c.destination); for (const [h, a] of [[82.4, .5], [82.8, .4], [123.6, .25], [165.2, .18], [247.4, .08]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = h; g.gain.value = a; o.connect(g).connect(this.f); o.start(); } } this.c?.resume(); }, set(v) { if (this.c) { this.g.gain.setTargetAtTime(this.on ? .025 + v * .18 : 0, this.c.currentTime, .25); this.f.frequency.setTargetAtTime(260 + v * 900, this.c.currentTime, .3); } } };
$('#sound').onclick = () => sound.toggle();

function show(m) { mode = m; w.mode = m; root.dataset.step = m; for (const b of document.querySelectorAll('#steps button')) { const on = b.dataset.step === m; b.setAttribute('aria-pressed', on); on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); } for (const e of document.querySelectorAll('.step')) e.classList.toggle('on', e.dataset.for === m); hold = 0; sung = false; holding = 0; w.all = 0; $('#mtext').textContent = C.mantra; $('#name').style.setProperty('--hold', 0); if (m === 'tantra') { auto = !calm; rest = 0; w.tau = calm ? 65 : 0; $('#krama').value = w.tau * 10; } }
for (const b of document.querySelectorAll('#steps button')) b.onclick = () => { away(); show(mode === b.dataset.step ? 'drift' : b.dataset.step); };
$('#krama').oninput = e => { auto = false; w.tau = e.target.value / 10; };

const nm = $('#name'), down = e => { if (e.type === 'keydown' && (e.repeat || !/^( |Enter)$/.test(e.key))) return; e.preventDefault(); if (e.pointerId !== undefined) nm.setPointerCapture(e.pointerId); holding = 1; nm.focus(); }, up = () => { holding = 0; };
nm.addEventListener('pointerdown', down); nm.addEventListener('keydown', down); for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) nm.addEventListener(n, up); nm.addEventListener('contextmenu', e => e.preventDefault());

// one bubble comes forward, or he does
function fore(i, speak) { w.focus = i; w.him = i === 'him'; if (w.him) w.focus = -1; root.classList.add('fore'); root.classList.toggle('him', w.him); const h = i === HERS; $('#card').hidden = false; $('#ccount').textContent = w.him ? C.him_where : C.count.replace('{n}', i + 1); $('#cname').textContent = w.him ? C.him : h ? W.yogini.name : C.unnamed; $('#cdeva').textContent = w.him ? C.devanagari : h ? W.yogini.devanagari : ''; $('#cdeva').hidden = !(h || w.him); $('#ctext').textContent = w.him ? C.him_text : h ? C.hers_text : C.unnamed_text; $('#copen').hidden = !h; if (speak) $('#cname').focus({ preventScroll: true }); }
function away() { if (!w || (w.focus < 0 && !w.him)) return; w.focus = -1; w.him = false; root.classList.remove('fore', 'him'); $('#card').hidden = true; }
const turn = d => { const i = w.him ? (d > 0 ? 0 : 63) : w.focus + d; i < 0 || i > 63 ? fore('him') : fore(i); };
$('#walk').onclick = () => fore(HERS, true); $('#cprev').onclick = () => turn(-1); $('#cnext').onclick = () => turn(1); $('#cclose').onclick = () => { away(); $('#walk').focus({ preventScroll: true }); };
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#about').open) $('#about').open = false; else away(); } if (root.classList.contains('fore') && !$('#about').open) { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); } });
$('#about').addEventListener('toggle', e => $('#about summary').textContent = e.target.open ? W.about.close : C.about_open);

// how much room the words leave
const fit = () => { const h = innerHeight, el = root.classList.contains('fore') ? $('#card') : $('#deck'), a = $('#who').getBoundingClientRect(); w.want = w.wide ? [.02, .98, Math.max($('#deck').getBoundingClientRect().right, a.right) / innerWidth + .004] : [(a.bottom + 20) / h, Math.max(.4, el.getBoundingClientRect().top / h - .008), 0]; };

if (root.classList.contains('js')) try {
  const cv = $('#world'); w = await Circle.open(cv); window.__w = w; show(['yantra', 'tantra', 'mantra'].includes(Q.get('step')) ? Q.get('step') : 'drift');
  let dn = null; cv.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; }); cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { const p = w.pick(e.clientX, e.clientY); w.hover = typeof p === 'number' ? p : -1; cv.style.cursor = p !== null ? 'pointer' : ''; } });
  cv.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 9 || performance.now() - dn[2] > 600) return; const p = w.pick(e.clientX, e.clientY); if (p === 'front') { if (w.focus === HERS) location.href = $('#copen').href; return; } if (root.classList.contains('fore')) return p === 'him' ? undefined : away(); if (p !== null) fore(p); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; still('graphics lost'); });
  let last = performance.now(), slow = 0, seen = 0; const loop = now => { if (dead) return; requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return;
    if (mode === 'tantra' && auto) { if (w.tau < 65) w.tau = Math.min(65, w.tau + dt * 65 / 24); else if ((rest += dt) > 3.2) { w.tau = 0; rest = 0; } const v = Math.round(w.tau * 10); if (v !== sent) $('#krama').value = sent = v; }
    if (mode === 'mantra') { hold = Math.max(0, Math.min(1, hold + (holding ? dt / 2.8 : -dt / 1.6))); nm.style.setProperty('--hold', hold); if (hold >= 1 && !sung) { sung = true; $('#mtext').textContent = C.mantra_done; } } w.humWant = mode === 'mantra' ? hold : 0; w.all += ((sung && holding ? 1 : 0) - w.all) * Math.min(1, dt * 3); sound.set(w.humWant);
    fit(); w.free ??= w.want.slice(); for (const i of [0, 1, 2]) w.free[i] += (w.want[i] - w.free[i]) * (calm ? 1 : 1 - Math.exp(-dt * 5)); w.step(dt); w.draw();
    const b = w.B[HERS], r = HOME[HERS].r, [x, y] = w.toScreen(b.x, b.y + r * 1.04), g = $('#tag'), W_ = g.offsetWidth; g.style.transform = `translate(${Math.max(4, Math.min(innerWidth - W_ - 4, x - W_ / 2)).toFixed(1)}px,${Math.max(w.wide ? 0 : 40, y - 30).toFixed(1)}px)`;
    if (raw < .2 && seen++ > 40) { slow = slow * .96 + raw * .04; if (seen > 160 && slow > .030 && w.q > .55) { w.q *= .8; w.size(); seen = 60; slow = .016; } } };
  requestAnimationFrame(loop);
} catch (e) { console.warn(e); still(e.message); }
