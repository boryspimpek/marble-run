import { defineConfig } from 'vite';
import { writeFile } from 'node:fs/promises';
import { FILMS } from './src/race/film.js';
import { cleanKeys } from './src/race/camtrack.js';

/** the timeline (src/editor.js) saves the camera here: public/<film>.camera.json */
const cameraStore = {
  name: 'camera-store',
  configureServer(server) {
    server.middlewares.use('/__camera/', (req, res) => {
      const film = req.url.slice(1);
      const no = (code) => ((res.statusCode = code), res.end());
      // JSON only: another site open in the browser cannot send that here without permission
      if (req.method !== 'POST' || !FILMS.includes(film) || req.headers['content-type'] !== 'application/json') return no(400);
      let body = '';
      req.setEncoding('utf8');
      req.on('data', (d) => (body += d).length > 1e6 && req.destroy());
      req.on('end', async () => {
        try {
          const keys = cleanKeys(JSON.parse(body));
          await writeFile(new URL(`./public/${film}.camera.json`, import.meta.url), `${JSON.stringify(keys, null, 1)}\n`);
          no(204);
        } catch {
          no(500);
        }
      });
    });
  },
};

export default defineConfig({ server: { port: 5173 }, plugins: [cameraStore] });
