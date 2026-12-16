// Marble Run – the page: a fixed 1080×1920 picture (YouTube Short) fitted into the window, the player bar,
// the sound in sync with the picture, ⚙ (lil-gui) for camera and look, a free camera (C).
// Time t is the only state: everything (marbles, gate, camera) is computed from t, so scrubbing, pause,
// screenshots (tools/snap.mjs) and rendering (tools/render.mjs, window.__stage.advanceTo) all agree.
// URL: ?w=540 – render width (height follows 9:16), ?ss=2 – supersampling, ?sound=0, ?auto=0 (camera from the free camera),
// ?course=winter – the winter course (src/race/pick.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { createMarbleScene as toyScene } from './race/scene.js';
import { createWinterScene } from './race/winter/scene.js';
import { COURSE, FILE } from './race/pick.js';
import { createAutoCam } from './race/autocam.js';
import { DURATION as RACE } from './race/playback.js';
import { createTimeline, slowMotions } from './race/time.js';

const url = new URLSearchParams(location.search);
// t is film time (= race time as long as race/time.js lists no slow motion)
const film = createTimeline(RACE, slowMotions());
const DURATION = film.duration;
const W = +(url.get('w') ?? 1080);
const H = Math.round((W * 16) / 9);
const SS = +(url.get('ss') ?? 1);

// ---------------------------------------------------------------- renderer, scene, camera
const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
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

// the shots themselves (where the camera stands, when it cuts) are in race/shots.js
const CAM = { auto: url.get('auto') !== '0', zoom: 1 };
settings.folder('camera', 'Camera', CAM, {
  auto: { label: 'shots of the film' },
  zoom: { label: 'zoom ×', min: 0.3, max: 3, step: 0.02 },
});

const autoCam = createAutoCam(THREE, CAM);
const createMarbleScene = COURSE === 'winter' ? createWinterScene : toyScene;
const world = createMarbleScene(THREE, { scene, renderer, camera, settings, width: W, height: H, ss: SS, hides: autoCam.hides });

// ---------------------------------------------------------------- time and sound
let t = 0;
let paused = true;
let freeCam = false;
let last = performance.now();
const audio = new Audio(`${FILE}.mp3`);
audio.preload = 'auto';
let sound = url.get('sound') !== '0';

function frame(filmTime, view) {
  const time = film.toRace(filmTime);
  let inside = null; // free camera: follows from where it looks
  if (view || (!freeCam && CAM.auto)) {
    const c = view ?? autoCam.at(time);
    camera.position.copy(c.pos);
    controls.target.copy(c.look);
    camera.lookAt(controls.target);
    inside = c.inside;
    if (camera.fov !== c.fov) {
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
    }
  }
  if (freeCam) controls.update();
  world.update(time, controls.target, inside);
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
  else if (e.code === 'ArrowDown') seek(film.toFilm(autoCam.shots.find((s) => s.from > film.toRace(t) + 0.02)?.from ?? RACE));
  else if (e.code === 'ArrowUp') seek(film.toFilm(autoCam.shots.findLast((s) => s.from < film.toRace(t) - 0.5)?.from ?? 0));
  else if (e.code === 'Home') seek(0);
  else if (e.code === 'KeyC') toggleCam();
  else if (e.code === 'KeyH') document.body.classList.toggle('hide');
  else return;
  e.preventDefault();
});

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
// one picture of every shot in advance: the graphics card prepares all materials now, not in the middle of the film
for (const s of autoCam.shots) frame(film.toFilm((s.from + s.to) / 2));
requestAnimationFrame(tick);

// for tools/snap.mjs and tools/render.mjs
window.__stage = {
  duration: DURATION,
  shots: autoCam.shots.map(({ id, from, to }) => ({ id, from: film.toFilm(from), to: film.toFilm(to) })),
  /** view { pos, look, fov, inside } – another camera than the film's, to try places out */
  advanceTo(time, view) {
    driven = true;
    paused = true;
    t = time;
    frame(t, view);
  },
  png: () => renderer.domElement.toDataURL('image/png'),
};
