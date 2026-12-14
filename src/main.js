// Marble Run – the page: a fixed 1080×1920 picture (YouTube Short) fitted into the window, the player bar,
// the sound in sync with the picture, ⚙ (lil-gui) for camera, look and the track (re-runs the race in the page),
// a free camera (C).
// Time t is the only state: everything (marbles, gate, camera) is computed from t, so scrubbing, pause,
// screenshots (tools/snap.mjs) and rendering (tools/render.mjs, window.__stage.advanceTo) all agree.
// URL: ?w=540 – render width (height follows 9:16), ?sound=0, ?auto=0 (camera from the free camera).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { createMarbleScene } from './race/scene.js';
import { createAutoCam } from './race/autocam.js';
import { DURATION, setRecording } from './race/playback.js';
import { TRACK, buildCourse } from './race/track.js';
import { encodeWav } from './race/sim.js';

const url = new URLSearchParams(location.search);
const W = +(url.get('w') ?? 1080);
const H = Math.round((W * 16) / 9);

// ---------------------------------------------------------------- renderer, scene, camera
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;

// ---------------------------------------------------------------- ⚙ (lil-gui, not saved – copy values into the code)
const gui = new GUI({ title: '⚙ Settings' });
gui.close();
const settings = {
  folder(id, name, P, defs) {
    const f = gui.addFolder(name);
    f.close();
    for (const [k, d] of Object.entries(defs)) {
      const c = d.kolor ? f.addColor(P, k) : typeof P[k] === 'boolean' ? f.add(P, k) : f.add(P, k, d.min, d.max, d.step);
      c.name(d.label ?? k);
    }
    return f;
  },
};

const CAM = { auto: url.get('auto') !== '0', dist: 0.3, spread: 1.2, maxDist: 0.9, elevation: 42, funnelElevation: 64, azimuth: 155, orbit: 0, focus: 0.4, turn: 1.0, smooth: 0.28, fov: 40 };
settings.folder('camera', 'Camera', CAM, {
  auto: { label: 'auto follow' },
  dist: { label: 'distance [m]', min: 0.1, max: 1.5, step: 0.01 },
  spread: { label: 'back off with the pack spread', min: 0, max: 4, step: 0.05 },
  maxDist: { label: 'max distance [m]', min: 0.3, max: 4, step: 0.05 },
  elevation: { label: 'elevation [°]', min: -10, max: 85, step: 1 },
  funnelElevation: { label: 'elevation over the funnel [°]', min: 0, max: 89, step: 1 },
  azimuth: { label: 'side (0 = ahead, 180 = behind) [°]', min: -180, max: 180, step: 1 },
  orbit: { label: 'orbit [°/s]', min: -10, max: 10, step: 0.1 },
  focus: { label: 'leading group: within [m] of the leader', min: 0.05, max: 5, step: 0.05 },
  turn: { label: 'turn smoothing [s]', min: 0.2, max: 4, step: 0.05 },
  smooth: { label: 'smoothing [s]', min: 0.1, max: 2, step: 0.05 },
  fov: { label: 'lens (fov) [°]', min: 15, max: 80, step: 1 },
});

const world = createMarbleScene(THREE, { scene, renderer, camera, settings });
let autoCam = createAutoCam(THREE, CAM);

// ---------------------------------------------------------------- time and sound
let t = 0;
let paused = true;
let freeCam = false;
let last = performance.now();
const audio = new Audio('race.mp3');
audio.preload = 'auto';
let sound = url.get('sound') !== '0';

function frame(time) {
  if (!freeCam && CAM.auto) {
    const c = autoCam.at(time);
    camera.position.copy(c.pos);
    controls.target.copy(c.look);
    camera.lookAt(c.look);
  }
  if (camera.fov !== CAM.fov) {
    camera.fov = CAM.fov;
    camera.updateProjectionMatrix();
  }
  if (freeCam) controls.update();
  world.update(time, controls.target);
  world.render();
}

// ---------------------------------------------------------------- player bar
const $ = (id) => document.getElementById(id);
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
$('seek').max = DURATION;
const syncBar = () => {
  $('seek').value = t;
  $('time').textContent = fmt(t);
  $('play').textContent = paused ? '▶' : '❚❚';
  $('mute').textContent = sound ? '🔊' : '🔇';
  $('cam').classList.toggle('on', freeCam);
};
const seek = (v) => {
  t = Math.max(0, Math.min(DURATION, v));
  audio.currentTime = t;
};
const togglePlay = () => {
  if (t >= DURATION) seek(0);
  paused = !paused;
  if (!paused && sound) {
    audio.currentTime = t;
    audio.play().catch(() => {});
  } else audio.pause();
};
$('play').onclick = togglePlay;
$('mute').onclick = () => {
  sound = !sound;
  if (!sound) audio.pause();
  else if (!paused) {
    audio.currentTime = t;
    audio.play().catch(() => {});
  }
};
$('seek').oninput = (e) => seek(+e.target.value);
const toggleCam = () => {
  freeCam = !freeCam;
  controls.enabled = freeCam;
};
$('cam').onclick = toggleCam;
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (e.code === 'Space') togglePlay();
  else if (e.code === 'ArrowLeft') seek(t - (e.shiftKey ? 0.1 : 2));
  else if (e.code === 'ArrowRight') seek(t + (e.shiftKey ? 0.1 : 2));
  else if (e.code === 'Home') seek(0);
  else if (e.code === 'KeyC') toggleCam();
  else if (e.code === 'KeyH') document.body.classList.toggle('hide');
  else return;
  e.preventDefault();
});

