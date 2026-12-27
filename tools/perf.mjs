// Mede o custo do laço real do jogo no cenário mais pesado (Abismo + 6 barcos), com e sem o shader de água.
// Sem GPU o FPS do Chromium headless (1–5) engana; por isso o que reprova é objetivo:
//   - gradientes criados por quadro (gancho no protótipo do canvas)  -> limite GRAD_MAX
//   - KB alocados no heap de JS por quadro (amostragem do V8 via CDP, contando também o que o GC já recolheu) -> limite KB_MAX
// Os ms de script por quadro (CPU 1x e 4x mais lenta) e o heap são só relatório: oscilam de máquina para máquina.
// "guarda": se a guarda de desempenho (Lote N) ligou o modo leve durante a medição do laço real; com CPU 4x sem GPU o headless
// fica perto de 10 fps, e 5 quadros seguidos acima de 100 ms ligam o leve, como num aparelho que não aguenta o shader.
// Uso: npm run build && npm run perf
import { serve, open } from './lib.mjs';

const GRAD_MAX = 30;
// Medido aqui (Math.random com semente, 900 quadros, a menor de 2 amostras): antes do Lote 4 ~35 KB parado e ~56 KB
// pescando (e ~130 gradientes); depois ~18 e ~29 (0–2 gradientes). O que sobra é quase todo número de ponto flutuante passado à API do canvas.
const KB_MAX = 40;
const SAVE = lowfx => ({ coins: 1e6, scene: 3, unlocked: [true, true, true, true], up: { rod: 10, sink: 6, reel: 6, hook: 5, line: 6, boat: 6, motor: 3 }, casts: 50, tut: true, tut2: true, starterSeen: true, mute: true, cfg: { music: true, sfx: true, vib: true, lowfx } });
// Um passo do jogo: parado (barco na superfície) ou pescando (lança, mexe o anzol, fecha o resultado e lança de novo).
const STEP = `(m)=>{const P=__pesca;if(m==='pescando'){if(P.resOn){P.closeResult();P.closeResult();}else if(P.G.phase==='idle'&&!P.adOn&&!P.panel)P.startCast();if(P.G.phase!=='idle')P.G.hx=180+Math.sin(P.G.rt*3.3)*120;}}`;

const srv = await serve(process.argv[2] || 'dist'); // pasta opcional: compara com outro build
let fail = 0;
const linha = (r, ruim) => { console.log((ruim.length ? 'FALHA ' : 'ok    ') + JSON.stringify(r) + (ruim.length ? ' -> ' + ruim.join('; ') : '')); if (ruim.length) fail++; };

// 1) Reprova: gradientes e KB por quadro em quadros sintéticos (update 1/60 s + draw), com o código já otimizado pelo V8.
//    Determinístico e igual em qualquer máquina, porque não depende do fps do headless.
for (const lowfx of [false, true]) for (const mode of ['parado', 'pescando']) {
  const { browser, page, errors } = await open(srv.url, { storage: SAVE(lowfx) });
  // mesma sorte em toda medição: Math.random com semente antes do jogo carregar e laço do rAF parado
  await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; window.__simMode = true; });
  await page.reload(); await page.waitForFunction(() => !!window.__pesca);
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.closePanel();
    const C = CanvasRenderingContext2D.prototype; window.__grad = 0;
    for (const k of ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern']) { const o = C[k]; if (o) C[k] = function (...a) { window.__grad++; return o.apply(this, a); }; } });
  const loop = n => page.evaluate(([n, m, step]) => { const f = eval(step), P = __pesca; for (let i = 0; i < n; i++) { f(m); P.update(1 / 60); P.draw(); } }, [n, mode, STEP]);
  await loop(500); // aquece: o V8 otimiza o laço e os sprites/gradientes guardados são criados
  const N = 900, g0 = await page.evaluate(() => __grad), kb = [];
  await cdp.send('HeapProfiler.enable');
  for (let k = 0; k < 2; k++) { // 2 amostras de 900 quadros (15 s de jogo: ciclos inteiros de lançamento); vale a menor (um GC no meio não reprova)
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await loop(N);
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    let bytes = 0; const walk = nd => { bytes += nd.selfSize; nd.children.forEach(walk); }; walk(profile.head); kb.push(bytes / 1024 / N); }
  kb.sort((a, b) => a - b);
  const r = { medida: 'quadros sintéticos', agua: lowfx ? 'leve (2D)' : 'shader', modo: mode, gradientesQuadro: +((await page.evaluate(() => __grad) - g0) / (2 * N)).toFixed(1), kbQuadro: +kb[0].toFixed(1), kbFaixa: kb.map(v => +v.toFixed(1)).join('–'), erros: errors.length };
  const ruim = [];
  if (r.gradientesQuadro > GRAD_MAX) ruim.push(`gradientes/quadro ${r.gradientesQuadro} > ${GRAD_MAX}`);
  if (r.kbQuadro > KB_MAX) ruim.push(`KB/quadro ${r.kbQuadro} > ${KB_MAX}`);
  if (errors.length) ruim.push('erros de console: ' + errors.join(' | '));
  linha(r, ruim);
  await browser.close();
}

// 2) Só relatório: ms de script por quadro no laço real (rAF), CPU 1x e 4x mais lenta, e o heap no fim.
for (const [lowfx, rate] of [[false, 1], [false, 4], [true, 4]]) {
  const { browser, page, errors } = await open(srv.url, { storage: SAVE(lowfx) });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.evaluate(step => { document.getElementById('splash').style.display = 'none'; __pesca.closePanel(); window.__fr = 0; const f = eval(step);
    const tick = () => { __fr++; f('pescando'); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, STEP);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.waitForTimeout(2000);
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const a = await met(), fa = await page.evaluate(() => __fr);
  await page.waitForTimeout(6000);
  const b = await met(), n = await page.evaluate(() => __fr) - fa;
  const r = { medida: 'laço real (relatório)', agua: lowfx ? 'leve (2D)' : 'shader', cpu: rate + 'x', modo: 'pescando', quadros: n, fps: +(n / (b.Timestamp - a.Timestamp)).toFixed(1), scriptMsQuadro: +((b.ScriptDuration - a.ScriptDuration) * 1000 / Math.max(1, n)).toFixed(2), heapMB: +(b.JSHeapUsedSize / 1048576).toFixed(1), guarda: await page.evaluate(() => __pesca.lowfxAuto ? 'ligou o leve' : 'não disparou'), erros: errors.length };
  linha(r, errors.length ? ['erros de console: ' + errors.join(' | ')] : []);
  await browser.close();
}
srv.close();
console.log(fail ? `\n${fail} cenário(s) reprovado(s) (limites: ${GRAD_MAX} gradientes e ${KB_MAX} KB por quadro).` : `\nDesempenho dentro dos limites (${GRAD_MAX} gradientes e ${KB_MAX} KB por quadro).`);
process.exit(fail ? 1 : 0);
