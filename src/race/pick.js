// Which course: the page reads ?course=winter, the tools --course winter (also COURSE=winter in the environment).
// Every course has its own recording (src/race/data/<file>.json) and sound (public/<file>.mp3).
const arg = () => {
  const a = globalThis.process?.argv ?? [];
  const i = a.indexOf('--course');
  return i >= 0 ? a[i + 1] : globalThis.process?.env?.COURSE;
};
export const COURSE = (globalThis.location ? new URLSearchParams(globalThis.location.search).get('course') : arg()) || 'toys';
if (!['toys', 'winter'].includes(COURSE)) throw new Error(`unknown course ${COURSE} (toys, winter)`);
/** name of the recording and of the sound file */
export const FILE = { toys: 'race', winter: 'winter' }[COURSE];
