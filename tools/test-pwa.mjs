// Verifica: (1) dist/index.html abre direto do disco (file://); (2) o PWA instala o service worker e abre sem internet.
import { resolve, join } from 'node:path';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { serve, open } from './lib.mjs';
let fail = 0; const check = (n, ok, x = '') => { console.log((ok ? 'ok   ' : 'FALHA') + ' ' + n + (x ? ' -> ' + x : '')); if (!ok) fail++; };
{ const sw = readFileSync('dist/sw.js', 'utf8'); const m = sw.match(/const CACHE = '([^']+)'/);
  check('sw.js: sem __BUILD__ sobrando (o build carimbou o cache)', !sw.includes('__BUILD__'));
  check('sw.js: nome do cache versionado', !!m && /^pesca-arcade-[0-9a-f]{10}$/.test(m[1]), m && m[1]); }
{ const { browser, page, errors } = await open('file://' + resolve('dist/index.html'), { storage: '' });
  await page.evaluate(() => { document.getElementById('play').click(); __pesca.closePanel(); __pesca.startCast(); }); await page.waitForTimeout(1200);
  check('file://: o jogo abre e dá para pescar', await page.evaluate(() => __pesca.G.hy > 20));
  const serios = errors.filter(e => !/manifest/i.test(e));
  check('file://: sem erros de console (fora o aviso do manifest, que só vale hospedado)', serios.length === 0, serios.join(' | '));
  await browser.close(); }
{ const srv = await serve('dist'); const { browser, ctx, page, errors } = await open(srv.url, { storage: '', sw: true });
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => !!navigator.serviceWorker.controller || true); await page.waitForTimeout(800);
  await page.reload(); await page.waitForFunction(() => !!window.__pesca && !!navigator.serviceWorker.controller);
  const man = await page.evaluate(async () => { const r = await fetch('./manifest.webmanifest'); const j = await r.json(); return j.icons.length + ' ícones, display ' + j.display; });
  check('manifest válido', /3 ícones, display standalone/.test(man), man);
  await ctx.setOffline(true); srv.close();
  await page.reload(); await page.waitForFunction(() => !!window.__pesca, null, { timeout: 8000 }).catch(() => {});
  check('offline: o jogo abre sem internet e sem servidor', await page.evaluate(() => !!window.__pesca).catch(() => false));
  const icon = await page.evaluate(() => fetch('./icons/icon-192.png').then(r => r.ok).catch(() => false));
  check('offline: ícones no cache', icon);
  check('PWA: sem erros de console', errors.length === 0, errors.join(' | '));
  await browser.close(); }
// Fluxo do chefe Android: dist hospedado numa subpasta, versão nova publicada por cima e depois offline.
{ const root = mkdtempSync(join(tmpdir(), 'pesca-pwa-')); const sub = join(root, 'jogo'); cpSync('dist', sub, { recursive: true });
  const srv = await serve(root); const url = srv.url + 'jogo/';
  const { browser, ctx, page, errors } = await open(url, { storage: '', sw: true });
  const keys = () => page.evaluate(() => caches.keys());
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForFunction(() => !!window.__pesca && !!navigator.serviceWorker.controller);
  const scope = await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.scope));
  check('subpasta: service worker com escopo na subpasta', scope === url, scope);
  const v1 = (readFileSync(join(sub, 'sw.js'), 'utf8').match(/const CACHE = '([^']+)'/) || [])[1];
  const k1 = await keys(); check('subpasta: cache da versão 1 criado', k1.includes(v1) && !k1.some(k => k.includes('__BUILD__')), k1.join(','));
  // versão nova por cima: outro index.html e outro carimbo no sw.js
  const v2 = 'pesca-arcade-teste00002';
  writeFileSync(join(sub, 'index.html'), readFileSync(join(sub, 'index.html'), 'utf8').replace('</body>', '<i id="versao-nova" hidden></i></body>'));
  writeFileSync(join(sub, 'sw.js'), readFileSync(join(sub, 'sw.js'), 'utf8').replace(v1, v2));
  await page.reload(); await page.waitForFunction(() => !!window.__pesca);
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
  const trocou = await page.waitForFunction(v => caches.keys().then(k => k.length === 1 && k[0] === v), v2, { timeout: 8000 }).then(() => true).catch(() => false);
  // Obs.: o SW antigo ainda pode regravar a página no cache velho logo depois (put assíncrono do recarregamento);
  // esse resto é apagado na ativação da versão seguinte. Aqui vale o que a ativação faz.
  check('versão nova: ativação troca o cache e apaga o antigo', trocou, trocou ? '' : (await keys()).join(','));
  await ctx.setOffline(true); srv.close();
  await page.reload(); await page.waitForFunction(() => !!window.__pesca, null, { timeout: 8000 }).catch(() => {});
  check('versão nova offline: abre sem internet já na versão nova', await page.evaluate(() => !!window.__pesca && !!document.getElementById('versao-nova')).catch(() => false));
  check('subpasta: sem erros de console', errors.length === 0, errors.join(' | '));
  await browser.close(); rmSync(root, { recursive: true, force: true }); }
console.log(fail ? `\n${fail} FALHA(S)` : '\nPWA e arquivo local: tudo certo.'); process.exit(fail ? 1 : 0);
