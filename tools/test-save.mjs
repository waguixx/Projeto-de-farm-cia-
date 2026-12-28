// Testa a robustez do save: formato antigo, JSON corrompido, valores inválidos, relógio alterado e telas extremas.
import { serve, open } from './lib.mjs';
const srv = await serve('dist');
let fail = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'ok   ' : 'FALHA') + ' ' + name + (extra ? ' -> ' + extra : '')); if (!ok) fail++; };
async function run(name, storage, fn, opts = {}) {
  const { browser, page, errors } = await open(srv.url, { storage, ...opts });
  try { await fn(page); } catch (e) { check(name + ' (exceção)', false, e.message); }
  check(name + ': sem erros de console', errors.length === 0, errors.join(' | '));
  await browser.close();
}
const S = p => p.evaluate(() => JSON.parse(JSON.stringify(__pesca.S)));
// save exatamente no formato do jogo original (v1), sem nenhum campo novo
const v1 = { coins: 12345.6, scene: 1, unlocked: [true, true, false, false], up: { rod: 6, sink: 3, reel: 2, hook: 2, line: 3, boat: 1, motor: 0 }, album: { lambari: { n: 30, g: 1 }, sardinha: { n: 4, g: 0 } }, casts: 57,
  missions: null, last: Date.now() - 30 * 60000, mute: true, best: { cast: 900, depth: 88, fish: 160, combo: 5, legend: 0 }, x2: false, chestAt: 0, streak: { day: '2020-1-1', n: 3 }, skin: 1, skins: [true, true, false, false, false, false],
  tut: true, tut2: true, starter: false, starterSeen: true, piggy: 300, rank: 2, pearls: 1, earned: 50000, lastDbl: 50, noads: false, pass: null, daily: null };
