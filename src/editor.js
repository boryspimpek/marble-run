// The timeline under the picture, where the camera of the film is set by hand: drag the picture to frame it, choose a
// moment, press K (or double-click the timeline) – the camera travels from key to key (race/camtrack.js).
// Every change is saved at once through the dev server (vite.config.js) to public/<film>.camera.json.
import { FILM } from './race/film.js';
import { cleanKeys } from './race/camtrack.js';

const NEAR = 0.06; // a key this close to the playhead [s] is the one being worked on

/** player: { duration, time(), seek(t), pause(), framing(), stopFraming(), view() → { pos, look, fov } } */
export function createEditor({ el, track, shots, passes, player }) {
  const D = player.duration;
  el.innerHTML = `
    <div id="tl-tools">
      <button id="tl-add" title="Save the frame you see at this moment (K)">＋ Frame</button>
      <button id="tl-del" title="Delete this frame (Delete)">Delete</button>
      <button id="tl-undo" title="Undo (Ctrl+Z)">Undo</button>
      <span class="sep"></span>
      <span class="dim">then</span>
      <span id="tl-next">
        <button data-n="glide" title="The camera travels to the next frame">Glide</button><button data-n="cut" title="The camera stays, then cuts to the next frame">Hold + cut</button><button data-n="film" title="Back to the automatic shots until the next frame">Auto film</button>
      </span>
      <span class="sep"></span>
      <label class="dim" title="Lens: narrow … wide">Lens <input id="tl-fov" type="range" min="12" max="80" step="0.5" /></label>
      <span id="tl-hint"></span>
      <span id="tl-state"></span>
    </div>
    <div id="tl"><div id="tl-ticks"></div><div id="tl-blocks"></div><div id="tl-events"></div><div id="tl-keys"></div><div id="tl-head"></div></div>`;
  const $ = (id) => el.querySelector(`#${id}`);
  const tl = $('tl');
  const pct = (t) => `${(Math.max(0, Math.min(D, t)) / D) * 100}%`;
  const div = (parent, cls, css, text = '') => {
    const d = document.createElement('div');
    d.className = cls;
    Object.assign(d.style, css);
    d.textContent = text;
    parent.append(d);
    return d;
  };

  // ---------------------------------------------------------------- saving, undo
  const past = [];
  const copy = () => cleanKeys(track.keys);
  let saving = Promise.resolve();
  let version = 0;
  const save = () => {
    const body = JSON.stringify(copy(), (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v), 1);
    const mine = ++version;
    $('tl-state').textContent = 'saving…';
    $('tl-state').className = '';
    saving = saving.then(async () => {
      if (mine !== version) return; // a newer one is waiting
      const ok = await fetch(`/__camera/${FILM}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }).then((r) => r.ok, () => false);
      if (mine !== version) return;
      $('tl-state').textContent = ok ? 'saved ✓' : 'NOT SAVED – is npm run dev running?';
      $('tl-state').className = ok ? '' : 'bad';
    });
  };
  const change = (keys, before = copy()) => {
    past.push(before);
    track.set(keys);
    draw();
    save();
  };
  const undo = () => {
    if (!past.length) return;
    track.set(past.pop());
    player.stopFraming();
    draw();
    save();
  };

  // ---------------------------------------------------------------- what the buttons do
  /** index of the key at the playhead, −1 = none */
  const here = () => {
    const t = player.time();
    let best = -1;
    track.keys.forEach((k, i) => Math.abs(k.t - t) < NEAR && (best < 0 || Math.abs(k.t - t) < Math.abs(track.keys[best].t - t)) && (best = i));
    return best;
  };
  const add = () => {
    player.pause();
    const keys = copy();
    const i = here();
    const v = player.view();
    if (i >= 0) Object.assign(keys[i], v);
    else {
      const t = player.time();
      keys.push({ t, ...v, next: keys[track.index(t)]?.next ?? 'glide' });
    }
    change(keys);
    player.stopFraming();
  };
  const remove = () => {
    const i = here();
    if (i < 0) return;
    change(copy().filter((_, j) => j !== i));
    player.stopFraming();
  };
  $('tl-add').onclick = add;
  $('tl-del').onclick = remove;
  $('tl-undo').onclick = undo;
  for (const b of el.querySelectorAll('[data-n]'))
    b.onclick = () => {
      const i = track.index(player.time());
      const keys = copy();
      if (i < 0 || keys[i].next === b.dataset.n) return;
      keys[i].next = b.dataset.n;
      change(keys);
    };
  $('tl-fov').oninput = (e) => player.lens(+e.target.value);
  el.addEventListener('click', (e) => e.target.closest('button')?.blur()); // Space plays, it does not press the button again
  $('tl-fov').onchange = (e) => e.target.blur();

  // ---------------------------------------------------------------- mouse on the timeline
  const timeAt = (e) => {
    const r = tl.getBoundingClientRect();
    return Math.max(0, Math.min(D, ((e.clientX - r.left) / r.width) * D));
  };
  tl.onpointerdown = (e) => {
    if (e.button) return;
    const key = e.target.closest('.key');
    tl.setPointerCapture(e.pointerId);
    let moved = false;
    if (!key) {
      player.seek(timeAt(e));
      tl.onpointermove = (m) => player.seek(timeAt(m));
    } else {
      const i = +key.dataset.i;
      const before = copy();
      const x0 = e.clientX;
      player.pause();
      player.stopFraming();
      player.seek(before[i].t);
      tl.onpointermove = (m) => {
        if (!moved && Math.abs(m.clientX - x0) < 4) return;
        moved = true;
        const keys = copy();
        keys[i].t = Math.max((before[i - 1]?.t ?? -0.1) + 0.1, Math.min((before[i + 1]?.t ?? D + 0.1) - 0.1, timeAt(m)));
        track.set(keys);
        player.seek(keys[i].t);
        draw();
      };
      tl.onlostpointercapture = () => moved && change(copy(), before);
    }
    tl.onpointerup = () => (tl.onpointermove = null);
    if (!key) tl.onlostpointercapture = () => (tl.onpointermove = null);
  };
  tl.ondblclick = (e) => !e.target.closest('.key') && add();

  // ---------------------------------------------------------------- drawing
  function draw() {
    const K = track.keys;
    $('tl-blocks').replaceChildren();
    $('tl-keys').replaceChildren();
    // automatic shots where the film plays by itself, own stretches elsewhere
    const own = K.map((k, i) => ({ from: k.t, to: K[i + 1]?.t ?? D, next: k.next }));
    const free = [{ from: 0, to: K[0]?.t ?? D }, ...own.filter((s) => s.next === 'film')];
    for (const f of free)
      for (const s of shots) {
        const [a, b] = [Math.max(f.from, s.from), Math.min(f.to, s.to)];
        if (b - a > 0.02) div($('tl-blocks'), 'auto', { left: pct(a), width: pct(b - a) }, s.id);
      }
    own.forEach((s, i) => s.next !== 'film' && div($('tl-blocks'), `own ${s.next === 'glide' && K[i + 1] ? 'glide' : 'hold'}`, { left: pct(s.from), width: pct(s.to - s.from) }, s.next === 'glide' && K[i + 1] ? 'glide' : 'hold'));
    K.forEach((k, i) => {
      const d = div($('tl-keys'), 'key', { left: pct(k.t) });
      d.dataset.i = i;
      d.title = `frame ${i + 1} – click to see it, drag to move it in time`;
    });
  }
  function drawStatic() {
    $('tl-ticks').replaceChildren();
    $('tl-events').replaceChildren();
    const w = tl.clientWidth || 1000;
    const step = [1, 2, 5, 10, 20, 30].find((s) => (s / D) * w > 34) ?? 60;
    for (let t = 0; t < D; t += step) div($('tl-ticks'), 'tick', { left: pct(t) }, `${t}`);
    // where the first marble gets to, as far as there is room for the names
    let x = -1e9;
    for (const [tag, v] of Object.entries(passes).sort((a, b) => a[1][0] - b[1][0])) {
      const p = (v[0] / D) * w;
      if (v[0] < 0.1 || p < x) continue;
      div($('tl-events'), 'event', { left: pct(v[0]) }, tag);
      x = p + 14 + tag.length * 6.5;
    }
  }
  addEventListener('resize', drawStatic);
  drawStatic();
  draw();

  return {
    add, remove, undo,
    /** times worth jumping to: own frames, and the shots of the film where it plays by itself */
    marks: () => [...track.keys.map((k) => k.t), ...shots.filter((s) => !track.at(s.from)).map((s) => s.from)].sort((a, b) => a - b),
    sync() {
      const t = player.time();
      const i = here();
      const r = track.index(t);
      const framing = player.framing();
      $('tl-head').style.left = pct(t);
      $('tl-add').textContent = i < 0 ? '＋ Frame' : 'Update frame';
      $('tl-add').classList.toggle('go', framing);
      $('tl-del').disabled = i < 0;
      $('tl-undo').disabled = !past.length;
      $('tl-next').classList.toggle('off', r < 0);
      for (const b of el.querySelectorAll('[data-n]')) b.classList.toggle('on', r >= 0 && track.keys[r].next === b.dataset.n);
      if (document.activeElement !== $('tl-fov')) $('tl-fov').value = player.view().fov;
      const hint = framing ? 'framing: choose a moment, then K saves · Esc = back to the film' : 'drag the picture to set a frame';
      if ($('tl-hint').textContent !== hint) $('tl-hint').textContent = hint;
      for (const k of $('tl-keys').children) k.classList.toggle('on', +k.dataset.i === i);
    },
  };
}
