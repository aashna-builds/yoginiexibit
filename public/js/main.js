import { World, calm } from './world.js';
const $ = s => document.querySelector(s), root = document.documentElement, W = JSON.parse($('#words').textContent), Q = new URLSearchParams(location.search);
const store = { get lit() { try { return localStorage.getItem('lamp-1') === '1'; } catch { return false; } }, light() { try { localStorage.setItem('lamp-1', '1'); } catch { } } };
const still = why => { console.info('Still version:', why); root.classList.remove('js'); for (const e of document.querySelectorAll('[hidden]')) if (e.id !== 'again' && e.id !== 'release') e.hidden = false; };
const BASE = root.dataset.base || '';
const wait = ms => new Promise(r => setTimeout(r, ms));
let w, step = 'yantra', play = null, holding = 0, hold = 0, done = false, dead = false;

// a low, plain tone. No syllables. Off until asked for
const sound = { on: false, toggle() { this.on = !this.on; $('#sound').textContent = this.on ? W.ui.sound_on : W.ui.sound_off; $('#sound').setAttribute('aria-pressed', this.on); if (this.on && !this.c) { const c = this.c = new (window.AudioContext || webkitAudioContext)(); this.g = c.createGain(); this.g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.connect(this.g).connect(c.destination); this.f = f; for (const [h, a] of [[110, .5], [110.4, .4], [165, .22], [220.5, .16]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = h; g.gain.value = a; o.connect(g).connect(f); o.start(); } } this.c?.resume(); }, set(v) { if (this.c) { this.g.gain.setTargetAtTime(this.on ? .03 + v * .17 : 0, this.c.currentTime, .25); this.f.frequency.setTargetAtTime(300 + v * 900, this.c.currentTime, .3); } } };
$('#sound').onclick = () => sound.toggle();

// on a phone the picture takes exactly the space the words leave free
const fit = () => { if (!w) return; const h = innerHeight, home = root.dataset.at === 'home', el = home ? $('#home h1') : root.classList.contains('ended') ? $('#ending') : $('#deck'); const words = home ? [$('#home h1'), $('#home .lead')] : root.classList.contains('ended') ? [$('#ending')] : [$('#deck'), $('#who')]; w.want = [home ? .07 : .10, Math.max(.36, el.getBoundingClientRect().top / h - .012), Math.max(...words.map(e => e.getBoundingClientRect().right)) / innerWidth + .01]; };
const at = p => { root.dataset.at = p; if (w) w.at = p; $('#world').setAttribute('aria-label', p === 'home' ? W.ui.code_alt : W.ui.figure_alt); };
function show(s) { step = s; root.dataset.step = s; for (const b of document.querySelectorAll('#steps button')) b.dataset.step === s ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); for (const e of document.querySelectorAll('.step')) e.classList.toggle('on', e.dataset.for === s); }
const run = (to, secs) => { if (calm) { w.k = to; play = null; $('#krama').value = to * 1000; } else play = { from: w.k, to, t: 0, d: Math.max(.6, secs * Math.abs(to - w.k)) }; };
function go(s, slow = 7.5) { root.classList.remove('ended'); $('#again').hidden = true; show(s); if (s === 'yantra') run(0, 5); else if (s === 'tantra') run(1, slow); else { run(1, 3); reset(); } }
function reset() { hold = 0; done = false; $('#mtext').textContent = W.steps.mantra.text; $('#release').hidden = true; $('#name').hidden = false; }
for (const b of document.querySelectorAll('#steps button')) b.onclick = () => go(b.dataset.step);
$('#krama').oninput = e => { play = null; w.k = e.target.value / 1000; };