await run('save v1', v1, async p => {
  const s = await S(p);
  check('v1: moedas mantidas (+ ganho offline e conquistas)', s.coins >= 12345 && s.coins < 12345 + 60000, String(s.coins));
  check('v1: mar, melhorias, álbum, pérolas e visual mantidos', s.scene === 1 && s.up.rod === 6 && s.album.lambari.n === 30 && s.pearls === 1 && s.skin === 1 && s.best.fish === 160);
  check('v1: campos novos criados', s.v === 2 && typeof s.stats === 'object' && s.cfg.music === true && s.items.isca === 0);
  check('v1: sem o selo da loja (campo coinDot novo, padrão falso)', s.coinDot === false);
  check('v1: conquistas antigas reconhecidas na primeira abertura', Object.keys(s.ach).length >= 5, Object.keys(s.ach).join(','));
});
await run('json corrompido sem cópia', '{"coins":12,"up":{"rod":', async p => {
  const s = await S(p); check('corrompido: começa jogo novo sem travar', s.coins === 0 && s.casts === 0);
});
await run('valores inválidos', { coins: 'abc', scene: 9, unlocked: 'sim', up: { rod: -5, hook: 9999, sink: null }, album: [1, 2], best: null, skins: null, skin: 4, pearls: -3, missions: { day: 1 }, pass: 7, daily: 'x', streak: 5, earned: null, chestAt: 'amanhã' }, async p => {
  const s = await S(p);
  check('inválidos: tudo saneado', s.coins === 0 && s.scene === 0 && s.up.rod === 0 && s.up.hook === 10 && s.skin === 0 && s.pearls === 0 && s.unlocked[0] === true && s.unlocked[1] === false, JSON.stringify({ c: s.coins, sc: s.scene, up: s.up, sk: s.skin }));
  await p.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); for (const k of ['shop', 'album', 'missions', 'scenes', 'coins', 'gift', 'desafio']) __pesca.openPanel(k); __pesca.closePanel(); __pesca.startCast(); });
  await p.waitForTimeout(1500);
  check('inválidos: dá para pescar', await p.evaluate(() => __pesca.G.phase !== 'idle'));
});
await run('cópia de segurança', v1, async p => {
  await p.evaluate(() => { __pesca.S.coins = 777777; localStorage.setItem('pesca-arcade-v1-bak', JSON.stringify(__pesca.S)); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('__c')) { sessionStorage.setItem('__c', '1'); localStorage.setItem('pesca-arcade-v1', '{{{lixo'); } });
  await p.reload(); await p.waitForFunction(() => !!window.__pesca);
  const s = await S(p); check('principal corrompido: recupera a cópia', Math.floor(s.coins) >= 777777 && s.up.rod === 6, String(s.coins));
});
const semConquistas = Object.fromEntries('f100 f1k f10k d50 d150 d300 c5 c10 g1 g50 b1 b4 j1 jall full20 clean25 mar gelo abismo alb1 alball p1 st7 boats share'.split(' ').map(k => [k, 1])); // já premiadas, para medir só o relógio
await run('relógio para trás', { ...v1, ach: semConquistas, last: Date.now() + 5 * 864e5, maxT: Date.now() + 5 * 864e5, chestAt: 0 }, async p => {
  const s = await S(p);
  check('relógio alterado: sem ganho offline', Math.abs(s.coins - 12345.6) < 5, String(s.coins));
  check('relógio alterado: baú e bônus diário pausados', await p.evaluate(() => { __pesca.openPanel('gift'); const h = document.getElementById('mbody').innerHTML; return /Relógio do aparelho alterado/.test(h) && /Volte amanhã/.test(h); }));
});
await run('relógio muito para frente', { ...v1, ach: semConquistas, last: Date.now() - 400 * 864e5 }, async p => {
  const s = await S(p); const r = await p.evaluate(() => __pesca.rate());
  check('ausência longa: ganho offline limitado a 4 h', s.coins - 12345.6 <= r * 4 * 3600 * 0.35 + 5, (s.coins - 12345.6).toFixed(0) + ' de no máx. ' + (r * 4 * 3600 * 0.35).toFixed(0));
});
for (const [w, h] of [[320, 480], [360, 640], [412, 915], [768, 1024], [915, 412], [1280, 720]]) {
  await run(`tela ${w}x${h}`, v1, async p => {
    const g = await p.evaluate(() => { const r = document.getElementById('app').getBoundingClientRect(); return { w: r.width, h: r.height, H: __pesca.H }; });
    check(`tela ${w}x${h}: área de jogo em retrato e dentro da tela`, g.w <= w + 1 && g.H >= 480 && g.w <= 561, JSON.stringify(g));
    await p.screenshot({ path: `shots/tmp/tela-${w}x${h}.png` });
  }, { width: w, height: h, dsf: 1 });
}
await run('pausa ao sair do app', v1, async p => {
  await p.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); __pesca.startCast(); });
  await p.waitForTimeout(600);
  const y0 = await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); return __pesca.G.hy; });
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(700);
  const y1 = await p.evaluate(() => __pesca.G.hy);
  check('pausa: a pescaria fica parada até tocar em Continuar', Math.abs(y1 - y0) < 1 && await p.evaluate(() => document.getElementById('pause').style.display === 'flex'), `${y0} -> ${y1}`);
  await p.evaluate(() => document.getElementById('pause').click()); await p.waitForTimeout(500);
  check('pausa: continua depois do toque', await p.evaluate(y => __pesca.G.hy > y + 5, y1));
});
await run('jogador novo: JOGAR', '', async p => {
  await p.evaluate(() => document.getElementById('play').click()); await p.waitForTimeout(400);
  check('jogador novo: JOGAR não abre Presentes por cima, só o ponto vermelho', await p.evaluate(() => !document.getElementById('modal').classList.contains('on') && document.getElementById('gdot').style.display === 'block'));
  check('botão antigo de dobrar removido', await p.evaluate(() => !document.getElementById('dbl')));
});
await run('selo da loja (oferta inicial)', { ...v1, casts: 11, starter: false, starterSeen: false }, async p => {
  await p.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); __pesca.startCast(); });
  await p.waitForTimeout(500); await p.evaluate(() => { __pesca.finish(); __pesca.closeResult(); }); await p.waitForTimeout(2200);
  const st = await p.evaluate(() => ({ dot: __pesca.S.coinDot, vis: document.getElementById('cdot').style.display, modal: document.getElementById('modal').classList.contains('on'), gravado: JSON.parse(localStorage.getItem('pesca-arcade-v1')).coinDot }));
  check('12ª pescaria: marca o selo na moeda sem abrir a loja por cima', st.dot === true && st.vis === 'block' && !st.modal && st.gravado === true, JSON.stringify(st));
  await p.evaluate(() => __pesca.openPanel('coins'));
  check('abrir a loja apaga o selo', await p.evaluate(() => __pesca.S.coinDot === false && document.getElementById('cdot').style.display === 'none'));
});
// (os barcos auxiliares rendem moedas o tempo todo: 'não paga' = ganho menor que o baú, que vale no mínimo 150)
// Lote 2: bolsa diária de vídeos premiados (baú e item), 6 por dia, também com Sem Anúncios
const forcar = (p, act) => p.evaluate(a => { const b = document.querySelector(`#mbody [data-act="${a}"]`) || Object.assign(document.createElement('button'), { className: 'btn' }); b.dataset.act = a; b.disabled = false; if (!b.parentNode) document.getElementById('mbody').appendChild(b); b.click(); }, act);
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
await run('bolsa de vídeos: save antigo', v1, async p => {
  check('save antigo sem adbag: 6 vídeos disponíveis hoje', await p.evaluate(() => __pesca.adLeft() === 6 && __pesca.S.adbag.n === 0));
});
await run('bolsa de vídeos: Sem Anúncios', { ...v1, noads: true, chestAt: Date.now() + 3600e3, adbag: { d: hoje(), n: 4 } }, async p => {
  const pega = () => p.evaluate(() => ({ c: __pesca.S.coins, it: __pesca.S.items.isca + __pesca.S.items.ima + __pesca.S.items.escudo, n: __pesca.S.adbag.n }));
  await p.evaluate(() => __pesca.openPanel('gift'));
  check('botão do baú mostra quantos vídeos restam', await p.evaluate(() => /Abrir já \(2 hoje\)/.test(document.getElementById('mbody').innerHTML)));
  const a = await pega(); await forcar(p, 'chestad'); const b = await pega();
  check('5º vídeo do dia (baú) paga', b.c - a.c >= 150 && b.n === 5, JSON.stringify([a, b]));
  await p.evaluate(() => __pesca.openPanel('shop')); await forcar(p, 'itemad'); const c = await pega();
  check('6º vídeo do dia (item) paga', c.it === b.it + 1 && c.n === 6, JSON.stringify([b, c]));
  await p.evaluate(() => __pesca.openPanel('shop'));
  check('com a bolsa vazia o botão do item fica desabilitado', await p.evaluate(() => !document.querySelector('#mbody [data-act="itemad"]') && /volta amanhã/.test(document.getElementById('mbody').innerHTML)));
  await forcar(p, 'itemad'); await p.evaluate(() => __pesca.openPanel('gift'));
  check('com a bolsa vazia o botão do baú diz Volta amanhã', await p.evaluate(() => /disabled="">Volta amanhã/.test(document.getElementById('mbody').innerHTML)));
  await forcar(p, 'chestad'); const d = await pega();
  check('7º vídeo do dia (item e baú) não paga, nem com Sem Anúncios', d.c - c.c < 100 && d.it === c.it && d.n === 6, JSON.stringify([c, d]));
  check('bolsa gravada no save', await p.evaluate(() => JSON.parse(localStorage.getItem('pesca-arcade-v1')).adbag.n === 6));
});
await run('bolsa de vídeos: com vídeo de teste', { ...v1, chestAt: Date.now() + 3600e3, adbag: { d: hoje(), n: 6 } }, async p => {
  const c0 = await p.evaluate(() => __pesca.S.coins);
  await p.evaluate(() => __pesca.openPanel('gift')); await forcar(p, 'chestad'); await p.waitForFunction(() => document.getElementById('ad').style.display !== 'flex', null, { timeout: 15000 });
  check('7º vídeo do dia sem Sem Anúncios não paga', await p.evaluate(c => __pesca.S.coins - c < 100 && document.getElementById('ad').style.display !== 'flex', c0));
  await p.evaluate(() => { __pesca.S.adbag = { d: '2020-1-1', n: 6 }; __pesca.openPanel('gift'); });
  check('dia novo: bolsa volta a 6', await p.evaluate(() => __pesca.adLeft() === 6 && /Vídeo: abrir já \(6 hoje\)/.test(document.getElementById('mbody').innerHTML)));
  await forcar(p, 'chestad'); await p.waitForFunction(c => __pesca.S.coins - c >= 150 && __pesca.S.adbag.n === 1 && document.getElementById('ad').style.display !== 'flex', c0, { timeout: 15000 }).catch(() => {});
  check('vídeo de teste assistido paga o baú e conta na bolsa', await p.evaluate(c => __pesca.S.coins - c >= 150 && __pesca.S.adbag.n === 1, c0));
});
await run('bolsa de vídeos: relógio alterado', { ...v1, noads: true, ach: semConquistas, last: Date.now() + 5 * 864e5, maxT: Date.now() + 5 * 864e5, chestAt: 0 }, async p => {
  const a = await p.evaluate(() => ({ c: __pesca.S.coins, it: __pesca.S.items.isca + __pesca.S.items.ima + __pesca.S.items.escudo }));
  await p.evaluate(() => __pesca.openPanel('gift'));
  check('relógio alterado: botão do baú por vídeo desabilitado', await p.evaluate(() => !document.querySelector('#mbody [data-act="chestad"]')));
  await forcar(p, 'chestad'); await p.evaluate(() => __pesca.openPanel('shop')); await forcar(p, 'itemad');
  const b = await p.evaluate(() => ({ c: __pesca.S.coins, it: __pesca.S.items.isca + __pesca.S.items.ima + __pesca.S.items.escudo }));
  check('relógio alterado: baú e item por vídeo não pagam', b.c - a.c < 100 && b.it === a.it, JSON.stringify([a, b]));
});
// Lote 3: toques e estados entre telas
const centro = (p, sel) => p.evaluate(q => { const el = document.querySelector(q); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
await run('toque segurado no painel', { ...v1, coins: 1e9 }, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('shop'); });
  const n0 = await p.evaluate(() => __pesca.S.items.isca);
  for (let i = 0; i < 15; i++) { const c = await centro(p, '#mbody [data-act="buyitem"][data-k="isca"]'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(450); await p.mouse.up(); await p.waitForTimeout(120); }
  const n1 = await p.evaluate(() => __pesca.S.items.isca);
  check('toque segurado 450 ms x 15 compras: 15/15 entregues', n1 - n0 === 15, (n1 - n0) + '/15');
});
await run('tique de 1 s no painel', { ...v1, chestAt: Date.now() + 3600e3 }, async p => {
  const r = await p.evaluate(() => new Promise(ok => { __pesca.openPanel('gift'); const b = document.querySelector('#mbody [data-act="chestad"]'), t0 = document.getElementById('mbody').textContent;
    setTimeout(() => ok({ mesmo: b === document.querySelector('#mbody [data-act="chestad"]') && b.isConnected, mudou: document.getElementById('mbody').textContent !== t0 }), 2100); }));
  check('tique de 1 s: contagem do baú anda sem recriar o botão', r.mesmo && r.mudou, JSON.stringify(r));
});
await run('toque duplo em Ir e durante a troca de mar', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('scenes'); });
  const c = await centro(p, '#mbody [data-act="go"][data-i="0"]');
  await p.mouse.click(c.x, c.y); await p.waitForTimeout(90); await p.mouse.click(c.x, c.y);
  check('toque durante o fade', await p.evaluate(() => __pesca.fading));
  await p.waitForTimeout(150); await p.mouse.click(195, 520); await p.waitForTimeout(600);
  check('toque duplo em Ir: continua parado no mar certo', await p.evaluate(() => __pesca.G.phase === 'idle' && __pesca.S.scene === 0), await p.evaluate(() => __pesca.G.phase + ' mar ' + __pesca.S.scene));
  await p.mouse.click(195, 520); await p.waitForTimeout(200);
  check('depois da troca, um toque normal lança a linha', await p.evaluate(() => __pesca.G.phase !== 'idle'));
});
await run('toque duplo em Receber', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('coins'); document.querySelector('#mbody [data-act="pack"]').click(); });
  const c = await centro(p, '#mbody [data-act="confirm"]');
  await p.mouse.click(c.x, c.y); await p.waitForTimeout(80); await p.mouse.click(c.x, c.y); await p.waitForTimeout(300);
  check('toque duplo em Receber: não lança a linha sem querer', await p.evaluate(() => __pesca.G.phase === 'idle' && !document.getElementById('modal').classList.contains('on')));
});
await run('reviver com vídeo falho', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.AD.live = () => true; __pesca.AD.show = () => new Promise(r => setTimeout(() => r(false), 300)); __pesca.startCast(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const G = __pesca.G; G.rev = 2; document.getElementById('rev').style.display = 'flex'; document.getElementById('revyes').click(); });
  await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ rev: __pesca.G.rev, vis: document.getElementById('rev').style.display, ph: __pesca.G.phase }));
  check('vídeo falhou: a escolha de salvar volta com o tempo cheio', st.vis === 'flex' && st.rev > 4 && st.ph !== 'idle', JSON.stringify(st));
  // A contagem avança com os quadros do jogo. Sob carga, 600 ms reais podem render poucos quadros.
  await p.waitForFunction(r => __pesca.G.rev < r - 0.3, st.rev, { timeout: 5000 });
  check('vídeo falhou: o tempo continua correndo (não congela)', await p.evaluate(r => __pesca.G.rev < r - 0.3, st.rev));
});
await run('app no fundo durante o vídeo', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.AD.live = () => true; __pesca.AD.show = () => new Promise(r => setTimeout(() => r(true), 500)); __pesca.startCast(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { __pesca.G.rev = 3; document.getElementById('rev').style.display = 'flex'; document.getElementById('revyes').click();
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(800);
  check('saiu do app durante o vídeo: pescaria salva e pausada ao voltar', await p.evaluate(() => __pesca.G.revived && __pesca.G.phase !== 'idle' && document.getElementById('pause').style.display === 'flex'));
});
await run('relógio adiantado e depois corrigido', { ...v1, ach: semConquistas, maxT: Date.now() + 30 * 864e5, last: Date.now() + 30 * 864e5, chestAt: 0, streak: { day: '2020-1-1', n: 5 } }, async p => {
  const a = await p.evaluate(() => ({ rb: __pesca.S.rbSeen, gravado: JSON.parse(localStorage.getItem('pesca-arcade-v1') || '{}').rbSeen }));
  check('relógio atrás: marca quando viu (rbSeen) e grava', a.rb > Date.now() - 60000, JSON.stringify(a));
  await p.evaluate(() => __pesca.openPanel('gift'));
  check('relógio travado: baú por vídeo continua bloqueado', await p.evaluate(() => !document.querySelector('#mbody [data-act="chestad"]') && __pesca.adLeft() === 6));
  await p.evaluate(() => { __pesca.S.rbSeen = Date.now() - 47 * 3600e3; __pesca.clockGuard(); });
  check('47 h travado: ainda bloqueado', await p.evaluate(() => __pesca.S.rbSeen > 0 && __pesca.S.maxT > Date.now() + 864e5));
  await p.evaluate(() => { __pesca.S.rbSeen = Date.now() - 48 * 3600e3 - 1000; }); await p.waitForTimeout(1300);
  const b = await p.evaluate(() => ({ rb: __pesca.S.rbSeen, ok: __pesca.S.maxT <= Date.now() + 1000, chest: __pesca.S.chestAt - Date.now(), st: __pesca.S.streak.n, html: document.getElementById('mbody').innerHTML }));
  check('48 h travado: libera, baú em 3 h e sequência zerada', b.rb === 0 && b.ok && Math.abs(b.chest - 3 * 3600e3) < 5000 && b.st === 0 && !/Relógio do aparelho alterado/.test(b.html), JSON.stringify({ ...b, html: undefined }));
  await p.evaluate(() => { __pesca.S.maxT = Date.now() + 2 * 864e5; __pesca.S.rbSeen = 0; __pesca.clockGuard(); });
  check('relógio atrás de novo: volta a travar', await p.evaluate(() => __pesca.S.rbSeen > 0));
  await p.evaluate(() => { __pesca.S.maxT = Date.now(); __pesca.clockGuard(); });
  check('relógio voltou ao normal antes de 48 h: rbSeen zera', await p.evaluate(() => __pesca.S.rbSeen === 0));
});
await run('relógio travado há 49 h (save)', { ...v1, ach: semConquistas, maxT: Date.now() + 30 * 864e5, last: Date.now(), rbSeen: Date.now() - 49 * 3600e3 }, async p => {
  check('save com maxT +30 dias e rbSeen de 49 h: libera ao abrir', await p.evaluate(() => __pesca.S.rbSeen === 0 && __pesca.S.maxT <= Date.now() + 1000));
});
await run('save antigo sem rbSeen', v1, async p => { check('save antigo: rbSeen = 0', await p.evaluate(() => __pesca.S.rbSeen === 0)); });
// Lote 5 (GD-1): dica do limite da descida conta até 3 e sobrevive a saves antigos/ruins
await run('save antigo sem tutDc', v1, async p => { check('save antigo: tutDc = 0', await p.evaluate(() => __pesca.S.tutDc === 0)); });
await run('tutDc inválido', { ...v1, tutDc: 'x' }, async p => { check('tutDc lixo: volta a 0', await p.evaluate(() => __pesca.S.tutDc === 0)); });
await run('tutDc acima do teto', { ...v1, tutDc: 99 }, async p => { check('tutDc 99: fica em 3', await p.evaluate(() => __pesca.S.tutDc === 3)); });
// Lote B: os lances usam as colisões reais em passos controlados.
await run('regra para quem já jogava', v1, async p => {
  const s = await S(p);
  check('save antigo ainda não viu o cartão', !s.rule2);
  await p.evaluate(() => document.getElementById('play').click());
  check('aviso da regra nova', await p.textContent('#mtitle') === 'REGRA NOVA');
  await p.click('[data-act="entendi"]');
  await p.reload(); await p.evaluate(() => document.getElementById('play').click());
  check('aviso aparece só uma vez e mantém o progresso', await p.evaluate(() => __pesca.panel !== 'rule2' && __pesca.S.rule2 && __pesca.S.casts === 57));
});
for (const hook of [0, 2]) await run('subida imediata, anzol nível ' + hook, { ...v1, casts: 3, up: { ...v1.up, hook } }, async p => {
  const r = await p.evaluate(() => {
    const P = __pesca, G = P.G; window.__simMode = true; P.startCast();
    const y = G.maxPx * .60;
    const def = P.SCENES[P.S.scene].fish[0];
    G.ents = [0, 1, 2].map(() => ({ kind: 'fish', def, val: 1, x: G.hx, y, vx: 0, r: 12, ph: 0, z: 1 }));
    G.hy = y - 6; P.update(1/60);
    const antes = G.caught.length;
    G.hy = y; P.update(1/60);
    const out = { antes, n: G.caught.length, phase: G.phase, msg: G.pop?.text, limite: P.downCap(), y: G.hy };
    for (let i=0; i<10; i++) P.update(1/60);
    out.subiu = G.hy < out.y; out.depois = G.caught.length;
    return out;
  });
  check('não fisga antes do piso', r.antes === 0);
  check('no mesmo quadro do 2/2 já está puxando', r.limite === 2 && r.n === 2 && r.phase === 'up' && r.msg === '2/2 · PUXANDO!' && r.subiu, JSON.stringify(r));
  check('só pega o terceiro na subida se houver vaga', r.depois === (hook ? 3 : 2));
});
await run('subida pendente na pausa', v1, async p => {
  const r = await p.evaluate(() => {
    const P = __pesca, G = P.G; window.__simMode = true; P.startCast(); G.ents=[]; G.hy=G.maxPx/2;
    G.tutPause=true; G.caught=[{},{}]; P.goUp();
    const esperou = G.upPend && G.phase === 'down';
    G.hx+=65; P.update(1/60);
    return esperou && G.phase==='up' && !G.tutPause && !G.upPend;
  });
  check('goUp na pausa é atendido ao arrastar', r);
});
await run('sonar protege o caminho', { ...v1, up: { ...v1.up, rod: 15 }, legDry: 9 }, async p => {
  const r = await p.evaluate(() => {
    const P=__pesca,G=P.G; window.__simMode=true; P.genEnts(); P.startCast();
    const l=G.ents.find(e=>e.legend);
    G.hy=l.y+2*P.PPM-1; const antes=P.canBite(); G.hy++;
    const depois=P.canBite(); G.hy=l.y; G.hx=l.x; P.update(1/60);
    return !antes && depois && !!G.duel;
  });
  check('pequenos esperam até 2 m depois do chefão e o duelo começa', r);
});
// Lote 5 (reapelação): seca de chefão (legDry) sobrevive a saves antigos/ruins
await run('save antigo sem legDry', v1, async p => { check('save antigo: legDry = 0', await p.evaluate(() => __pesca.S.legDry === 0)); });
await run('legDry inválido', { ...v1, legDry: 'x' }, async p => { check('legDry lixo: volta a 0', await p.evaluate(() => __pesca.S.legDry === 0)); });
await run('legDry acima do teto', { ...v1, legDry: 999 }, async p => { check('legDry 999: fica em 99', await p.evaluate(() => __pesca.S.legDry === 99)); });
// Lote 8: chave "Tremer a tela" (cfg.shake) e mar da Pesca do Dia (daily.scene) com saves antigos/ruins
await run('save antigo sem cfg.shake', { ...v1, cfg: { music: false, sfx: true, vib: false, lowfx: false } }, async p => {
  check('save antigo: Tremer a tela ligado e o resto dos ajustes mantido', await p.evaluate(() => __pesca.S.cfg.shake === true && __pesca.S.cfg.music === false && __pesca.S.cfg.vib === false));
  await p.evaluate(() => { const G = __pesca.G; __pesca.startCast(); __pesca.shock({ kind: 'cut', x: G.hx, y: G.hy }); });
  check('tremida ligada: choque sacode a tela', await p.evaluate(() => __pesca.G.shake > 0));
});
await run('cfg.shake inválido', { ...v1, cfg: { shake: 'x' } }, async p => { check('cfg.shake lixo: volta a ligado', await p.evaluate(() => __pesca.S.cfg.shake === true)); });
await run('cfg.shake desligado', { ...v1, cfg: { shake: false } }, async p => {
  check('cfg.shake falso: mantido', await p.evaluate(() => __pesca.S.cfg.shake === false && JSON.parse(localStorage.getItem('pesca-arcade-v1')).cfg.shake === false));
  await p.evaluate(() => { const G = __pesca.G; __pesca.startCast(); __pesca.shock({ kind: 'cut', x: G.hx, y: G.hy }); __pesca.update(1 / 60); });
  check('Tremer a tela desligado: choque sem tremida', await p.evaluate(() => __pesca.G.shake === 0));
  check('Ajustes mostra a chave Tremer a tela desligada', await p.evaluate(() => { __pesca.openPanel('config'); const b = document.querySelector('#mbody [data-k="shake"]'); return !!b && b.getAttribute('aria-checked') === 'false'; }));
});
await run('reduzir movimento do aparelho', v1, async p => {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.evaluate(() => { const G = __pesca.G; __pesca.startCast(); __pesca.shock({ kind: 'cut', x: G.hx, y: G.hy }); __pesca.update(1 / 60); });
  check('prefers-reduced-motion: choque sem tremida', await p.evaluate(() => __pesca.G.shake === 0 && __pesca.S.cfg.shake === true));
});
{ const hoje = (() => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
  const v1m = { ...v1, unlocked: [true, true, false, false] };
  await run('save antigo sem daily.scene', { ...v1m, scene: 1, daily: { day: hoje, tries: 1, best: 900 } }, async p => {
    check('daily sem scene: -1 e o cartão usa o mar atual', await p.evaluate(() => __pesca.S.daily.scene === -1 && __pesca.dailyScene() === 1 && /no Mar!/.test(__pesca.buildCard('daily').text)));
  });
  await run('daily.scene inválido', { ...v1m, daily: { day: hoje, tries: 1, best: 900, scene: 9 } }, async p => { check('daily.scene 9: vira -1', await p.evaluate(() => __pesca.S.daily.scene === -1)); });
  await run('daily.scene guardado', { ...v1m, scene: 0, daily: { day: hoje, tries: 1, best: 900, scene: 1 } }, async p => {
    check('cartão da Pesca do Dia usa o mar do resultado, não o mar atual', await p.evaluate(() => __pesca.S.scene === 0 && /no Mar!/.test(__pesca.buildCard('daily').text)));
    const r = await p.evaluate(() => { const p = __pesca; p.S.scene = 0; p.S.daily.best = 0; p.G.mode = 'daily'; p.startCast(); const d = p.SCENES[0].fish[0]; p.G.caught = [{ def: d, gold: false, val: 50 }]; p.finish(); p.closeResult(); p.closeResult(); return { sc: p.S.daily.scene, best: p.S.daily.best, gravado: JSON.parse(localStorage.getItem('pesca-arcade-v1')).daily.scene }; });
    check('novo melhor da Pesca do Dia grava o mar em daily.scene', r.sc === 0 && r.best === 50 && r.gravado === 0, JSON.stringify(r));
  });
}
await run('números em pt-BR', v1, async p => {
  const r = await p.evaluate(() => { const f = __pesca.fmt; return [f(9999), f(18000), f(250000), f(52e6), f(1.2e9), f(3e12), f(999), f(1000), f(2719.9)]; });
  check('fmt: vírgula, ponto de milhar de 1.000 a 9.999 e mil/mi/bi/tri', JSON.stringify(r) === JSON.stringify(['9.999', '18,0\u00a0mil', '250\u00a0mil', '52,0\u00a0mi', '1,2\u00a0bi', '3,0\u00a0tri', '999', '1.000', '2.719']), JSON.stringify(r));
});
await run('aviso de conquista com resultado aberto', v1, async p => {
  await p.evaluate(() => { const p = __pesca; p.startCast(); p.G.caught = [{ def: p.SCENES[0].fish[0], gold: false, val: 10 }]; p.finish(); p.toast('Conquista: teste', '+1 moeda', 'trophy'); });
  await p.waitForTimeout(700);
  check('com o resultado aberto o aviso espera', await p.evaluate(() => __pesca.resOn && !document.getElementById('toast').classList.contains('on')));
  await p.evaluate(() => { __pesca.closeResult(); __pesca.closeResult(); }); await p.waitForTimeout(700);
  check('fechou o resultado: o aviso aparece', await p.evaluate(() => !__pesca.resOn && document.getElementById('toast').classList.contains('on')));
});
// Lote 6 (GD-I2): passe em pontos e meta da semana em missões, com migração de saves antigos
const mk = (() => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); })();
const wk = (() => { const d = new Date(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); })();
await run('passe antigo (XP em peixes)', { ...v1, pass: { m: mk, xp: 150, got: 5, pgot: 3, prem: true } }, async p => {
  const s = await S(p);
  check('passe antigo: XP cai para o piso do nível (80), nível e premium mantidos', s.pass.xp === 80 && s.pass.got === 5 && s.pass.pgot === 3 && s.pass.prem === true && s.pass.u === 2, JSON.stringify(s.pass));
  const r = await p.evaluate(() => { __pesca.checkPass(); return __pesca.S.pass.got; });
  check('passe antigo: checkPass não sobe nem baixa o nível', r === 5, String(r));
});
await run('passe antigo com XP abaixo do piso', { ...v1, pass: { m: mk, xp: 30, got: 5, pgot: 0, prem: false } }, async p => {
  const s = await S(p); check('passe antigo: XP menor que o piso fica como está e o nível não baixa', s.pass.xp === 30 && s.pass.got === 5, JSON.stringify(s.pass));
});
await run('passe novo (u=2)', { ...v1, pass: { m: mk, xp: 70, got: 4, pgot: 0, prem: false, u: 2 } }, async p => {
  const s = await S(p); check('passe u=2: XP mantido', s.pass.xp === 70 && s.pass.got === 4, JSON.stringify(s.pass));
});
await run('meta da semana antiga (peixes)', { ...v1, week: { k: wk, p: 400, got: false } }, async p => {
  const s = await S(p); check('semana antiga: 400 de 800 peixes viram 6 de 12 missões', s.week.p === 6 && !s.week.got && s.week.u === 2, JSON.stringify(s.week));
});
await run('meta da semana antiga quase cheia', { ...v1, week: { k: wk, p: 900, got: false } }, async p => {
  const s = await S(p); check('semana antiga: nunca fecha sozinha (máx. 11)', s.week.p === 11 && !s.week.got, JSON.stringify(s.week));
});
await run('meta da semana antiga já ganha', { ...v1, week: { k: wk, p: 900, got: true } }, async p => {
  const s = await S(p); check('semana antiga ganha: continua ganha', s.week.got === true, JSON.stringify(s.week));
});
await run('pontos do passe', { ...v1, pass: { m: mk, xp: 0, got: 0, pgot: 0, prem: false, u: 2 }, streak: { day: '2020-1-1', n: 0 } }, async p => {
  const r = await p.evaluate(() => { const P = __pesca; P.openPanel('gift'); const b = document.querySelector('#mbody [data-act="daily"]'); const x0 = P.S.pass.xp; if (b) b.click();
    const x1 = P.S.pass.xp, m = P.S.missions.list[0]; m.done = false; m.t = 'total'; m.n = 1; m.p = 0; P.ensureWeek(); const w0 = P.S.week.p;
    P.G.caught = [{ def: P.SCENES[0].fish[0], val: 1, gold: false }]; P.G.reached = 0; P.G.maxCombo = 0; P.finish(); P.closeResult();
    return { daily: x1 - x0, miss: P.S.pass.xp - x1, week: P.S.week.p - w0, txt: document.body.innerHTML.includes('peixes para o próximo') }; });
  check('passe: bônus diário +2, missão +3, meta da semana +1 por missão', r.daily === 2 && r.miss === 3 && r.week === 1, JSON.stringify(r));
});
// GD-4: missão de profundidade baseada no alcance e missão de peixe só com espécies do álbum (30 dias de sorteio)
await run('missões GD-4', { ...v1, scene: 0, up: { ...v1.up, rod: 10, line: 9, sink: 8 }, album: { lambari: { n: 3, g: 0 }, tilapia: { n: 1, g: 0 } }, best: { ...v1.best, depth: 42 } }, async p => {
  const r = await p.evaluate(() => { const P = __pesca, real = Date.now, out = { fish: [], depth: [] };
    for (let i = 0; i < 30; i++) { Date.now = () => real() + i * 864e5; P.S.missions = null; P.ensureMissions(); for (const m of P.S.missions.list) { if (m.t === 'fish') out.fish.push(m.id); if (m.t === 'depth') out.depth.push(m.n); } }
    Date.now = real; return out; });
  check('GD-4: missão de peixe só sorteia espécies já pescadas', r.fish.length > 0 && r.fish.every(id => id === 'lambari' || id === 'tilapia'), JSON.stringify(r.fish));
  check('GD-4: missão de profundidade = piso de 108 m + 10 m arredondados (120 m)', r.depth.length > 0 && r.depth.every(n => n === 120), JSON.stringify(r.depth));
});
// Lote 6 (GD-5/GD-8): custos novos não invalidam saves com mares e melhorias comprados nos preços antigos
await run('save antigo com Gelo e Abismo comprados', { ...v1, scene: 3, unlocked: [true, true, true, true], up: { rod: 30, sink: 15, reel: 12, hook: 10, line: 25, boat: 6, motor: 15 }, coins: 5e6 }, async p => {
  const r = await p.evaluate(() => { const P = __pesca; return { sc: P.S.scene, un: P.S.unlocked.join(), up: Object.values(P.S.up).join('/'), c: P.UPS.map(u => P.cost(u)), coins: P.S.coins }; });
  check('custos novos: mares e melhorias do save antigo mantidos', r.sc === 3 && r.un === 'true,true,true,true' && r.up === '30/15/12/10/25/6/15' && r.coins >= 5e6, JSON.stringify(r));
  check('custos novos: todos os preços finitos e positivos', r.c.every(c => Number.isFinite(c) && c > 0), r.c.join(','));
  const k = await p.evaluate(() => { const P = __pesca, u = P.UPS[0], out = []; const l0 = P.S.up.rod; for (let l = 0; l <= 16; l++) { P.S.up.rod = l; out.push(P.cost(u)); } P.S.up.rod = l0; return out; });
  check('vara: preço sempre sobe, sem salto no joelho', k.every((c, i) => i === 0 || (c > k[i - 1] && c <= k[i - 1] * 1.61)), k.join(','));
});
// Cofrinho só com metade cheia; aviso no prestígio
await run('cofrinho', { ...v1, piggy: 10 }, async p => {
  const r = await p.evaluate(() => { const P = __pesca; P.openPanel('coins'); const b = document.querySelector('#mbody [data-id="piggy"]'); const d0 = b.disabled;
    P.S.piggy = P.piggyCap() * .6; P.openPanel('coins'); const d1 = document.querySelector('#mbody [data-id="piggy"]').disabled; P.openPanel('prest'); const t = document.getElementById('mbody').textContent; P.closePanel(); return { d0, d1, t: t.includes('O cofrinho será esvaziado') }; });
  check('cofrinho: travado abaixo de 50%, liberado acima; prestígio avisa que esvazia', r.d0 === true && r.d1 === false && r.t, JSON.stringify(r));
});
// Passe premium: dias restantes e venda fechada nos últimos 6 dias do mês
await run('passe premium no fim do mês', { ...v1, pass: null }, async p => {
  const r = await p.evaluate(() => { const P = __pesca, R = Date, at = t => { window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }; };
    const y = new R().getFullYear(), out = {};
    at(new R(y, 0, 27, 12).getTime()); P.S.pass = null; P.openPanel('missions'); let b = document.querySelector('#mbody .btn.p'); out.fim = { txt: b && b.textContent, dis: b && b.disabled, dias: P.passDaysLeft(), termina: document.getElementById('mbody').textContent.includes('termina em 5 dias') };
    at(new R(y, 0, 10, 12).getTime()); P.S.pass = null; P.openPanel('missions'); b = document.querySelector('#mbody [data-id="pass"]'); out.meio = { ok: !!b && !b.disabled, dias: P.passDaysLeft() };
    window.Date = R; P.closePanel(); return out; });
  check('passe premium: dia 27/jan mostra "termina em 5 dias" e botão desabilitado "Novo passe dia 1º"', r.fim.dias === 5 && r.fim.termina && r.fim.dis === true && /Novo passe dia 1º/.test(r.fim.txt || ''), JSON.stringify(r.fim));
  check('passe premium: dia 10/jan vende normalmente', r.meio.ok && r.meio.dias === 22, JSON.stringify(r.meio));
});
// Lote 4: guarda de FPS só na sessão (ENG-8) e lowfx antes do WebGL (ENG-7)
await run('lowfx=true de save antigo', { ...v1, cfg: { music: true, sfx: true, vib: true, lowfx: true } }, async p => {
  const r = await p.evaluate(() => ({ lowfx: __pesca.S.cfg.lowfx, ok: __pesca.waterOk, ctx: __pesca.waterCtx, gl: document.getElementById('gl').style.display }));
  check('lowfx=true: continua respeitado (sem shader e sem contexto WebGL criado)', r.lowfx === true && !r.ok && !r.ctx && r.gl === 'none', JSON.stringify(r));
  await p.evaluate(() => { __pesca.openPanel('config'); document.querySelector('[data-k="lowfx"]').click(); });
  await p.waitForTimeout(300);
  const q = await p.evaluate(() => ({ lowfx: __pesca.S.cfg.lowfx, ok: __pesca.waterOk }));
  check('lowfx: desligar em Ajustes liga a água de novo', q.lowfx === false && q.ok, JSON.stringify(q));
});
// Guarda de FPS (Tribunal 2026-12-23, Lote N): 5 quadros seguidos acima de 100 ms ligam o modo leve na hora; o veredito vai para a
// chave própria "pesca-perf" (com a versão do app), fora do save; S.cfg.lowfx não muda
const semWebgl = async (p, nome) => { if (await p.evaluate(() => __pesca.waterOk)) return false; check(nome + ': navegador de teste sem WebGL (pulado)', true); return true; };
await run('guarda de FPS', v1, async p => {
  if (await semWebgl(p, 'guarda de FPS')) return;
  await p.waitForFunction(() => __pesca.guardReady);
  const a = await p.evaluate(() => { const P = __pesca; P.fpsGuard(.5); P.fpsGuard(1 / 60); for (let i = 0; i < 6; i++) { for (let k = 0; k < 4; k++) P.fpsGuard(.15); P.fpsGuard(1 / 60); } return { auto: P.lowfxAuto, ok: P.waterOk }; });
  check('guarda: quadro longo isolado e até 4 seguidos não derrubam', !a.auto && a.ok, JSON.stringify(a));
  const h = await p.evaluate(() => { const P = __pesca; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); for (let i = 0; i < 20; i++) P.fpsGuard(.15); delete document.hidden; return { auto: P.lowfxAuto, ok: P.waterOk }; });
  check('guarda: com a aba escondida nada conta', !h.auto && h.ok, JSON.stringify(h));
  const b = await p.evaluate(() => { const P = __pesca; for (let i = 0; i < 400; i++) P.fpsGuard(1 / 30); P.save(); return { auto: P.lowfxAuto, ok: P.waterOk, cfg: P.S.cfg.lowfx, salvo: JSON.parse(localStorage.getItem('pesca-arcade-v1')).cfg.lowfx, perf: JSON.parse(localStorage.getItem('pesca-perf') || 'null') }; });
  check('guarda: 30 fps contínuos desligam o shader e gravam o veredito em pesca-perf (não em lowfx)', b.auto && !b.ok && !b.cfg && b.salvo === false && b.perf && b.perf.v === '2.0.0' && b.perf.lite === 1, JSON.stringify(b));
  check('guarda: ao desligar, o contexto WebGL é liberado', await p.waitForFunction(() => !__pesca.waterCtx, null, { timeout: 3000 }).then(() => true, () => false));
  await p.reload(); await p.waitForFunction(() => !!window.__pesca);
  const c = await p.evaluate(() => ({ auto: __pesca.lowfxAuto, ok: __pesca.waterOk, ctx: __pesca.waterCtx, cfg: __pesca.S.cfg.lowfx }));
  check('guarda: ao reabrir, já abre leve sem criar o contexto WebGL, e S.cfg.lowfx continua falso', c.auto && !c.ok && !c.ctx && c.cfg === false, JSON.stringify(c));
  await p.evaluate(() => { __pesca.openPanel('config'); document.querySelector('[data-k="lowfx"]').click(); });
  const d = await p.evaluate(() => ({ auto: __pesca.lowfxAuto, ok: __pesca.waterOk, cfg: __pesca.S.cfg.lowfx, perf: localStorage.getItem('pesca-perf') }));
  check('guarda: desligar Gráficos leves em Ajustes religa a água e apaga o veredito', !d.auto && d.ok && d.cfg === false && d.perf === null, JSON.stringify(d));
});
await run('guarda: quadros de 120 ms por 3 s', v1, async p => {
  if (await semWebgl(p, 'guarda 120 ms')) return;
  await p.waitForFunction(() => __pesca.guardReady);
  const r = await p.evaluate(() => new Promise(res => { const t0 = performance.now(); let n = 0, at = 0;
    const f = () => { const a = performance.now(); while (performance.now() - a < 120) { /* quadro lento de verdade */ } n++; if (!at && __pesca.lowfxAuto) at = performance.now() - t0;
      if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res({ n, at: Math.round(at), auto: __pesca.lowfxAuto, ok: __pesca.waterOk, cfg: __pesca.S.cfg.lowfx, perf: JSON.parse(localStorage.getItem('pesca-perf') || 'null') }); };
    requestAnimationFrame(f); }));
  check('quadros de 120 ms: modo leve em menos de 1,5 s, veredito em pesca-perf com a versão do app', r.auto && !r.ok && r.cfg === false && r.at > 0 && r.at < 1500 && !!r.perf && r.perf.v === '2.0.0' && r.perf.lite === 1, JSON.stringify(r));
  await p.reload(); await p.waitForFunction(() => !!window.__pesca);
  const b = await p.evaluate(() => ({ auto: __pesca.lowfxAuto, ok: __pesca.waterOk, ctx: __pesca.waterCtx, gl: document.getElementById('gl').style.display, cfg: __pesca.S.cfg.lowfx, salvo: JSON.parse(localStorage.getItem('pesca-arcade-v1')).cfg.lowfx }));
  check('ao recarregar, o jogo já abre leve (sem contexto WebGL) e o save não muda', b.auto && !b.ok && !b.ctx && b.gl === 'none' && b.cfg === false && b.salvo === false, JSON.stringify(b));
});
await run('guarda: um quadro isolado de 500 ms', v1, async p => {
  if (await semWebgl(p, 'guarda 500 ms')) return;
  await p.waitForFunction(() => __pesca.guardReady);
  const r = await p.evaluate(() => new Promise(res => { let n = 0;
    const f = () => { if (n === 30) { const a = performance.now(); while (performance.now() - a < 500) { /* 1 quadro de 500 ms */ } } n++; if (n < 120) requestAnimationFrame(f); else res({ auto: __pesca.lowfxAuto, ok: __pesca.waterOk, perf: localStorage.getItem('pesca-perf') }); };
    requestAnimationFrame(f); }));
  check('um quadro isolado de 500 ms não derruba a água nem grava veredito', !r.auto && r.ok && r.perf === null, JSON.stringify(r));
});
await run('save antigo pesca-arcade-v1 com veredito de outra versão', v1, async p => {
  const s = await S(p);
  check('save antigo (formato original) carrega: moedas, mar, melhorias, álbum, visual e pérolas', s.coins >= 12345 && s.scene === 1 && s.up.rod === 6 && s.up.hook === 2 && s.album.lambari.n === 30 && s.skin === 1 && s.pearls === 1 && s.casts === 57, JSON.stringify({ c: s.coins, sc: s.scene, up: s.up }));
  check('desempenho fica fora do save (sem campo novo; lowfx do jogador falso)', !('perf' in s) && s.cfg.lowfx === false && await p.evaluate(() => !('perf' in JSON.parse(localStorage.getItem('pesca-arcade-v1')))));
  if (!(await semWebgl(p, 'veredito de outra versão'))) check('veredito gravado por outra versão do app é ignorado (o shader tenta de novo)', await p.evaluate(() => __pesca.waterOk && !__pesca.lowfxAuto));
}, { init: [() => { localStorage.setItem('pesca-perf', JSON.stringify({ v: '1.9.0', lite: 1, t: 1 })); }, null] });
await run('contexto WebGL perdido e devolvido', v1, async p => {
  const ok0 = await p.evaluate(() => __pesca.waterOk);
  if (!ok0) { check('contexto: navegador de teste sem WebGL (pulado)', true); return; }
  const r = await p.evaluate(() => new Promise(res => { const cv = document.getElementById('gl'), gl = cv.getContext('webgl'), ext = gl.getExtension('WEBGL_lose_context');
    __pesca.S.cfg.lowfx = true; cv.addEventListener('webglcontextlost', () => setTimeout(() => { ext.restoreContext(); setTimeout(() => res({ ok: __pesca.waterOk, vis: cv.style.display }), 300); }, 50), { once: true });
    window.dispatchEvent(new Event('resize')); }));
  check('contexto devolvido com lowfx ligado: a água não religa', !r.ok && r.vis === 'none', JSON.stringify(r));
});
// Lote 7: loja e nativo prontos para o LIVE, com stubs de Capacitor/AdMob/@capacitor/app e CdvPurchase
function stubNativo(o) {
  const log = window.__stubLog = [];
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    App: { addListener: (ev, cb) => { log.push('listen:' + ev); if (ev === 'backButton') window.__back = cb; return { remove() {} }; }, exitApp: () => { log.push('exitApp'); } },
    AdMob: { requestConsentInfo: async () => { log.push('consentInfo'); return { status: o.consent || 'REQUIRED', isConsentFormAvailable: true, canRequestAds: true, privacyOptionsRequirementStatus: o.priv || 'NOT_REQUIRED' }; }, showConsentForm: async () => { log.push('consentForm'); return { status: 'OBTAINED' }; },
      initialize: async cfg => { log.push('initialize:' + JSON.stringify(cfg)); }, prepareRewardVideoAd: async a => { log.push('prepare:' + JSON.stringify(a)); }, prepareInterstitial: async a => { log.push('inter:' + JSON.stringify(a)); },
      showRewardVideoAd: async () => ({ type: 'coin', amount: 1 }) } } };
  if (!o.loja) return;
  const H = { approved: [], verified: [], finished: [] }, KEY = '__stubTx';
  const persist = () => sessionStorage.setItem(KEY, JSON.stringify(rec.transactions.map(t => ({ sku: t.products[0].id, id: t.transactionId, state: t.state }))));
  const mkTx = (sku, id, state) => { const tx = { transactionId: id, products: [{ id: sku }], state,
    verify() { log.push('verify:' + id); const rc = { sourceReceipt: { transactions: [tx] }, finish() { log.push('finish:' + id); if (!o.finishFalha) { tx.state = 'finished'; persist(); } H.finished.forEach(f => f(tx)); } }; setTimeout(() => H.verified.forEach(f => f(rc)), 0); } }; return tx; };
  const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null') || o.pendentes || [];
  const rec = { transactions: saved.map(t => mkTx(t.sku, t.id, t.state)) };
  const emit = tx => H.approved.forEach(f => f(tx));
  const chain = { approved(f) { H.approved.push(f); return chain; }, verified(f) { H.verified.push(f); return chain; }, finished(f) { H.finished.push(f); return chain; } };
  const store = { register() {}, when: () => chain, localReceipts: [rec],
    initialize: async () => { log.push('storeInit'); rec.transactions.filter(t => t.state === 'approved').forEach(emit); },
    get: sku => ({ id: sku, getOffer: () => ({ id: sku, pricingPhases: [{ price: 'R$ 5,49' }] }) }),
    order: async offer => { log.push('order:' + offer.id); return o.cancela ? { code: 6777006, message: 'cancelado' } : undefined; },
    restorePurchases: async () => { log.push('restore'); }, owned: sku => (o.owned || []).includes(sku) };
  window.CdvPurchase = { store, Platform: { GOOGLE_PLAY: 'android-playstore' }, ProductType: { CONSUMABLE: 'consumable', NON_CONSUMABLE: 'non consumable' }, TransactionState: { APPROVED: 'approved' } };
  window.__aprova = (sku, id) => { let tx = rec.transactions.find(t => t.transactionId === id); if (!tx) { tx = mkTx(sku, id, 'approved'); rec.transactions.push(tx); persist(); } emit(tx); };
}
const nativo = o => ({ init: [stubNativo, o] });
// (espera 1 s antes: a faixa do ganho offline aparece 600 ms depois de abrir e cobriria as mensagens da loja)
const ligaLoja = async (p, ms = 400) => { await p.waitForTimeout(1000); await p.evaluate(async t => { document.getElementById('splash').style.display = 'none'; __pesca.LIVE.iap = true; __pesca.IAP.timeoutMs = t; await __pesca.initPlatform(); }, ms); };
const moedas = p => p.evaluate(() => __pesca.S.coins);
// todas as faixas mostradas desde a última chamada de vigia() (outras faixas, como conquistas e ganho offline, podem cobrir a da loja)
const vigia = p => p.evaluate(() => { const b = document.getElementById('banner'); window.__faixas = []; if (!window.__obs) { window.__obs = new MutationObserver(() => window.__faixas.push(b.textContent)); window.__obs.observe(b, { childList: true, subtree: true, characterData: true }); } });
const faixa = p => p.evaluate(() => (window.__faixas || []).concat(document.getElementById('banner').textContent).join(' | '));
const log = p => p.evaluate(() => window.__stubLog.slice());
await run('save antigo sem txDone', v1, async p => {
  check('save antigo: txDone = [] (nenhuma compra entregue)', await p.evaluate(() => Array.isArray(__pesca.S.txDone) && __pesca.S.txDone.length === 0));
});
await run('txDone inválido', { ...v1, txDone: [1, '', 'x'.repeat(400), null, ...Array.from({ length: 60 }, (_, i) => 'GPA.' + i)] }, async p => {
  const t = await p.evaluate(() => __pesca.S.txDone);
  check('txDone saneado: só textos válidos e no máximo 50', t.length === 50 && t.every(x => typeof x === 'string' && x.startsWith('GPA.')) && t[49] === 'GPA.59', t.length + ' ' + t[0]);
});
await run('PWA com LIVE desligado', v1, async p => {
  await p.evaluate(() => __pesca.openPanel('coins'));
  check('PWA: loja continua em modo teste com os preços padrão', await p.evaluate(() => { const h = document.getElementById('mbody').innerHTML; return /Modo teste/.test(h) && /R\$ 4,90/.test(h) && !/indisponível/.test(h) && !document.querySelector('#mbody [data-act="pack"]:not([data-id="piggy"]):disabled'); }));
});
await run('loja: compra aprovada depois do tempo de espera', v1, async p => {
  await ligaLoja(p);
  await p.evaluate(() => __pesca.openPanel('coins'));
  check('preço vem da loja (priceOf)', await p.evaluate(() => document.querySelector('#mbody [data-act="pack"][data-id="p1"]').textContent === 'R$ 5,49' && !/Modo teste/.test(document.getElementById('mbody').innerHTML)));
  const c0 = await moedas(p);
  await vigia(p); await p.evaluate(() => document.querySelector('#mbody [data-act="pack"][data-id="p1"]').click()); await p.waitForTimeout(700);
  const f = await faixa(p);
  check('tempo esgotado: avisa "Compra pendente" e não diz "Nada foi cobrado"', /Compra pendente/.test(f) && /chega sozinho/.test(f) && !/Nada foi cobrado/.test(f), f);
  check('tempo esgotado: nada entregue ainda', (await moedas(p)) - c0 < 50);
  await p.evaluate(() => __aprova('moedas_punhado', 'GPA.T1')); await p.waitForTimeout(300);
  const c1 = await moedas(p), s1 = await p.evaluate(() => ({ tx: __pesca.S.txDone, salvo: JSON.parse(localStorage.getItem('pesca-arcade-v1')).txDone }));
  check('aprovada depois do tempo de espera: entrega 1 vez e grava o transactionId', c1 - c0 >= 800 && s1.tx.filter(x => x === 'GPA.T1').length === 1 && s1.salvo.includes('GPA.T1'), JSON.stringify({ d: c1 - c0, ...s1 }));
  check('entrega acontece antes do finish', await p.evaluate(() => window.__stubLog.includes('finish:GPA.T1')));
  await p.evaluate(() => __aprova('moedas_punhado', 'GPA.T1')); await p.waitForTimeout(300);
  check('mesmo recibo de novo: ignorado (não entrega duas vezes)', (await moedas(p)) - c1 < 50, String((await moedas(p)) - c1));
  const c2 = await moedas(p);
  await p.evaluate(() => { __aprova('oferta_inicial', 'GPA.S1'); }); await p.waitForTimeout(300);
  const c3 = await moedas(p);
  await p.evaluate(() => { __aprova('oferta_inicial', 'GPA.S2'); }); await p.waitForTimeout(300);
  const c4 = await moedas(p);
  check('Oferta inicial (permanente) com outro recibo: moedas só na primeira', c3 - c2 >= 100 && c4 - c3 < 50 && await p.evaluate(() => __pesca.S.starter && __pesca.S.skins[3]), JSON.stringify([c3 - c2, c4 - c3]));
}, nativo({ loja: true }));
await run('loja: aprovada 130 s depois (relógio simulado, espera real de 120 s)', v1, async p => {
  await p.waitForTimeout(1000);
  await p.clock.install();
  await p.evaluate(async () => { document.getElementById('splash').style.display = 'none'; __pesca.LIVE.iap = true; await __pesca.initPlatform(); __pesca.openPanel('coins'); });
  const c0 = await moedas(p), amt = await p.evaluate(() => __pesca.packInfo('p3').amt);
  await vigia(p); await p.evaluate(() => document.querySelector('#mbody [data-act="pack"][data-id="p3"]').click());
  await p.clock.fastForward(119000);
  check('119 s: ainda esperando a loja, sem mensagem de falha', !/Compra (pendente|não concluída)/.test(await faixa(p)), await faixa(p));
  await p.clock.fastForward(11000);
  check('130 s: "Compra pendente" (sem "Nada foi cobrado")', /Compra pendente/.test(await faixa(p)) && !/Nada foi cobrado/.test(await faixa(p)), await faixa(p));
  await p.evaluate(() => __aprova('moedas_bau', 'GPA.T130')); await p.clock.fastForward(1000);
  const d = (await moedas(p)) - c0;
  check('aprovada aos 130 s: item entregue 1 vez', d >= amt - 1 && d < amt + 50 && await p.evaluate(() => __pesca.S.txDone.includes('GPA.T130')), JSON.stringify({ d, amt }));
}, nativo({ loja: true }));
await run('loja: recibo aprovado e não finalizado ao abrir o app', v1, async p => {
  await p.waitForTimeout(1000);
  const c0 = await moedas(p), amt = await p.evaluate(() => __pesca.packInfo('p2').amt);
  await ligaLoja(p); await p.waitForTimeout(300);
  const c1 = await moedas(p), l = await log(p);
  check('ao abrir: recibo pendente é verificado (evento da loja + varredura) e entregue 1 vez', amt >= 4000 && c1 - c0 >= amt - 1 && c1 - c0 < amt + 50 && l.filter(x => x === 'verify:GPA.P2').length >= 2 && await p.evaluate(() => __pesca.S.txDone.filter(x => x === 'GPA.P2').length === 1), JSON.stringify({ d: c1 - c0, l }));
  await p.reload(); await p.waitForFunction(() => !!window.__pesca);
  const c2 = await moedas(p); await ligaLoja(p); await p.waitForTimeout(300);
  check('reabrir com o mesmo recibo ainda sem finalizar: não entrega de novo', (await moedas(p)) - c2 < 50 && (await log(p)).includes('verify:GPA.P2'), String((await moedas(p)) - c2));
}, nativo({ loja: true, finishFalha: true, pendentes: [{ sku: 'moedas_balde', id: 'GPA.P2', state: 'approved' }] }));
await run('loja: compra cancelada', v1, async p => {
  await ligaLoja(p); await p.evaluate(() => __pesca.openPanel('coins'));
  const c0 = await moedas(p);
  await vigia(p); await p.evaluate(() => document.querySelector('#mbody [data-act="pack"][data-id="p2"]').click()); await p.waitForTimeout(300);
  const f = await faixa(p);
  check('cancelada: "Compra não concluída", sem "Nada foi cobrado" e sem entrega', /Compra não concluída/.test(f) && !/Nada foi cobrado/.test(f) && (await moedas(p)) - c0 < 50, f);
}, nativo({ loja: true, cancela: true }));
await run('loja: restaurar compras', v1, async p => {
  await ligaLoja(p); await p.evaluate(() => __pesca.openPanel('config'));
  const c0 = await moedas(p); await vigia(p);
  for (let i = 0; i < 2; i++) { await p.evaluate(() => document.querySelector('#mbody [data-act="restore"]').click()); await p.waitForTimeout(300); }
  const s = await p.evaluate(() => ({ n: __pesca.S.noads, x: __pesca.S.x2, st: __pesca.S.starter, sk: __pesca.S.skins[3], f: document.getElementById('banner').textContent }));
  check('restaurar (2 vezes): Sem anúncios, Peixes em dobro e Oferta inicial voltam, sem moedas extras', s.n && s.x && s.st && s.sk && (await moedas(p)) - c0 < 50 && /restauradas/.test(await faixa(p)), JSON.stringify(s));
}, nativo({ loja: true, owned: ['sem_anuncios', 'peixes_em_dobro', 'oferta_inicial'] }));
await run('app nativo sem loja', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('coins'); });
  await p.waitForTimeout(1000);
  check('nativo sem loja: "Loja indisponível no momento" no lugar do modo teste', await p.evaluate(() => { const h = document.getElementById('mbody').innerHTML; return /Loja indisponível no momento/.test(h) && !/Modo teste/.test(h) && [...document.querySelectorAll('#mbody [data-act="pack"]')].every(b => b.disabled); }));
  const c0 = await moedas(p);
  await vigia(p); await forcar(p, 'pack');
  check('nativo sem loja: comprar não abre a compra de teste nem entrega', await p.evaluate(() => __pesca.panel !== 'buy') && (await moedas(p)) - c0 < 50 && /indisponível/.test(await faixa(p)));
  await p.evaluate(() => __pesca.openPanel('missions'));
  check('nativo sem loja: passe premium também desabilitado', await p.evaluate(() => { const b = document.querySelector('#mbody [data-act="pack"][data-id="pass"]'); return !b || b.disabled; }));
}, nativo({ loja: false }));
await run('botão Voltar do Android', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('shop'); });
  check('Voltar: listener registrado', (await log(p)).includes('listen:backButton'));
  await p.evaluate(() => window.__back());
  check('Voltar: fecha o painel', await p.evaluate(() => !__pesca.panel && !document.getElementById('modal').classList.contains('on')));
  await p.evaluate(() => __pesca.startCast()); await p.waitForTimeout(400); await p.evaluate(() => window.__back());
  check('Voltar: pausa a pescaria', await p.evaluate(() => __pesca.paused && document.getElementById('pause').style.display === 'flex'));
  await p.evaluate(() => { document.getElementById('pause').click(); const P = __pesca; P.G.caught.push({ def: P.FISH.lambari, val: 10, gold: false }); P.finish(); });
  check('Voltar: resultado aberto', await p.waitForFunction(() => __pesca.resOn, null, { timeout: 5000 }).then(() => true, () => false));
  await p.evaluate(() => window.__back()); // 1º Voltar: como o OK, pula a contagem das moedas (ou fecha, se ela já acabou)
  await p.evaluate(() => { if (__pesca.resOn) window.__back(); }); check('Voltar: fecha o resultado (como o botão OK)', await p.evaluate(() => !__pesca.resOn));
  await p.waitForTimeout(400);
  check('Voltar: não fecha o app com algo aberto', !(await log(p)).includes('exitApp'));
  await p.evaluate(() => { __pesca.closePanel(); window.__back(); });
  check('Voltar: parado no barco e sem nada aberto, fecha o app', (await log(p)).includes('exitApp'));
}, nativo({ loja: false }));
for (const [consent, priv] of [['REQUIRED', 'REQUIRED'], ['NOT_REQUIRED', 'NOT_REQUIRED']]) await run('AdMob: consentimento ' + consent, v1, async p => {
  await p.evaluate(async () => { __pesca.LIVE.ads = true; await __pesca.initPlatform(); }); await p.waitForTimeout(100);
  const l = await log(p), i = k => l.findIndex(x => x.startsWith(k));
  const ini = l.find(x => x.startsWith('initialize:')) || '', cfg = JSON.parse(ini.slice(11) || '{}');
  check(`AdMob (${consent}): consentimento antes de initialize e do preload`, i('consentInfo') >= 0 && i('consentInfo') < i('initialize') && i('initialize') < i('prepare') && (consent === 'REQUIRED' ? i('consentForm') > i('consentInfo') && i('consentForm') < i('initialize') : i('consentForm') < 0), l.join(','));
  check(`AdMob (${consent}): classificação G e marcações de idade provisórias`, cfg.maxAdContentRating === 'General' && cfg.tagForUnderAgeOfConsent === false && cfg.tagForChildDirectedTreatment === false && cfg.initializeForTesting === true, ini);
  const pr = l.filter(x => x.startsWith('prepare:') || x.startsWith('inter:'));
  check(`AdMob (${consent}): vídeo e intersticial pedidos como não personalizados (npa)`, pr.length >= 2 && pr.every(x => JSON.parse(x.slice(x.indexOf(':') + 1)).npa === true) && pr.some(x => x.startsWith('inter:')), pr.join(' | '));
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('config'); });
  const rev = await p.evaluate(() => !!document.querySelector('#mbody [data-act="adpriv"]'));
  check(`AdMob (UMP ${priv}): "Revisar anúncios" ${priv === 'REQUIRED' ? 'aparece' : 'não aparece'}`, rev === (priv === 'REQUIRED'));
}, nativo({ loja: false, consent, priv }));
await run('importar progresso preserva compras', { ...v1, noads: true, x2: false, starter: true }, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('config'); document.querySelector('#mbody [data-act="import"]').click();
    const j = JSON.parse(JSON.stringify(__pesca.S)); j.noads = false; j.x2 = true; j.starter = false; j.coins = 999; j.txDone = ['GPA.OUTRO'];
    document.getElementById('cfgtxt').value = btoa(unescape(encodeURIComponent(JSON.stringify(j)))); document.querySelector('#mbody [data-act="importok"]').click(); });
  await p.waitForTimeout(500); await p.waitForFunction(() => !!window.__pesca);
  const s = await S(p);
  check('importar: progresso do código, mas Sem anúncios/Peixes em dobro/Oferta inicial deste aparelho', Math.floor(s.coins) >= 999 && s.coins < 2000 && s.noads === true && s.x2 === false && s.starter === true && !s.txDone.includes('GPA.OUTRO'), JSON.stringify({ c: s.coins, n: s.noads, x: s.x2, st: s.starter, tx: s.txDone }));
});
// Anúncio entre partidas, modo Leve (Tribunal 2026-12-22)
await run('intersticial: save antigo', v1, async p => {
  const s = await S(p);
  check('intersticial: save v1 carrega S.inter zerado e S.d0 = hoje', JSON.stringify(s.inter) === JSON.stringify({ d: '', n: 0, c: 0, t: 0, rw: 0, free: 0 }) && s.d0 === hoje(), JSON.stringify([s.inter, s.d0]));
  check('intersticial: na web/PWA nunca aparece', await p.evaluate(() => __pesca.interWhy({}) === 'desligado'));
});
await run('intersticial: save inválido', { ...v1, d0: 'ontem', inter: { d: 5, n: -3, c: 'x', t: 'a', rw: null, free: {} } }, async p => {
  const s = await S(p);
  check('intersticial: campos inválidos saneados', JSON.stringify(s.inter) === JSON.stringify({ d: '', n: 0, c: 0, t: 0, rw: 0, free: 0 }) && s.d0 === hoje(), JSON.stringify([s.inter, s.d0]));
});
{ const base = { ...v1, d0: '2020-1-1', inter: { d: '', n: 0, c: 7, t: 0, rw: 0, free: 0 } };
  // relógio falso FIXO só desta regra (15/06/2026 às 9 h, hora local): as ~2 h que os casos avançam nunca cruzam a meia-noite,
  // seja qual for o relógio real (antes, Date.now() + 10 min falhava perto da virada do dia). A sessão começa nele e o relógio
  // fica 10 min à frente (passa da carência do início da sessão); anúncio de teste que conta as exibições
  const prep = p => p.evaluate(() => { const q = __pesca; document.getElementById('splash').style.display = 'none'; window.__clk = new Date(2026, 5, 15, 9, 0, 0).getTime(); window.__interNow = () => window.__clk;
    q.interNewSession(); window.__clk += 10 * 60e3; q.INTER.delayMs = 0; // as regras sem a espera de 600 ms (testada à parte)
    window.__shown = 0; q.INTER_AD.live = () => true; q.INTER_AD.show = () => { window.__shown++; return Promise.resolve(true); }; });
  const R = { total: 10, list: [], combo: 1, depth: 5, rec: false, news: [], msgs: [], daily: '', leg: null, dbl: false, share: false };
  const fecha = (p, r) => p.evaluate(async r => { const q = __pesca; q.showResult(r); q.closeResult(); q.closeResult(); await new Promise(f => setTimeout(f, 30)); return { shown: window.__shown, inter: { ...q.S.inter }, why: q.interWhy({}) }; }, r);
  await run('intersticial: regras', base, async p => {
    await prep(p);
    const a = await fecha(p, R);
    check('intersticial: aparece ao fechar o resultado com ≥7 lançamentos e ≥5 min', a.shown === 1 && a.inter.n === 1 && a.inter.c === 0 && await p.evaluate(() => __pesca.S.stats.inter === 1 && !__pesca.adOn), JSON.stringify(a));
    const b = await fecha(p, R);
    check('intersticial: logo depois não repete (contagem zerada)', b.shown === 1 && b.why === 'lancamentos', JSON.stringify(b));
    // cada trava/isenção: não aparece e a contagem de lançamentos fica como estava
    const casos = [
      ['Sem Anúncios', 'semanuncios', q => { q.S.noads = true; }],
      ['72 h depois de uma compra', 'compra', q => { q.S.inter.free = window.__clk + 3600e3; }],
      ['dia da instalação', 'instalacao', q => { q.S.d0 = q.S.inter.d; }],
      ['antes de 25 lançamentos', 'carencia', q => { q.S.casts = 24; }],
      ['início da sessão (3 min)', 'inicio', q => { q.interNewSession(); }],
      ['menos de 7 lançamentos', 'lancamentos', q => { q.S.inter.c = 6; }],
      ['menos de 5 min desde o último', 'tempo', q => { q.S.inter.t = window.__clk - 4 * 60e3; }],
      ['teto do dia (4)', 'teto', q => { q.S.inter.n = 4; }],
      ['painel aberto', 'tela', q => { q.openPanel('shop'); }],
      ['vídeo premiado há menos de 3 min', 'adiado', q => { q.S.inter.rw = window.__clk - 60e3; }],
    ];
    for (const [nome, why, fn] of casos) {
      const r = await p.evaluate(({ src, why }) => { const q = __pesca; const keep = JSON.stringify(q.S); window.__clk += 6 * 60e3; q.S.inter.c = 9; q.S.inter.t = 0; q.S.inter.n = 0; q.S.casts = Math.max(q.S.casts, 57);
        (0, eval)('(' + src + ')')(q); const s0 = window.__shown, c0 = q.S.inter.c, w = q.interWhy({}); q.maybeInter({}); const out = { w, ok: window.__shown === s0 && q.S.inter.c === c0 }; q.closePanel(); q.S = JSON.parse(keep); return out; }, { src: fn.toString(), why });
      check('intersticial: não aparece com ' + nome + ' (contagem preservada)', r.w === why && r.ok, JSON.stringify(r));
    }
    for (const [nome, extra] of [['chefão', { leg: { def: {} } }], ['"dobrar" oferecido', { dbl: true }], ['Pesca do Dia', { daily: 'Pesca do Dia: tentativa 1 de 3' }]]) {
      const r = await p.evaluate(({ R, extra }) => { const q = __pesca; window.__clk += 6 * 60e3; q.S.inter.c = 9; q.S.inter.n = 0; const s0 = window.__shown; const w = q.interWhy({ ...R, ...extra }); q.maybeInter({ ...R, ...extra }); return { w, ok: window.__shown === s0 && q.S.inter.c === 9 }; }, { R, extra });
      check('intersticial: adia com ' + nome + ' (contagem preservada)', r.w === 'adiado' && r.ok, JSON.stringify(r));
    }
    const late = await p.evaluate(async R => { const q = __pesca; q.S.casts += 1; q.maybeInter(R); await new Promise(f => setTimeout(f, 20)); return q.interLog[q.interLog.length - 1]; }, R);
    check('intersticial: depois do adiamento aparece no resultado seguinte (1 lançamento de atraso)', late && late.late === 1, JSON.stringify(late));
    const cap = await p.evaluate(async R => { const q = __pesca; q.interNewSession(); window.__clk += 4 * 60e3;
      for (let i = 0; i < 2; i++) { window.__clk += 6 * 60e3; q.S.inter.c = 9; q.S.inter.n = 0; q.maybeInter(R); await new Promise(f => setTimeout(f, 20)); }
      window.__clk += 6 * 60e3; q.S.inter.c = 9; q.S.inter.n = 0; const w = q.interWhy(R); return { w, sess: q.sessInter }; }, R);
    check('intersticial: teto de 2 por sessão', cap.w === 'teto' && cap.sess >= 2, JSON.stringify(cap));
    const dia = await p.evaluate(() => { const q = __pesca; q.interNewSession(); window.__clk += 6 * 60e3; q.S.inter.c = 9; q.S.inter.n = 4; q.S.inter.d = '2020-1-1'; const w = q.interWhy({}); return { w, n: q.S.inter.n }; });
    check('intersticial: teto do dia zera na virada do dia', dia.w === '' && dia.n === 0, JSON.stringify(dia));
    const ln = await p.evaluate(() => { const q = __pesca; q.S.stats.inter = 2; q.showResult({ total: 10, list: [], combo: 1, depth: 5, rec: false, news: [], msgs: [], daily: '', leg: null, dbl: false, share: false }); const el = document.getElementById('resnoads'); const vis = el.style.display !== 'none', txt = el.textContent; el.click(); return { vis, txt, panel: q.panel, resOn: q.resOn, top: (document.querySelector('#mbody .row') || {}).id }; });
    check('funil: linha discreta no resultado abre a loja com Sem Anúncios no topo', ln.vis && ln.txt === 'Jogar sem anúncios – R$ 12,90' && ln.panel === 'coins' && !ln.resOn && ln.top === 'noadsrow', JSON.stringify(ln));
  });
  await run('intersticial: selo depois do 2º', base, async p => {
    await prep(p);
    for (let i = 0; i < 2; i++) await p.evaluate(async R => { const q = __pesca; window.__clk += 6 * 60e3; q.interNewSession(); window.__clk += 4 * 60e3; q.S.inter.c = 9; q.showResult(R); q.closeResult(); q.closeResult(); await new Promise(f => setTimeout(f, 30)); }, R);
    check('funil: selo da loja (coinDot) depois do 2º intersticial', await p.evaluate(() => __pesca.S.stats.inter === 2 && __pesca.S.coinDot === true && document.getElementById('cdot').style.display === 'block'));
    const fr = await p.evaluate(() => { const q = __pesca; q.openPanel('coins'); document.querySelector('#mbody [data-act="pack"][data-id="p1"]').click(); document.querySelector('#mbody [data-act="confirm"]').click(); return { free: q.S.inter.free - window.__clk, w: q.interWhy({}) }; });
    check('intersticial: compra isenta por 72 h', Math.abs(fr.free - 72 * 3600e3) < 5000 && fr.w === 'compra', JSON.stringify(fr));
  });
  await run('intersticial: relógio voltado', { ...base, ach: semConquistas, last: Date.now() + 5 * 864e5, maxT: Date.now() + 5 * 864e5, inter: { d: '2020-1-1', n: 4, c: 9, t: 0, rw: 0, free: 0 } }, async p => {
    await prep(p);
    const r = await p.evaluate(() => { const q = __pesca; const w = q.interWhy({}); return { w, n: q.S.inter.n, d: q.S.inter.d }; });
    check('intersticial: relógio voltado não zera o teto do dia', r.w === 'teto' && r.n === 4 && r.d === '2020-1-1', JSON.stringify(r));
  });
  await run('intersticial: falha ao carregar', base, async p => {
    await prep(p);
    const r = await p.evaluate(async () => { const q = __pesca; q.INTER_AD.show = () => { window.__shown++; return Promise.resolve(false); }; q.maybeInter({}); await new Promise(f => setTimeout(f, 30)); const w = q.interWhy({}); return { shown: window.__shown, n: q.S.inter.n, adOn: q.adOn, w }; });
    check('intersticial: falhou, o jogo segue sem nova tentativa', r.shown === 1 && r.n === 0 && !r.adOn && r.w === 'lancamentos', JSON.stringify(r));
  });
  // Tribunal 2026-12-23 (Lote N, jurídico-6): o intersticial abre 600 ms depois do toque que fechou o resultado e trava o lançamento
  await run('intersticial: espera 600 ms', base, async p => {
    await prep(p);
    await p.evaluate(R => { const q = __pesca; q.INTER.delayMs = 600; q.INTER_AD.show = () => { window.__shown++; window.__at = performance.now(); return Promise.resolve(true); };
      q.showResult(R); q.closeResult(); q.closeResult(); window.__t0 = performance.now(); }, R);
    const a = await p.evaluate(() => window.__shown);
    await p.waitForTimeout(350); await p.mouse.click(195, 520);
    const b = await p.evaluate(() => ({ ph: __pesca.G.phase, shown: window.__shown, dt: Math.round(performance.now() - window.__t0) }));
    const ok = await p.waitForFunction(() => window.__shown === 1, null, { timeout: 5000 }).then(() => true, () => false);
    const dt = await p.evaluate(() => Math.round(window.__at - window.__t0));
    check('intersticial: não abre no toque que fecha o resultado; abre depois de 600 ms', a === 0 && ok && dt >= 590, JSON.stringify({ a, dt }));
    check('intersticial: toque na água durante a espera não lança a linha', b.ph === 'idle' && (b.shown === 0 || b.dt >= 600), JSON.stringify(b));
    await p.evaluate(R => { const q = __pesca; window.__clk += 6 * 60e3; q.S.inter.c = 9; q.showResult(R); q.closeResult(); q.closeResult(); q.openPanel('shop'); }, R);
    await p.waitForTimeout(800);
    const c = await p.evaluate(() => ({ shown: window.__shown, c: __pesca.S.inter.c }));
    check('intersticial: painel aberto durante a espera adia para o próximo resultado (contagem preservada)', c.shown === 1 && c.c === 9, JSON.stringify(c));
    await p.evaluate(R => { const q = __pesca; q.closePanel(); q.showResult(R); q.closeResult(); q.closeResult(); }, R);
    check('intersticial: aparece no resultado seguinte', await p.waitForFunction(() => window.__shown === 2, null, { timeout: 5000 }).then(() => true, () => false));
  });
  // Tribunal 2026-12-23 (QA-2): o Voltar do Android no resultado nunca mostra o intersticial (é saída, não "Continuar")
  await run('Voltar no resultado: sem intersticial', base, async p => {
    await prep(p);
    const a = await p.evaluate(async R => { const q = __pesca; q.showResult(R); window.__back(); if (q.resOn) window.__back(); await new Promise(f => setTimeout(f, 50)); return { shown: window.__shown, resOn: q.resOn, why: q.interWhy({}) }; }, R);
    check('Voltar fecha o resultado sem intersticial e sem gastar a vez', !a.resOn && a.shown === 0 && a.why === '', JSON.stringify(a));
    await p.evaluate(R => { const q = __pesca; q.showResult(R); q.closeResult(); q.closeResult(); }, R);
    check('controle: o Continuar do mesmo resultado mostra o intersticial', await p.waitForFunction(() => window.__shown === 1, null, { timeout: 5000 }).then(() => true, () => false));
  }, nativo({ loja: false }));
}
// Tribunal 2026-12-23, Lote A: regressões de fluxo e de tela
await run('toque duplo em Continuar', v1, async p => {
  await p.evaluate(() => { const P = __pesca; document.getElementById('splash').style.display = 'none'; P.closePanel(); P.startCast(); P.G.caught.push({ def: P.FISH.lambari, val: 10, gold: false }); P.finish(); });
  // Espere o fim da contagem e deixe o Playwright localizar o botão após a animação de entrada.
  await p.waitForFunction(() => __pesca.resOn && !document.querySelector('.rescoins.counting'));
  await p.click('#resok'); await p.waitForTimeout(80); await p.mouse.click(195, 520);
  check('toque duplo em Continuar: fecha o resultado e não lança a linha', await p.evaluate(() => !__pesca.resOn && __pesca.G.phase === 'idle'), await p.evaluate(() => __pesca.G.phase));
  await p.waitForTimeout(350); await p.mouse.click(195, 520); // passou a trava de 300 ms
  check('depois do Continuar, um toque normal lança a linha', await p.evaluate(() => __pesca.G.phase !== 'idle'));
});
await run('chefão vencido com o anzol cheio', { ...v1, scene: 0, up: { ...v1.up, hook: 1 }, tutDc: 3 }, async p => {
  const r = await p.evaluate(() => { const P = __pesca, G = P.G; document.getElementById('splash').style.display = 'none'; P.closePanel(); P.startCast();
    const def = P.SCENES[0].fish[0]; G.caught.push({ def, gold: false, val: 1 });
    const s = P.SCENES[0], e = { kind: 'fish', def: s.leg, legend: true, gold: false, val: 10, x: G.hx, y: G.hy + 30, vx: 0, base: 110, r: 30, ph: 0, z: 1, face: 1 }; G.ents.push(e); P.startDuel(e);
    const o = { cap: P.cap(), dc: P.downCap(), antes: G.phase }; let n = 0; while (G.duel && n++ < 200) P.duelTap(); o.caught = G.caught.length; o.phase = G.phase; return o; });
  check('chefão vencido como 2º peixe do anzol de 3: sobe na hora', r.cap === 3 && r.dc === 2 && r.antes === 'down' && r.caught === 2 && r.phase === 'up', JSON.stringify(r));
});
await run('aposentar com a Pesca do Dia escolhida', { ...v1, scene: 2, unlocked: [true, true, true, false], earned: 5e7, daily: { day: hoje(), tries: 0, best: 0 } }, async p => {
  const r = await p.evaluate(() => { const P = __pesca, G = P.G; document.getElementById('splash').style.display = 'none'; P.closePanel(); G.mode = 'daily';
    const o = { g: P.pearlGain() }; P.doPrestige(); o.mode = G.mode; o.scene = P.S.scene;
    P.startCast(); G.caught.push({ def: P.FISH.lambari, val: 10, gold: false }); P.finish(); o.tries = P.S.daily.tries; return o; });
  check('aposentar zera o modo: o 1º lance no Rio não conta como tentativa da Pesca do Dia', r.g >= 1 && r.mode === null && r.scene === 0 && r.tries === 0, JSON.stringify(r));
});
await run('telas do Lote A', { ...v1, coins: 1234, scene: 0, unlocked: [true, false, false, false] }, async p => {
  const ns = await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.closePanel(); __pesca.S.coins = 1234; __pesca.updateHud(); const e = document.getElementById('nextsea'); return { txt: e.textContent, vis: getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden', w: document.getElementById('nsbar').style.width }; });
  check('barra do próximo mar no barco parado', ns.vis && ns.txt === 'Próximo mar: 1.234 / 12,5\u00a0mil' && ns.w === '9%', JSON.stringify(ns));
  await p.evaluate(() => __pesca.startCast());
  check('barra do próximo mar some na pescaria', await p.evaluate(() => getComputedStyle(document.getElementById('nextsea')).visibility === 'hidden'));
  await p.evaluate(() => { const P = __pesca; P.S.unlocked = [true, true, true, true]; P.updateHud(); });
  check('barra do próximo mar some com todos os mares liberados', await p.evaluate(() => getComputedStyle(document.getElementById('nextsea')).display === 'none'));
  const pop = await p.evaluate(() => { const P = __pesca; window.__simMode = true; P.G.pop = { text: 'A DENTADURA DO VOVÔ!', life: 1.3, col: '#fff' }; P.draw(); const mx = P.G.pop.mx; P.S.unlocked = [true, false, false, false]; P.finish(); P.closeResult(); P.closeResult(); window.__simMode = false; return mx; });
  check('aviso grande encolhe para caber na tela (antes começava em 54)', pop >= 12 && pop < 54, String(pop));
  await p.evaluate(() => { __pesca.openPanel('missions'); document.getElementById('mbody').scrollTop = 300; __pesca.closePanel(); __pesca.openPanel('scenes'); });
  const sc = await p.evaluate(() => ({ top: document.getElementById('mbody').scrollTop, bg: getComputedStyle(document.querySelector('#mbody [data-act="prest"]')).backgroundImage, dis: document.querySelector('#mbody [data-act="prest"]').disabled }));
  check('painel abre do topo depois de rolar outro', sc.top === 0, JSON.stringify(sc));
  check('Aposentar desabilitado fica cinza (não roxo)', sc.dis && /228, 234, 237/.test(sc.bg), sc.bg);
  await p.evaluate(() => __pesca.openPanel('coins'));
  check('Sem Anúncios sem "mesmo limite diário"', await p.evaluate(() => !/mesmo limite/.test(document.getElementById('mbody').textContent)));
  await p.evaluate(() => __pesca.openPanel('gift'));
  check('web: bônus diário avisa que os vídeos estão em modo teste', await p.evaluate(() => /vídeos estão em modo teste/.test(document.getElementById('mbody').textContent)));
  const { readFileSync } = await import('node:fs');
  check('nenhuma marca real nos textos do jogo (WhatsApp)', !/whatsapp/i.test(readFileSync('src/game.js', 'utf8')));
});
// Tribunal 2026-12-23, Lote N: trava de 500 ms na escolha de salvar a pescaria e Ajustes > Licenças
await run('salvar a pescaria: trava de 500 ms', v1, async p => {
  const r = await p.evaluate(() => { const P = __pesca, G = P.G; document.getElementById('splash').style.display = 'none'; P.closePanel(); P.startCast(); G.shields = 0; G.hearts = 1;
    for (let i = 0; i < 3; i++) G.caught.push({ def: P.FISH.lambari, val: 10, gold: false }); P.shock({ kind: 'cut', x: G.hx, y: G.hy }); // o choque derruba 1 dos 3
    const o = { rev: G.rev, vis: document.getElementById('rev').style.display }; document.getElementById('revyes').click(); document.getElementById('revno').click();
    o.depois = document.getElementById('rev').style.display; o.ad = document.getElementById('ad').style.display; o.ph = G.phase; return o; });
  check('toques nos primeiros 500 ms são ignorados (Ver vídeo e Desistir)', r.rev > 0 && r.vis === 'flex' && r.depois === 'flex' && r.ad !== 'flex' && r.ph !== 'idle', JSON.stringify(r));
  await p.waitForTimeout(550);
  const b = await p.evaluate(() => { document.getElementById('revyes').click(); return { rev: document.getElementById('rev').style.display, ad: document.getElementById('ad').style.display }; });
  check('depois de 500 ms, Ver vídeo e salvar funciona', b.rev === 'none' && b.ad === 'flex', JSON.stringify(b));
});
await run('Ajustes > Licenças', v1, async p => {
  await p.evaluate(() => { document.getElementById('splash').style.display = 'none'; __pesca.openPanel('config'); });
  check('web: sem "Revisar anúncios" (sem anúncios reais)', await p.evaluate(() => !document.querySelector('#mbody [data-act="adpriv"]')));
  await p.evaluate(() => document.querySelector('#mbody [data-act="lic"]').click());
  const t = await p.evaluate(() => ({ panel: __pesca.panel, title: document.getElementById('mtitle').textContent, txt: document.getElementById('mbody').textContent, top: document.getElementById('mbody').scrollTop }));
  const tem = ['Fredoka', 'The Fredoka Project Authors', 'Lilita One', 'Juan Montoreano', 'Reserved Font Name', 'SIL Open Font License 1.1', 'SIL OPEN FONT LICENSE Version 1.1', 'Drifty Co.', '2020-present Ionic', 'Capacitor Community', 'Jean-Christophe HOELT', 'MIT License', 'Permission is hereby granted', 'PERMISSION & CONDITIONS'];
  check('Licenças: OFL 1.1 das 2 fontes e MIT do Capacitor e dos plugins, com os avisos de copyright', t.panel === 'licencas' && t.title === 'Licenças' && t.top === 0 && tem.every(x => t.txt.includes(x)), tem.filter(x => !t.txt.includes(x)).join(', '));
});
{ // trava de release (AR-I1)
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
  const rc = (...a) => spawnSync(process.execPath, ['tools/release-check.mjs', ...a], { encoding: 'utf8' });
  const r1 = rc(), r2 = rc('--allow-test');
  check('release:check: recusa o projeto em modo teste', r1.status === 1 && /LIVE\.ads/.test(r1.stdout) && /ADMOB\.testing/.test(r1.stdout) && /3940256099942544/.test(r1.stdout) && /PRIVACY_URL/.test(r1.stdout) && !/appId/.test(r1.stdout) && /interstitialId/.test(r1.stdout), r1.stdout);
  check('release:check --allow-test: só avisa', r2.status === 0, r2.stdout);
  const d = mkdtempSync((await import('node:os')).tmpdir() + '/pesca-rc-'); mkdirSync(d + '/src', { recursive: true });
  writeFileSync(d + '/src/platform.ts', readFileSync('src/platform.ts', 'utf8').replace(/ads: false, iap: false/, 'ads: true, iap: true').replace("ca-app-pub-3940256099942544/5224354917", 'ca-app-pub-1111111111111111/2222222222').replace("ca-app-pub-3940256099942544/1033173712", 'ca-app-pub-1111111111111111/3333333333').replace('testing: true,', 'testing: false,'));
  writeFileSync(d + '/src/game.js', readFileSync('src/game.js', 'utf8').replace("PRIVACY_URL=''", "PRIVACY_URL='https://exemplo.invalid/privacidade.html'"));
  const config = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
  check('nome e identificador do app', config.appId === 'com.lambarijogos.pesca' && config.appName === 'Desce Anzol');
  writeFileSync(d + '/capacitor.config.json', JSON.stringify({ ...config, appId: 'com.pescaarcade.app' }));
  const antigo = rc('--root', d);
  check('release:check: recusa o identificador provisório', antigo.status === 1 && /appId/.test(antigo.stdout));
  writeFileSync(d + '/capacitor.config.json', JSON.stringify({ appId: 'br.exemplo.pesca', server: { androidScheme: 'https', hostname: 'localhost' } }));
  mkdirSync(d + '/android/app/src/main', { recursive: true });
  writeFileSync(d + '/android/app/build.gradle', readFileSync('android/app/build.gradle','utf8').replace(config.appId,'br.exemplo.pesca').replace(config.appId,'br.exemplo.pesca'));
  writeFileSync(d + '/android/variables.gradle', readFileSync('android/variables.gradle'));
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
  const file = d + '/android/app/src/main/AndroidManifest.xml';
  writeFileSync(file, manifest);
  check('o ID de teste no manifesto bloqueia a loja', rc('--root', d).status === 1);
  writeFileSync(file, manifest.replace('3940256099942544','1111111111111111'));
  const r3 = rc('--root', d);
  check('release:check: passa com tudo configurado', r3.status === 0, r3.stdout);
  // Lote N: sem o "server" fixo o save do APK pode mudar de origem; reprova até o build interno de teste
  check('capacitor.config.json do projeto tem o server fixo (https://localhost)', (() => { const c = JSON.parse(readFileSync('capacitor.config.json', 'utf8')); return c.server && c.server.androidScheme === 'https' && c.server.hostname === 'localhost'; })());
  writeFileSync(d + '/capacitor.config.json', JSON.stringify({ appId: 'br.exemplo.pesca' }));
  const r4 = rc('--root', d), r5 = rc('--root', d, '--allow-test');
  check('release:check: vermelho sem o server, também com --allow-test', r4.status === 1 && r5.status === 1 && /server/.test(r4.stdout) && /server/.test(r5.stdout), r4.stdout + r5.stdout);
  writeFileSync(d + '/capacitor.config.json', JSON.stringify({ appId: 'br.exemplo.pesca', server: { androidScheme: 'http', hostname: 'localhost' } }));
  check('release:check: vermelho com androidScheme http', rc('--root', d).status === 1);
}
{ const { browser, ctx, page: a, errors } = await open(srv.url, { storage: v1 });
  try {
    const b = await ctx.newPage(); await b.goto(srv.url); await b.waitForFunction(() => !!window.__pesca); await a.waitForTimeout(300);
    check('duas abas: a antiga mostra o aviso', await a.evaluate(() => document.getElementById('tabs').style.display === 'flex'));
    await a.evaluate(() => { __pesca.S.coins = 1; __pesca.save(); });
    check('duas abas: a antiga para de salvar', await a.evaluate(() => JSON.parse(localStorage.getItem('pesca-arcade-v1')).coins > 1));
    await b.evaluate(() => { __pesca.S.coins = 4242; __pesca.save(); });
    check('duas abas: a nova continua salvando', await a.evaluate(() => JSON.parse(localStorage.getItem('pesca-arcade-v1')).coins === 4242));
    await a.evaluate(() => document.getElementById('tabs').click()); await a.waitForFunction(() => !!window.__pesca); await b.waitForTimeout(400);
    check('duas abas: tocar no aviso assume o jogo nesta aba', await a.evaluate(() => document.getElementById('tabs').style.display !== 'flex' && Math.floor(__pesca.S.coins) >= 4242) && await b.evaluate(() => document.getElementById('tabs').style.display === 'flex'));
  } catch (e) { check('duas abas (exceção)', false, e.message); }
  check('duas abas: sem erros de console', errors.length === 0, errors.join(' | ')); await browser.close(); }
srv.close();
console.log(fail ? `\n${fail} FALHA(S)` : '\nTodos os testes de robustez passaram.');
process.exit(fail ? 1 : 0);
