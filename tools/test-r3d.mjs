// GPU de teste. A fluidez no aparelho é medida pelo painel do build interno.
import { serve, open } from './lib.mjs';
import { strict as assert } from 'node:assert';
const srv = await serve(process.argv[2] || 'dist');
const check = (msg, value) => { assert.ok(value, msg); console.log('ok   ', msg); };
const storage = { coins: 28172, casts: 24, tut: true, tut2: true, rule2: true, mute: true, starterSeen: true, up: { rod: 10 } };
const { page, browser, errors } = await open(srv.url, {
  storage, init: [() => { window.__simMode = true; window.origRand = Math.random; }]
});
const play = () => page.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); });
const toggle = () => page.evaluate(() => { __pesca.openPanel('config'); document.querySelector('[data-k="r3d"]').click(); __pesca.closePanel(); });
const wait3 = () => page.waitForFunction(() => __pesca.r3dOn, null, { timeout: 6000 });
try {
  check('save anterior abre em auto, tela inicial sem contexto 3D', await page.evaluate(() => __pesca.S.cfg.r3d === 'auto' && !document.querySelector('#gl3')));
  await play(); await wait3();
  check('um contexto ativo e antialias', await page.evaluate(() => !__pesca.waterCtx && __pesca.r3d.diag().aa && document.querySelectorAll('#gl3').length === 1));
  const rows = await page.evaluate(() => {
    const p = __pesca, g = p.G, rows = [];
    for (let i=0; i<4; i++) {
      p.S.scene=i; p.genEnts();
      Object.assign(g,{phase:'idle', camY:-210, hx:180, hy:0}); p.draw();
      const surface=p.r3d.info.calls;
      p.startCast();
      Object.assign(g,{phase:'down',hx:70+i*62,hy:800+700*i,camY:453+700*i,punch:0,shake:0});
      p.draw();
      const [x,y]=p.r3d.project(g.hx,g.hy,0), k=innerWidth/p.W;
      rows.push({surface, calls:p.r3d.info.calls, triangles:p.r3d.info.tris, delta:Math.max(Math.abs(x-g.hx*k),Math.abs(y-(g.hy-g.camY)*k))});
    }
    return rows;
  });
  console.log('Mares',rows);
  check('projeção 1:1 do anzol nos quatro mares', rows.every(r=>r.delta<.01 && r.calls>0));
  check('gerador da pesca intacto durante importação e quadros',await page.evaluate(()=>origRand===Math.random));
  await page.evaluate(()=>{__pesca.G.phase='idle';__pesca.S.scene=0;__pesca.draw();});
  await toggle();
  check('desliga, libera o canvas e grava a escolha', await page.evaluate(()=>!__pesca.r3d&&!document.querySelector('#gl3')&&JSON.parse(localStorage.getItem('pesca-arcade-v1')).cfg.r3d==='off'));
  await page.reload(); await play();
  check('opção 2D persiste ao reabrir',await page.evaluate(()=>!__pesca.r3dOn&&__pesca.S.cfg.r3d==='off'));
  await toggle(); await wait3();
  await page.evaluate(()=>{__pesca.startCast(); __pesca.r3d.forceLose();});
  await page.waitForFunction(()=>!__pesca.r3dOn);
  check('perda de contexto conserva o lance, volta a desenhar em 2D',await page.evaluate(()=>{__pesca.draw();return !document.querySelector('#gl3')&&__pesca.G.phase==='down'&&__pesca.S.coins>=28172;}));
  await page.reload(); await play();
  check('a falha nesta GPU evita repetir a queda',await page.evaluate(()=>!!__pesca.r3Error&&!__pesca.r3dOn));
  await toggle(); await wait3();
  check('Ajustes recupera o 3D sem alterar o progresso',await page.evaluate(()=>__pesca.S.coins>=28172&&__pesca.r3dOn));
  check('3D sem erros de console '+errors.join(' '),!errors.length);
} finally { await browser.close(); srv.close(); }
