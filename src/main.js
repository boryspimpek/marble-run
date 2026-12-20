// Marble Run – the page: a fixed 1080×1920 picture (YouTube Short) fitted into the window, the player bar,
// a timeline where the camera is set by hand (editor.js), the sound in sync with the picture, ⚙ (lil-gui) for camera and look, a free camera (C).
// Time t is the only state: everything (marbles, gate, camera) is computed from t, so scrubbing, pause,
// screenshots (tools/snap.mjs) and rendering (tools/render.mjs, window.__stage.advanceTo) all agree.
// URL: ?w=540 – render width (height follows 9:16), ?ss=2 – supersampling, ?sound=0, ?auto=0 (camera from the free camera),
// ?film=race – another film (race/film.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { FILM } from './race/film.js';
import { createCamTrack } from './race/camtrack.js';
import { createEditor } from './editor.js';
import { createAutoCam } from './race/autocam.js';
import { DURATION as RACE, SIM } from './race/playback.js';
import { createTimeline, slowMotions } from './race/time.js';

const { createMarbleScene } = await { pirates: () => import('./race/pirates/scene.js'), dino: () => import('./race/dino/scene.js'), kitchen: () => import('./race/kitchen/scene.js'), fair: () => import('./race/fair/scene.js'), cars: () => import('./race/cars/scene.js'), sand: () => import('./race/sand/scene.js'), xmas: () => import('./race/xmas/scene.js'), candy: () => import('./race/candy/scene.js'), night: () => import('./race/night/scene.js'), race: () => import('./race/scene.js') }[FILM]();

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

// frames set by hand on the timeline (none yet: the server answers with a page or 404)
const track = createCamTrack(await fetch(`${FILM}.camera.json`, { cache: 'no-store' }).then((r) => r.json()).catch(() => []));
const autoCam = createAutoCam(THREE, CAM, track);
const world = createMarbleScene(THREE, { scene, renderer, camera, settings, width: W, height: H, ss: SS, hides: autoCam.hides });

// ---------------------------------------------------------------- time and sound
let t = 0;
let paused = true;
let freeCam = false;
let last = performance.now();
const audio = new Audio(`${FILM}.mp3`);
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
const syncBar = () => {
  $('time').textContent = fmt(t);
  $('play').textContent = paused ? '▶' : '❚❚';
  $('mute').textContent = sound ? '🔊' : '🔇';
  $('cam').classList.toggle('on', freeCam);
  editor.sync();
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
const toggleCam = () => (freeCam = !freeCam);
// touching the picture = framing: the camera stays where you put it until the frame is saved (K) or dropped (Esc)
controls.enabled = true;
controls.addEventListener('start', () => (freeCam = true));
const editor = createEditor({
  el: $('editor'),
  track,
  shots: autoCam.shots,
  passes: SIM.passes,
  // the timeline speaks race time
  player: {
    duration: RACE,
    time: () => film.toRace(t),
    seek: (v) => seek(film.toFilm(v)),
    pause: () => paused || togglePlay(),
    framing: () => freeCam,
    stopFraming: () => (freeCam = false),
    view: () => ({ pos: camera.position.toArray(), look: controls.target.toArray(), fov: camera.fov }),
    lens(fov) {
      freeCam = true;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
  },
});
$('cam').onclick = toggleCam;
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (e.code === 'Space') togglePlay();
  else if (e.code === 'ArrowLeft') seek(t - (e.shiftKey ? 0.1 : 2));
  else if (e.code === 'ArrowRight') seek(t + (e.shiftKey ? 0.1 : 2));
  else if (e.code === 'ArrowDown') seek(film.toFilm(editor.marks().find((m) => m > film.toRace(t) + 0.02) ?? RACE));
  else if (e.code === 'ArrowUp') seek(film.toFilm(editor.marks().findLast((m) => m < film.toRace(t) - (paused ? 0.02 : 0.5)) ?? 0));
  else if (e.code === 'Home') seek(0);
  else if (e.code === 'KeyK') editor.add();
  else if (e.code === 'Delete') editor.remove();
  else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) editor.undo();
  else if (e.code === 'Escape') freeCam = false;
  else if (e.code === 'KeyC' && !e.ctrlKey) toggleCam();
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