// ---------------------------------------------------------------- ⚙ Track: change the course, re-run the physics here
// The same simulation as `npm run bake` (sim.js), in a worker. Not saved: "copy values" → into TRACK in track.js
// (or `npm run bake -- --track '<values>'`).
const T = { ...TRACK };
const trackGui = gui.addFolder('Track (re-run the race)');
trackGui.close();
const TRACK_UI = {
  startSlope: ['first straight slope [°]', 0.5, 10, 0.1],
  straightSlope: ['straights slope [°]', 0.5, 10, 0.1],
  hairpinSlope: ['hairpins slope [°]', 0.5, 8, 0.1],
  hairpinBank: ['hairpins banking [°]', 0, 30, 1],
  pegSlope: ['pegboard slope [°]', 4, 30, 0.5],
  pegRows: ['pegboard rows', 2, 12, 1],
  bendSlope: ['bend into the funnel slope [°]', 1, 10, 0.1],
  funnelK: ['funnel depth (more = shorter spin)', 0.006, 0.03, 0.001],
  sSlope: ['S-bends slope [°]', 0.5, 10, 0.1],
  finishSlope: ['finish straight slope [°]', 0.5, 8, 0.1],
};
const trackCtl = Object.entries(TRACK_UI).map(([k, [label, min, max, step]]) => trackGui.add(T, k, min, max, step).name(label));
const status = document.createElement('div');
status.id = 'status';
document.body.appendChild(status);
let worker = null;
let audioUrl = null;
const say = (html, hideIn) => {
  status.innerHTML = html;
  status.hidden = !html;
  clearTimeout(say.timer);
  if (hideIn) say.timer = setTimeout(() => (status.hidden = true), hideIn);
};
const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const TA = {
  rerun() {
    if (worker) return;
    const course = buildCourse(T);
    paused = true;
    audio.pause();
    say('Simulating… 0.0 s');
    worker = new Worker(new URL('./race/bake.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.progress) {
        const p = data.progress;
        say(p.sound ? 'Synthesising the sound…' : `Simulating… ${p.t.toFixed(1)} s of the race${p.doneAt ? ' – all in' : ''}`);
        return;
      }
      worker.terminate();
      worker = null;
      if (data.error) return say(`Re-run failed:<br><small>${esc(data.error.split('\n')[0])}</small>`, 8000);
      setRecording(data.rec);
      world.setCourse(course);
      autoCam = createAutoCam(THREE, CAM, course);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(new Blob([encodeWav(data.sound)], { type: 'audio/wav' }));
      audio.src = audioUrl;
      $('seek').max = DURATION;
      seek(0);
      const rows = data.order.map((o, i) => `${i + 1}. ${o.name} – ${o.finish != null ? `${o.finish.toFixed(2)} s` : '<b>LOST</b>'}`);
      say(`New race, ${DURATION.toFixed(1)} s<br>${rows.join('<br>')}`, 8000);
    };
    worker.onerror = (e) => {
      worker?.terminate();
      worker = null;
      say(`Re-run failed: ${esc(e.message || 'worker error')}`, 8000);
    };
    worker.postMessage({ track: { ...T } });
  },
  reset() {
    Object.assign(T, TRACK);
    trackCtl.forEach((c) => c.updateDisplay());
  },
  copy() {
    const changed = Object.fromEntries(Object.entries(T).filter(([k, v]) => v !== TRACK[k]));
    const text = JSON.stringify(changed);
    navigator.clipboard?.writeText(text).then(
      () => say(`Copied: ${esc(text)}`, 4000),
      () => say(`Values: ${esc(text)}`, 10000),
    ) ?? say(`Values: ${esc(text)}`, 10000);
  },
};
trackGui.add(TA, 'rerun').name('▶ re-run the race');
trackGui.add(TA, 'reset').name('reset to the code values');
trackGui.add(TA, 'copy').name('copy values');

// ---------------------------------------------------------------- loop (the picture follows the sound while playing)
let driven = false; // snap/render drive time themselves
function tick(now) {
  requestAnimationFrame(tick);
  if (driven) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused) {
    t += dt;
    if (sound && !audio.paused && Math.abs(audio.currentTime - t) > 0.12) t = audio.currentTime;
    if (t >= DURATION) {
      t = DURATION;
      paused = true;
      audio.pause();
    }
  }
  frame(t);
  syncBar();
}
requestAnimationFrame(tick);

// for tools/snap.mjs and tools/render.mjs
window.__stage = {
  get duration() {
    return DURATION;
  },
  advanceTo(time) {
    driven = true;
    paused = true;
    t = time;
    frame(t);
  },
  png: () => renderer.domElement.toDataURL('image/png'),
};
