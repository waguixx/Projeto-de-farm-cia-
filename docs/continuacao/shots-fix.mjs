// Prints determinísticos: Math.random com semente, Date.now fixo, laço rAF parado; o jogo anda por update(1/60) e um draw().
// uso: node shots-fix.mjs <dist> <saida> [lowfx]
import { mkdir } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { serve, open } from '/home/user/Projeto-de-farm-cia-/tools/lib.mjs';
const [DIST, OUT, LOW] = process.argv.slice(2);
await mkdir(OUT, { recursive: true });
const srv = await serve(DIST);
const save = { coins: 5.2e7, scene: 0, unlocked: [true, true, true, true], up: { rod: 14, sink: 8, reel: 7, hook: 6, line: 7, boat: 4, motor: 5 }, casts: 240, tut: true, tut2: true, starterSeen: true,
  album: { lambari: { n: 80, g: 2 } }, best: { cast: 182000, depth: 212, fish: 1730, combo: 9, legend: 1 }, earned: 9.1e7, pearls: 2, rank: 4, last: 1766400000000, streak: { day: '', n: 0 }, mute: true, cfg: { music: false, sfx: false, vib: true, lowfx: !!LOW } };
const { browser, page, errors } = await open(srv.url, { storage: save, dsf: 1 });
await page.addInitScript(() => { let s = 777; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; window.__simMode = true; const T = 1766400000000; Date.now = () => T; });
await page.reload(); await page.waitForFunction(() => !!window.__pesca); await page.evaluate(() => document.fonts.ready);
await page.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.closePanel(); const st = document.createElement('style'); st.textContent = '*{transition:none!important;animation:none!important}#banner{display:none!important}'; document.head.appendChild(st); });
const ev = (f, a) => page.evaluate(f, a);
const step = n => ev(n => { const P = __pesca; for (let i = 0; i < n; i++) { if (P.G.phase !== 'idle') P.G.hx = 180 + Math.sin(P.G.rt * 1.3) * 90; P.update(1 / 60); } P.draw(); }, n);
const shot = async n => { await page.screenshot({ path: `${OUT}/${n}.png` }); const ents = await ev(() => { const P = __pesca, G = P.G; const dimS = G.phase === 'down' && G.caught.length >= 2; return G.ents.filter(e => !e.dead).map(e => ({ dimS, kind: e.kind, id: e.def ? e.def.id : null, junk: !!e.junk, legend: !!e.legend, x: e.x, y: e.y - G.camY, z: e.z || 1 })); }); writeFileSync(`${OUT}/${n}.json`, JSON.stringify(ents)); console.log('print', n); };
const seas = ['rio', 'mar', 'gelo', 'abismo'];
for (let i = 0; i < 4; i++) {
  await ev(i => { const p = __pesca; p.S.scene = i; p.G.mode = null; p.genEnts(); p.updateHud(); }, i);
  await step(60); await shot(`${i}a-${seas[i]}-superficie`);
  await ev(() => __pesca.startCast()); await step(80); await shot(`${i}b-${seas[i]}-descida`);
  if (process.env.EXTRA) { await step(50); await shot(`${i}x1-${seas[i]}`); await step(50); await shot(`${i}x2-${seas[i]}`); await step(60); } else await step(160);
  await shot(`${i}c-${seas[i]}-fundo`);
  await ev(() => __pesca.goUp()); await step(70); await shot(`${i}d-${seas[i]}-subida`);
  await ev(() => { const P = __pesca; for (let k = 0; k < 4000 && P.G.phase !== 'idle'; k++) P.update(1 / 60); P.closeResult(); P.closeResult(); P.closePanel(); const d = document.getElementById('dbl'); if (d) d.style.display = 'none'; });
}
console.log(errors.length ? 'ERROS:\n' + errors.join('\n') : 'console: sem erros');
await browser.close(); srv.close();
