// Sled ride page: play / pause, jump to a section, drag the picture to look around. Time t is the only state.
import * as THREE from 'three';
import { createRide } from './scene.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
const ride = createRide(renderer);
const { track, duration, camera } = ride;

function fit() {
  const r = canvas.parentElement.getBoundingClientRect();
  const h = Math.min(r.height, (r.width * 16) / 9);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(Math.floor((h * 9) / 16), Math.floor(h));
  draw();
}
let t = 0;
let playing = false;
let last = 0;
const look = { yaw: 0, pitch: 0 };
let drag = null;

// ------------------------------------------------------------ sections
const groups = [];
for (const s of Object.values(track.spans)) {
  const g = groups[groups.length - 1];
  if (g && g.name === s.name) g.t1 = s.t1;
  else groups.push({ name: s.name, t0: groups.length ? s.t0 : 0, t1: s.t1 });
}
const chips = groups.map((g) => {
  const b = document.createElement('button');
  b.textContent = g.name;
  b.onclick = () => seek(g.t0 + 0.01);
  $('sections').append(b);
  return b;
});
$('seek').max = duration;

// ------------------------------------------------------------ sound: wind and runners from noise, a thump on landing
let snd = null;
function startSound() {
  if (snd) return snd.ctx.resume();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const voice = (type, f, q) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    return { filter, gain };
  };
  snd = { ctx, wind: voice('bandpass', 400, 0.6), ice: voice('highpass', 2600, 0.4), thump: voice('lowpass', 110, 0.7) };
}
function mixSound(s) {
  if (!snd) return;
  const on = playing ? 1 : 0;
  const set = (p, x) => p.setTargetAtTime(x, snd.ctx.currentTime, 0.05);
  const k = Math.min(1, s.v / 21);
  set(snd.wind.gain.gain, on * 0.5 * k * k);
  set(snd.wind.filter.frequency, 250 + 900 * k);
  set(snd.ice.gain.gain, on * (s.flying ? 0 : 0.1 * k));
  set(snd.thump.gain.gain, on * (s.landed > 0 && s.landed < 0.18 ? 2.2 : 0));
}

function draw() {
  const s = ride.update(t, look);
  $('seek').value = t;
  $('time').textContent = `${t.toFixed(0)} s`;
  $('speed').textContent = `${Math.round(s.v * 3.6)} km/h`;
  groups.forEach((g, i) => {
    const on = t >= g.t0 && (t < g.t1 || i === groups.length - 1);
    if (on && !chips[i].classList.contains('on') && !window.__still) $('sections').scrollTo({ left: chips[i].offsetLeft - 80, behavior: 'smooth' });
    chips[i].classList.toggle('on', on);
  });
  mixSound(s);
}
const seek = (x) => {
  t = Math.max(0, Math.min(duration, x));
  draw();
};
function play(on) {
  if (on && t >= duration - 0.05) t = 0;
  playing = on;
  last = performance.now();
  if (on) startSound();
  $('play').textContent = on ? 'Pauza' : 'Jedź';
  $('go').hidden = on || t > 0;
  draw();
}
$('play').onclick = () => play(!playing);
$('go').onclick = () => play(true);
$('seek').oninput = (e) => seek(+e.target.value);
$('names').onchange = (e) => {
  ride.labels.visible = e.target.checked;
  draw();
};
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  look.yaw = Math.max(-0.7, Math.min(0.7, look.yaw + (e.clientX - drag[0]) * 0.004));
  look.pitch = Math.max(-0.4, Math.min(0.4, look.pitch + (e.clientY - drag[1]) * 0.004));
  drag = [e.clientX, e.clientY];
  if (!playing) draw();
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
  if (e.code === 'Space') e.preventDefault(), play(!playing);
  if (e.code === 'ArrowLeft') seek(t - 2);
  if (e.code === 'ArrowRight') seek(t + 2);
});
function loop(now) {
  requestAnimationFrame(loop);
  if (!playing) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  t += dt;
  if (!drag) {
    look.yaw *= Math.exp(-dt * 1.6);
    look.pitch *= Math.exp(-dt * 1.6);
  }
  if (t >= duration) (t = duration), play(false);
  else draw();
}
document.addEventListener('visibilitychange', () => document.hidden && playing && play(false));
addEventListener('resize', fit);
window.__sled = { seek, duration, camera };
fit();
requestAnimationFrame(loop);