const nm = $('#name'), down = e => { if (e.type === 'keydown' && (e.repeat || !/^( |Enter)$/.test(e.key))) return; e.preventDefault(); if (e.pointerId !== undefined) nm.setPointerCapture(e.pointerId); holding = 1; nm.focus(); }, up = () => { holding = 0; };
nm.addEventListener('pointerdown', down); nm.addEventListener('keydown', down); for (const n of ['pointerup', 'pointercancel', 'blur']) nm.addEventListener(n, up); nm.addEventListener('keyup', up); nm.addEventListener('contextmenu', e => e.preventDefault());
function complete() { done = true; store.light(); w.lampWant = 1; $('#mtext').textContent = W.steps.mantra.done; $('#release').hidden = false; nm.hidden = true; holding = 0; $('#release').focus({ preventScroll: true }); }
$('#release').onclick = () => { show('yantra'); run(0, 7); setTimeout(() => { if (step === 'yantra') { root.classList.add('ended'); $('#again').hidden = false; } }, calm ? 0 : 5200); };
$('#again').onclick = () => go('tantra');

$('#scan').onclick = async () => { const s = $('#status'); $('#scan').disabled = true; s.textContent = W.home.scanning; w.yaw *= .3;
  if (!calm) { w.lens = 0; await wait(1300); } let url = null; for (let i = 0; i < 4 && !url; i++) { url = w.scan(); if (!url) await wait(350); } w.lens = null; let p; try { p = new URL(url).pathname; } catch { }
  $('#scan').disabled = false; if (p !== BASE + '/y/1') { s.textContent = W.home.read_fail; return; } s.textContent = W.home.read_ok; await wait(calm ? 0 : 600); history.pushState({}, '', p + location.search); enter(); s.textContent = ''; };
function enter() { root.classList.add('world-her'); document.title = W.yogini.name; at('her'); if (calm) go('tantra'); else { show('yantra'); setTimeout(() => step === 'yantra' && !root.classList.contains('ended') && go('tantra'), 1300); } }
function leave() { root.classList.remove('ended'); document.title = W.site_title; show('yantra'); run(0, 4); at('home'); }
$('#back').onclick = e => { if (dead || !w) return; e.preventDefault(); history.pushState({}, '', BASE + '/' + location.search); leave(); };
addEventListener('popstate', () => { if (w) location.pathname.startsWith(BASE + '/y/1') ? enter() : leave(); });
$('#about').addEventListener('toggle', e => $('#about summary').textContent = e.target.open ? W.about.close : W.about.open); addEventListener('keydown', e => { if (e.key === 'Escape') $('#about').open = false; });

if (root.classList.contains('js')) try {
  w = await World.open($('#world')); if (store.lit) w.lamp = w.lampWant = 1; root.dataset.page === 'home' ? (at('home'), show('yantra')) : enter();
  if (Q.has('k')) { at('her'); show('tantra'); w.k = +Q.get('k'); w.awake = 1; w.view = w.k; play = null; clearTimeout(0); step = 'tantra'; }
  $('#world').addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; still('graphics lost'); });
  let last = performance.now(), slow = 0, seen = 0; const loop = now => { if (dead) return; requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return;
    if (play) { play.t += dt / play.d; const e = Math.min(1, play.t); w.k = play.from + (play.to - play.from) * e; if (e >= 1) play = null; $('#krama').value = w.k * 1000; }
    if (step === 'mantra' && !done) { hold = Math.max(0, Math.min(1, hold + (holding ? dt / 2.4 : -dt / 1.2))); nm.style.setProperty('--hold', hold); if (hold >= 1) complete(); } w.humWant = step === 'mantra' ? (done ? .25 : hold) : 0; sound.set(w.humWant);
    if (w.lens != null) { w.lens += dt / 1.3; w.U.scan.value = w.HALF * (1.1 - 2.2 * w.lens); } else w.U.scan.value = 9;
    fit(); w.free ??= w.want.slice(); for (const i of [0, 1, 2]) w.free[i] += (w.want[i] - w.free[i]) * (calm ? 1 : 1 - Math.exp(-dt * 3)); w.step(dt); w.draw(); if (raw < .2 && seen++ > 40) { slow = slow * .96 + raw * .04; if (seen > 160 && slow > .030 && w.q > .55) { w.q *= .8; w.size(); seen = 60; slow = .016; } } };
  requestAnimationFrame(loop); window.__w = w;
} catch (e) { still(e.message); }
