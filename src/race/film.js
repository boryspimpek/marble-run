// Which film? Every film has its own course, shots, scene, recording (data/<id>.json) and sound (public/<id>.mp3); the
// physics, the camera engine and the look are shared. Page: ?film=race, tools: --film race. The first one is the default.
export const FILMS = ['pirates', 'dino', 'kitchen', 'fair', 'cars', 'sand', 'xmas', 'candy', 'night', 'race'];

const wanted = () => {
  if (typeof location !== 'undefined') return new URLSearchParams(location.search).get('film');
  const a = globalThis.process?.argv ?? [];
  const i = a.indexOf('--film');
  return i >= 0 ? a[i + 1] : null;
};
const id = wanted() ?? FILMS[0];
if (!FILMS.includes(id)) throw new Error(`film ${id}? there are: ${FILMS.join(', ')}`);
export const FILM = id;
