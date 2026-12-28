// Robô do tempo de aviso (Tribunal 2026-12-23, Lote 4a-2): quanto tempo o jogador VÊ um perigo antes de ele chegar ao anzol.
// Joga o dist/ de verdade no Chromium, passo fixo update(1/60) como o tools/perf.mjs, sem desenhar (o laço do rAF fica parado).
//
// t_aviso, por encontro:
//   - começa no 1º quadro em que o círculo do perigo (r0 = r·z + 9, o mesmo da colisão em game.js) está inteiro na tela,
//     fora dos botões visíveis do #hud (getBoundingClientRect) e do painel de profundidade, e com escuridão < 50% por cima dele,
//     e continua assim sem interrupção até o anel (se ele some atrás do painel ou sai da tela, a conta recomeça; um perigo que
//     já estava à vista no fim da descida e continua à vista na subida conta desde lá);
//     a vinheta do fundo é desenhada ANTES dos perigos desde o Lote 4a-1 (2ª passada do draw), então a escuridão sobre eles é 0;
//   - termina no 1º quadro em que o perigo entra no anel de aviso r0 + 15 do anzol (o mesmo teste do "POR POUCO" em update());
//   - se o perigo só aparece depois de entrar no anel, t_aviso = 0.
// Só contam perigos que acertam o anzol parado: o robô nunca mexe o anzol (fica em TIPX) e o encontro só entra se o perigo chega
// a r0 do anzol na mesma fase. Contam o perigo de choque (água-viva, enguia) e, na subida com peixe no anzol, o ladrão
// (piranha, foca, tubarão), como no teste do anel em update().
// Encontros que já estão dentro do anel no 1º quadro da fase vão para uma contagem à parte ("já dentro").
// Para nada mudar o caminho do anzol, cada lançamento tem escudos de sobra (choque sem atordoar) e o chefão é tirado do mar.
//
// Fases medidas no mesmo lançamento: a descida inteira e a subida seguinte.
// Com a mesma semente e o mesmo relógio, os dois builds recebem os mesmos encontros.
// Uso: npm run build && npm run aviso [-- pasta] [--n=200] [--json=saida.json] [--base=baseline.json]
//   --base compara o p5 com um JSON salvo antes e reprova se alguma configuração piorar.
import { serve, open } from './lib.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const DIR = process.argv.slice(2).find(s => !s.startsWith('--')) || 'dist';
const N = +arg('n', 200), JSON_OUT = arg('json', ''), BASE = arg('base', '');
const TELAS = [[390, 780], [360, 640]];
const MARES = [['Rio', 0], ['Abismo', 3]];
// Carretilha 0/6/12 e a chumbada "do mesmo momento do jogo": mesmo preço do próximo nível (carretilha 35·1,7^n, chumbada 30·1,65^n):
// carretilha 6 (845) ≈ chumbada 6,7 -> 7. Carretilha 12 é a última e no Abismo tudo isso é barato (chumbada 15 custa ~55 mil
// de um mar de 30 milhões), então vai a chumbada 15, a mais rápida (340 u/s na descida): o pior caso de quem chegou lá.
const NIVEIS = [[0, 0], [6, 7], [12, 15]];
const ACEITE = { 390: .8, 360: .7 }; // p5 mínimo em segundos por largura de tela
const T0 = Date.UTC(2026, 11, 23, 15, 0, 0); // quarta-feira (sem bônus de fim de semana)
const SAVE = { coins: 1e6, scene: 0, unlocked: [true, true, true, true], up: { rod: 10, sink: 0, reel: 0, hook: 5, line: 6, boat: 0, motor: 0 },
  casts: 50, tut: true, tut2: true, tutDc: 3, starterSeen: true, noads: true, mute: true, cfg: { music: false, sfx: false, vib: false, lowfx: true } };

function init(t0) {
  let s = 1; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  window.__semente = v => { s = v & 0x7fffffff; };
  const D = Date; class FD extends D { constructor(...a) { super(...(a.length ? a : [t0])); } static now() { return t0; } }
  window.Date = FD; window.__simMode = true; window.__event = '';
}

