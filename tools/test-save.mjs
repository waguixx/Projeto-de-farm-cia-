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
  await p.evaluate(() => __pesca.openPanel('gift')); await forcar(p, 'chestad'); await p.waitForTimeout(3600);
  check('7º vídeo do dia sem Sem Anúncios não paga', await p.evaluate(c => __pesca.S.coins - c < 100 && document.getElementById('ad').style.display !== 'flex', c0));
  await p.evaluate(() => { __pesca.S.adbag = { d: '2020-1-1', n: 6 }; __pesca.openPanel('gift'); });
  check('dia novo: bolsa volta a 6', await p.evaluate(() => __pesca.adLeft() === 6 && /Vídeo: abrir já \(6 hoje\)/.test(document.getElementById('mbody').innerHTML)));
  await forcar(p, 'chestad'); await p.waitForTimeout(3600);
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
  await p.waitForTimeout(600);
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
// Lote 4: guarda de FPS só na sessão (ENG-8) e lowfx antes do WebGL (ENG-7)
await run('lowfx=true de save antigo', { ...v1, cfg: { music: true, sfx: true, vib: true, lowfx: true } }, async p => {
  const r = await p.evaluate(() => ({ lowfx: __pesca.S.cfg.lowfx, ok: __pesca.waterOk, ctx: __pesca.waterCtx, gl: document.getElementById('gl').style.display }));
  check('lowfx=true: continua respeitado (sem shader e sem contexto WebGL criado)', r.lowfx === true && !r.ok && !r.ctx && r.gl === 'none', JSON.stringify(r));
  await p.evaluate(() => { __pesca.openPanel('config'); document.querySelector('[data-k="lowfx"]').click(); });
  await p.waitForTimeout(300);
  const q = await p.evaluate(() => ({ lowfx: __pesca.S.cfg.lowfx, ok: __pesca.waterOk }));
  check('lowfx: desligar em Ajustes liga a água de novo', q.lowfx === false && q.ok, JSON.stringify(q));
});
await run('guarda de FPS', v1, async p => {
  const ok0 = await p.evaluate(() => __pesca.waterOk);
  if (!ok0) { check('guarda de FPS: navegador de teste sem WebGL (pulado)', true); return; }
  const a = await p.evaluate(() => { const P = __pesca; for (let i = 0; i < 400; i++) P.fpsGuard(.5); return { auto: P.lowfxAuto, ok: P.waterOk }; });
  check('guarda: quadros >100 ms (aba voltando, anúncio) não contam', !a.auto && a.ok, JSON.stringify(a));
  const b = await p.evaluate(() => { const P = __pesca; for (let i = 0; i < 400; i++) P.fpsGuard(1 / 30); P.save(); return { auto: P.lowfxAuto, ok: P.waterOk, ctx: P.waterCtx, cfg: P.S.cfg.lowfx, salvo: JSON.parse(localStorage.getItem('pesca-arcade-v1')).cfg.lowfx }; });
  check('guarda: 30 fps contínuos desligam o shader só nesta sessão (não grava lowfx)', b.auto && !b.ok && !b.cfg && b.salvo === false, JSON.stringify(b));
  await p.waitForTimeout(200);
  check('guarda: ao desligar, o contexto WebGL é liberado', !(await p.evaluate(() => __pesca.waterCtx)));
  await p.reload(); await p.waitForFunction(() => !!window.__pesca);
  check('guarda: ao reabrir o jogo, a água volta', await p.evaluate(() => __pesca.waterOk && !__pesca.lowfxAuto && __pesca.S.cfg.lowfx === false));
});
await run('contexto WebGL perdido e devolvido', v1, async p => {
  const ok0 = await p.evaluate(() => __pesca.waterOk);
  if (!ok0) { check('contexto: navegador de teste sem WebGL (pulado)', true); return; }
  const r = await p.evaluate(() => new Promise(res => { const cv = document.getElementById('gl'), gl = cv.getContext('webgl'), ext = gl.getExtension('WEBGL_lose_context');
    __pesca.S.cfg.lowfx = true; cv.addEventListener('webglcontextlost', () => setTimeout(() => { ext.restoreContext(); setTimeout(() => res({ ok: __pesca.waterOk, vis: cv.style.display }), 300); }, 50), { once: true });
    window.dispatchEvent(new Event('resize')); }));
  check('contexto devolvido com lowfx ligado: a água não religa', !r.ok && r.vis === 'none', JSON.stringify(r));
});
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
