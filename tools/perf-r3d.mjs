// Comparação local de dois builds 3D. O readPixels força a conclusão do desenho.
// Estes tempos incluem a espera pela GPU de teste. Medir FPS no painel do aparelho.
import { serve, open } from './lib.mjs';
import { strict as assert } from 'node:assert';

const dirs = process.argv.slice(2);
if (dirs.length !== 2) throw new Error('Use node tools/perf-r3d.mjs <dist anterior> <dist atual>');
const samples = [[], []];
const median = values => [...values].sort((a, b) => a - b)[values.length >> 1];
const storage = { coins: 23920, casts: 18, tut: true, tut2: true, rule2: true, up: { rod: 10 }, mute: true, starterSeen: true };
const init = () => {
  window.__simMode = true;
  let seed = 710;
  Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  window.__event = '';
};
for (const index of [0, 1, 1, 0]) {
  const server = await serve(dirs[index]);
  const { page, browser, errors } = await open(server.url, { dsf: 2, storage, init: [init] });
  try {
    await page.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); });
    await page.waitForFunction(() => __pesca.r3dOn);
    const frames = await page.evaluate(() => {
      const p = __pesca, g = p.G, r = p.r3d;
      const gl = document.getElementById('gl3').getContext('webgl2');
      const pixel = new Uint8Array(4), rows = [];
      for (const [scene, depth] of [[0, 0], [0, 35], [1, 70], [2, 102], [3, 151]]) {
        p.S.scene = scene;
        p.genEnts();
        Object.assign(g, { phase: 'idle', camY: -210, hx: 180, hy: 0, t: 3.6, rt: 3.6, punch: 0, shake: 0, castT: 4 });
        if (depth) {
          p.startCast();
          Object.assign(g, { phase: 'up', camY: depth * 20 - 380, hx: 150, hy: depth * 20 });
        }
        for (let k = 0; k < 8; k++) {
          g.t += .017;
          g.rt += .017;
          const t = performance.now();
          p.draw();
          gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          if (k > 2) rows.push([r.info.calls, r.info.tris, r.info.ms, performance.now() - t]);
        }
      }
      return rows;
    });
    assert.deepEqual(errors, []);
    samples[index].push(...frames);
  } finally {
    await browser.close();
    server.close();
  }
}
console.log('Medianas em 50 quadros por versão');
for (const [i, rows] of samples.entries()) {
  const [chamadas, triangulos, envioMs, totalMs] = [0, 1, 2, 3].map(j => +median(rows.map(row => row[j])).toFixed(2));
  console.log(dirs[i], { chamadas, triangulos, envioMs, totalMs });
}
