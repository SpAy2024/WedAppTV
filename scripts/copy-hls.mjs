// Copia hls.js a public/vendor para cargarlo solo cuando haga falta.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';

const from = 'node_modules/hls.js';
if (!existsSync(`${from}/dist/hls.min.js`)) {
  console.error('Falta hls.js. Ejecuta "npm install" antes de compilar.');
  process.exit(1);
}
mkdirSync('public/vendor', { recursive: true });
copyFileSync(`${from}/dist/hls.min.js`, 'public/vendor/hls.min.js');
copyFileSync(`${from}/LICENSE`, 'public/vendor/hls.LICENSE.txt');
