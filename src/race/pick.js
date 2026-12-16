// Which course: the page reads ?course=winter, the tools --course winter (also COURSE=winter in the environment).
// Every course has its own recording (src/race/data/<file>.json) and sound (public/<file>.mp3).
const arg = () => {
  const a = globalThis.process?.argv ?? [];
  const i = a.indexOf('--course');
  return i >= 0 ? a[i + 1] : globalThis.process?.env?.COURSE;
};
// A built page (npm run build) also takes #winter / #toys, and VITE_COURSE=winter at build time picks its default.
const page = () => {
  const h = globalThis.location.hash.slice(1);
  return new URLSearchParams(globalThis.location.search).get('course') || (['toys', 'winter'].includes(h) ? h : null) || import.meta.env?.VITE_COURSE;
};
export const COURSE = (globalThis.location ? page() : arg()) || 'toys';
if (!['toys', 'winter'].includes(COURSE)) throw new Error(`unknown course ${COURSE} (toys, winter)`);
/** name of the recording and of the sound file */
export const FILE = { toys: 'race', winter: 'winter' }[COURSE];