// roda N lançamentos de uma configuração dentro da página; devolve os t_aviso (s) de cada fase e a contagem à parte
function rodar({ scene, reel, sink, n, seed0 }) {
  const P = __pesca, G = P.G, S = P.S, W = P.W, H = P.H, SKY = 210, dt = 1 / 60;
  S.scene = scene; S.up.reel = reel; S.up.sink = sink;
  const app = document.getElementById('app').getBoundingClientRect(), K = app.width / W;
  const hudRects = () => [...document.querySelectorAll('#hud button')].filter(b => { const cs = getComputedStyle(b); return cs.visibility !== 'hidden' && cs.display !== 'none' && b.getClientRects().length; })
    .map(b => { const r = b.getBoundingClientRect(); return [(r.left - app.left) / K, (r.top - app.top) / K, (r.right - app.left) / K, (r.bottom - app.top) / K]; });
  // painel de profundidade do canvas: o build pode dizer onde ele está (P.painel); senão, a geometria do HEAD 08ae517
  // (rr(W/2-122, 54, 244, 64) + traço de 2, deslocado por TOPU)
  const painel = () => P.painel ? P.painel() : [W / 2 - 123, 53 + P.TOPU, W / 2 + 123, 119 + P.TOPU];
  const escuridao = () => 0; // perigos desenhados depois da vinheta (Lote 4a-1)
  const out = { sub: [], desc: [], subDentro: 0, descDentro: 0, subOcl: 0, descOcl: 0 };
  // Tremor em unidades de tela por quadro², pela segunda diferença da câmera.
  const tremor = [];
  const st = new Map(), vis = new Map(); // st: anel e acerto, por fase; vis: quadro em que o perigo ficou à vista (-1 = não está)
  let rects = [];
  const visivel = (x, y, r) => {
    if (x - r < 0 || x + r > W || y - r < 0 || y + r > H) return false;
    for (const q of rects) { const cx = Math.max(q[0], Math.min(x, q[2])), cy = Math.max(q[1], Math.min(y, q[3])); if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return false; }
    return escuridao(x, y) < .5;
  };
  const fechar = (seg, f0) => {
    if (!seg) return;
    for (const s of st.values()) {
      if (s.r < 0 || !s.perigo || !s.hit) continue;
      if (s.r === f0) { out[seg + 'Dentro']++; continue; }
      const t = s.v < 0 ? 0 : (s.r - s.v) / 60;
      if (s.v < 0) out[seg + 'Ocl']++;
      out[seg].push(+t.toFixed(4));
    }
    st.clear();
  };
  for (let i = 0; i < n; i++) {
    if (P.resOn) P.closeResult(true);
    if (P.panel) P.closePanel();
    for (let k = 0; k < 60; k++) P.update(dt); // 1 s parado: câmera volta ao céu como depois do resultado
    __semente(seed0 + i * 7919);
    P.genEnts(); G.ents = G.ents.filter(e => !e.legend);
    G.camY = -SKY; G.camK = 0;
    P.startCast(); if (G.phase !== 'down') throw new Error('não lançou');
    G.shields = 999; G.hx = 180; vis.clear();
    rects = hudRects().concat([painel()]);
    let y = G.camY, vel = 0;
    let seg = null, f0 = 0;
    for (let f = 0; f < 60 * 200; f++) {
      P.update(dt);
      if (G.phase !== 'down' && G.phase !== 'up') break;
      const dy = G.camY - y;
      tremor.push(Math.abs(dy - vel)); vel = dy; y = G.camY;
      const cur = G.phase === 'up' ? 'sub' : 'desc';
      if (cur !== seg) { fechar(seg, f0); seg = cur; f0 = f; rects = hudRects().concat([painel()]); }
      const cam = G.camY, robb = P.robbable();
      for (const e of G.ents) {
        if (e.dead || e.kind === 'fish') continue;
        const ey = e.kind === 'cut' ? e.y + Math.sin(G.t * 2 + e.ph) * 8 : e.y;
        const r0 = e.r * (e.z || 1) + 9, v0 = vis.get(e);
        if (visivel(e.x, ey - cam, r0)) { if (v0 === undefined || v0 < 0) vis.set(e, f); } else if (v0 !== -1) vis.set(e, -1);
        if (!seg) continue;
        let s = st.get(e); if (!s) { s = { v: -1, r: -1, perigo: false, hit: false }; st.set(e, s); }
        if (s.hit) continue;
        const dx = e.x - G.hx, dy = ey - G.hy, d2 = dx * dx + dy * dy;
        if (s.r < 0 && d2 < (r0 + 15) * (r0 + 15)) { s.r = f; s.v = vis.get(e); s.perigo = e.kind === 'cut' || (robb && !e.fed); }
        if (s.r >= 0 && d2 < r0 * r0) s.hit = true;
      }
    }
    fechar(seg, f0);
    if (G.phase === 'down' || G.phase === 'up') throw new Error('lançamento não terminou');
  }
  tremor.sort((a, b) => a - b);
  out.p99 = tremor[Math.ceil(.99 * tremor.length) - 1];
  return out;
}

const q = (a, p) => a.length ? a[Math.max(0, Math.ceil(p * a.length) - 1)] : NaN;
const est = a => { const s = [...a].sort((x, y) => x - y); return { n: s.length, p5: q(s, .05), med: s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN, min: s[0] }; };
const f2 = v => Number.isFinite(v) ? v.toFixed(2) : '  - ';

const srv = await serve(DIR);
const base = BASE ? JSON.parse(readFileSync(BASE, 'utf8')) : null;
const res = [];
console.log(`Tempo de aviso (s) · ${N} lançamentos por configuração (cada um mede a descida e a subida seguinte) · pasta ${DIR}`);
let fail = 0;
for (const [w, h] of TELAS) {
  const { browser, page, errors } = await open(srv.url, { width: w, height: h, dsf: 1, storage: SAVE, init: [init, T0] });
  const geo = await page.evaluate(() => { document.getElementById('splash').style.display = 'none'; const P = __pesca; P.closePanel();
    const a = document.getElementById('app').getBoundingClientRect(), K = a.width / P.W, r = document.getElementById('coinbtn').getBoundingClientRect();
    return `H=${P.H.toFixed(0)} u (1 u = ${K.toFixed(3)} px), TOPU=${P.TOPU.toFixed(1)}, #coinbtn y até ${((r.bottom - a.top) / K).toFixed(0)} u`; });
  console.log(`-- ${w}x${h}: ${geo}`);
  console.log('tela     mar     carr chumb fase      n    p5   mediana  mín  já dentro' + (base ? '   p5 base' : '') + '  aceite');
  for (const [mar, scene] of MARES) for (const [reel, sink] of NIVEIS) {
    const o = await page.evaluate(rodar, { scene, reel, sink, n: N, seed0: 1000 * (scene + 1) + reel * 17 + sink });
    for (const [fase, k] of [['subida', 'sub'], ['descida', 'desc']]) {
      const e = est(o[k]), id = `${w}x${h} ${mar} c${reel} ${fase}`;
      const b = base && base.find(r => r.id === id);
      const ruim = [];
      if (b && o.p99 > b.tremor + 1e-9) ruim.push('tremor acima da base');
      if (base && !b) ruim.push('sem medida de base');
      if (k === 'sub' && reel > 0 && e.p5 < ACEITE[w]) console.log('  subida rápida abaixo da meta, registrada para v1.1');
      if ((k === 'desc' || !reel) && !(e.p5 >= ACEITE[w])) ruim.push(`p5 < ${ACEITE[w]}`);
      if (b && e.p5 < b.p5 - 1e-9) ruim.push(`pior que a base (${f2(b.p5)})`);
      if (ruim.length) fail++;
      res.push({ id, tela: `${w}x${h}`, mar, reel, sink, fase, tremor: o.p99, ...e, dentro: o[k + 'Dentro'], ocultos: o[k + 'Ocl'] });
      console.log(`${(w + 'x' + h).padEnd(8)} ${mar.padEnd(7)} ${String(reel).padStart(4)} ${String(sink).padStart(5)} ${fase.padEnd(8)} ${String(e.n).padStart(4)}  ${f2(e.p5)}   ${f2(e.med)}   ${f2(e.min)}  ${String(o[k + 'Dentro']).padStart(5)}`
        + (base ? `      ${b ? f2(b.p5) : '  - '}` : '') + '    ' + (ruim.length ? 'NÃO: ' + ruim.join('; ') : 'ok'));
    }
  }
  if (errors.length) { console.log('erros de console: ' + errors.join(' | ')); fail++; }
  await browser.close();
}
srv.close();
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(res, null, 1));
console.log(fail ? `\n${fail} configuração(ões) fora do aceite (p5 ≥ 0,8 s em 390x780 e ≥ 0,7 s em 360x640${base ? ', nenhuma pior que a base' : ''}).` : '\nTodas as configurações dentro do aceite.');
process.exit(fail ? 1 : 0);
