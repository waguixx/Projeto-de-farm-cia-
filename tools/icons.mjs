// Gera os ícones do app (PWA e loja) e as imagens de divulgação com a própria arte do jogo.
// Uso: npm run build && npm run icons   (depois rode npm run build de novo para o dist/ levar os arquivos novos)
//   public/icons/icon-512.png, icon-192.png, maskable-512.png  -> PWA (manifest)
//   public/og-image.jpg (1200x630, JPEG < 300 KB)                -> prévia do link no WhatsApp/redes (og:image)
//   docs/loja/play-store-512.png (512x512, quadrado, sem cantos) -> ícone da ficha da Play Store
//   docs/loja/destaque-1024x500.jpg (sem transparência)          -> "Gráfico de recursos" da Play Store
// O peixe é desenhado com os sprites em resolução alta (__pesca.fishRes), sem ampliar bitmap: fica nítido.
import { writeFile, mkdir } from 'node:fs/promises';
import { serve, open } from './lib.mjs';
const srv = await serve('dist');
const { browser, page } = await open(srv.url, { storage: '', dsf: 1 });
await mkdir('public/icons', { recursive: true });
await mkdir('docs/loja', { recursive: true });
await page.evaluate(async () => {
  document.getElementById('splash').style.display = 'none';
  await Promise.all(['104px "Lilita One"', '600 34px Fredoka', '500 30px Fredoka'].map(f => document.fonts.load(f)));
});
const save = async (file, url) => { await writeFile(file, Buffer.from(url.split(',')[1], 'base64')); console.log('gerado', file); };

// ---------- Ícones ----------
// rounded: cantos arredondados (só nos ícones "any" do PWA). A Play Store e o maskable recebem o quadrado inteiro,
// porque a loja/o Android já aplicam a máscara (senão sai canto duplo).
for (const [file, size, pad, rounded] of [
  ['public/icons/icon-512.png', 512, 0, true], ['public/icons/icon-192.png', 192, 0, true],
  ['public/icons/maskable-512.png', 512, .12, false], ['docs/loja/play-store-512.png', 512, 0, false],
]) {
  const url = await page.evaluate(({ size, pad, rounded }) => {
    const p = __pesca, cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), S = size / 512; c.scale(S, S);
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    if (rounded) { rr(0, 0, 512, 512, 112); c.clip(); }
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#5fe0f0'); g.addColorStop(.45, '#1a9fd0'); g.addColorStop(1, '#06305a'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    // Visual V3: raios de luz saindo do canto de cima (a superfície), em leque, mais fortes em cima e sumindo no fundo
    { const ray = c.createLinearGradient(0, 0, 0, 512); ray.addColorStop(0, 'rgba(255,255,240,.42)'); ray.addColorStop(.55, 'rgba(255,255,240,.12)'); ray.addColorStop(1, 'rgba(255,255,240,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = ray; const ox = 330, oy = -90;
      for (const [a, w] of [[-.62, .07], [-.42, .1], [-.2, .06], [.02, .12], [.24, .07], [.44, .09], [.66, .05]]) { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.sin(a - w) * 900, oy + Math.cos(a - w) * 900); c.lineTo(ox + Math.sin(a + w) * 900, oy + Math.cos(a + w) * 900); c.closePath(); c.fill(); }
      c.restore();
      const vg = c.createRadialGradient(256, 230, 120, 256, 256, 380); vg.addColorStop(0, 'rgba(2,20,45,0)'); vg.addColorStop(1, 'rgba(2,20,45,.45)'); c.fillStyle = vg; c.fillRect(0, 0, 512, 512); }
    const k = 1 - pad * 2; c.translate(256, 256); c.scale(k, k); c.translate(-256, -256);
    const halo = c.createRadialGradient(256, 290, 20, 256, 290, 250); halo.addColorStop(0, 'rgba(255,240,170,.75)'); halo.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = halo; c.fillRect(0, 0, 512, 512);
    // linha e anzol
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(372, -20); c.lineTo(372, 150); c.stroke();
    c.strokeStyle = '#0b3a4a'; c.lineWidth = 30; c.beginPath(); c.moveTo(372, 150); c.lineTo(372, 205); c.arc(340, 205, 32, 0, Math.PI * .95); c.stroke();
    c.strokeStyle = '#eef3f6'; c.lineWidth = 16; c.beginPath(); c.moveTo(372, 150); c.lineTo(372, 205); c.arc(340, 205, 32, 0, Math.PI * .95); c.stroke();
    c.fillStyle = '#e53935'; c.strokeStyle = '#0b3a4a'; c.lineWidth = 6; c.beginPath(); c.arc(372, 146, 17, 0, 7); c.fill(); c.stroke();
    // peixe dourado do jogo: sprite gerado já na resolução final (escala 7,4 x tamanho do ícone)
    const FS = 7.4; p.fishRes = Math.ceil(FS * S * k * 1.5);
    const def = p.SCENES[0].fish.find(f => f.id === 'tucunare');
    // Visual V3: o peixe vai para uma camada própria (contorno único: o do próprio sprite; a luz de borda deslocada saiu porque
    // duplicava o contorno na barbatana e no rabo) e o anzol volta por cima do brilho dele.
    const M = c.getTransform(), off = () => { const o = document.createElement('canvas'); o.width = o.height = size; return o; };
    const fc = off(), fx = fc.getContext('2d'); fx.setTransform(M); fx.translate(236, 322); fx.rotate(-.32); fx.scale(FS, FS); p.drawFish(fx, def, true, .35, false);
    // silhueta sem o brilho do dourado (o brilho é semitransparente e viraria uma faixa clara em volta)
    const sc = off(), sx = sc.getContext('2d'); sx.setTransform(M); sx.translate(236, 322); sx.rotate(-.32); sx.scale(FS, FS); p.drawFish(sx, def, false, .35, false);
    { const d = sx.getImageData(0, 0, size, size), D = d.data; for (let i = 3; i < D.length; i += 4) D[i] = D[i] > 230 ? 255 : 0; sx.putImageData(d, 0, 0); } // só o corpo opaco
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fc, 0, 0);
    // o anzol volta por cima do brilho do peixe (só onde o corpo opaco não o cobre), para não sair esmaecido
    const hk = off(), hx = hk.getContext('2d'); hx.setTransform(M); hx.lineCap = 'round';
    for (const [col, lw] of [['#0b3a4a', 30], ['#eef3f6', 16]]) { hx.strokeStyle = col; hx.lineWidth = lw; hx.beginPath(); hx.moveTo(372, 150); hx.lineTo(372, 205); hx.arc(340, 205, 32, 0, Math.PI * .95); hx.stroke(); }
    hx.fillStyle = '#e53935'; hx.strokeStyle = '#0b3a4a'; hx.lineWidth = 6; hx.beginPath(); hx.arc(372, 146, 17, 0, 7); hx.fill(); hx.stroke();
    hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalCompositeOperation = 'destination-out'; hx.drawImage(sc, 0, 0); c.drawImage(hk, 0, 0); c.restore();
    c.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y, r] of [[86, 150, 16], [120, 104, 9], [430, 380, 13], [405, 430, 7], [70, 420, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    return cv.toDataURL('image/png');
  }, { size, pad, rounded });
  await save(file, url);
}

// ---------- Divulgação: og-image (1200x630) e destaque da Play Store (1024x500) ----------
// À esquerda o logo e o convite; à direita o próprio cartão de compartilhar do jogo (drawCard), inclinado.
// O destaque da Play Store não fala em "grátis" nem em navegador (regras de metadados da loja; quem vê já está na loja).
const OG = ['Jogo de pesca grátis', '4 mares · 32 peixes · chefões', 'Jogue no navegador', 'sem instalar · funciona offline'];
const LOJA = ['Fisgue, desvie e encare chefões', '4 mares · 32 peixes', 'Pesca do Dia', 'o mesmo mar para todos, todo dia'];
for (const [file, W, H, type, L] of [['public/og-image.jpg', 1200, 630, 'image/jpeg', OG], ['docs/loja/destaque-1024x500.jpg', 1024, 500, 'image/jpeg', LOJA]]) {
  const url = await page.evaluate(({ W, H, type, L }) => {
    const p = __pesca, FONT = '"Lilita One",Fredoka,system-ui,sans-serif';
    p.fishRes = 12;
    const sc = p.SCENES[1], def = p.FISH.atum || p.SCENES[1].fish[3];
    const card = p.drawCard({
      title: 'PESCA DO DIA', big: '12.340', bigLabel: 'moedas no Mar · mesmo mar para todos hoje', gold: false,
      footer: 'Consegue me passar?', url: '', sky: sc.sky, water: ['#3fb2e4', sc.water[1]],
      stats: [['212 m', 'mais fundo'], ['x14', 'maior combo'], ['1.580', 'peixes'], ['3', 'chefões']],
      hero: c => { const k = Math.min(500 / (def.w * 1.5), 250 / (def.h * 1.1)); c.scale(k, k); p.drawFish(c, def, false, .4, false); },
    });
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), u = H / 630;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fe0f0'); g.addColorStop(.5, '#1a8fc4'); g.addColorStop(1, '#04203f'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .12; c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const x = i * 220 - 60; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 90, 0); c.lineTo(x - 200, H); c.lineTo(x - 360, H); c.closePath(); c.fill(); } c.restore();
    c.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 18; i++) { const r = (4 + (i * 37) % 12) * u; c.beginPath(); c.arc((i * 271 + 40) % W, (i * 389 + 60) % H, r, 0, 7); c.fill(); }
    // cartão do jogo à direita
    const ch = H * .9, cw = ch * card.width / card.height, cx = W - cw / 2 - 40 * u, cy = H / 2 + 6 * u;
    c.save(); c.translate(cx, cy); c.rotate(.06); c.shadowColor = 'rgba(0,20,40,.45)'; c.shadowBlur = 30 * u; c.shadowOffsetY = 12 * u;
    c.fillStyle = '#fff'; c.fillRect(-cw / 2 - 8 * u, -ch / 2 - 8 * u, cw + 16 * u, ch + 16 * u); c.shadowColor = 'transparent';
    c.drawImage(card, -cw / 2, -ch / 2, cw, ch); c.restore();
    // texto à esquerda
    const left = W - cw - 80 * u, mx = left / 2 + 10 * u;
    const txt = (s, y, size, fill, stroke, sw, font = FONT) => { c.font = `${size}px ${font}`; let fs = size; const mw = left - 40 * u; const w0 = c.measureText(s).width; if (w0 > mw) { fs = Math.floor(size * mw / w0); c.font = `${fs}px ${font}`; } c.textAlign = 'center'; c.lineJoin = 'round'; if (stroke) { c.lineWidth = sw * fs / size; c.strokeStyle = stroke; c.strokeText(s, mx, y); } c.fillStyle = fill; c.fillText(s, mx, y); };
    txt('PESCA', 150 * u, 120 * u, '#fff', '#06283a', 20 * u);
    txt('ARCADE', 262 * u, 132 * u, '#ffd23f', '#6a3500', 20 * u);
    txt(L[0], 352 * u, 50 * u, '#fff', '#06283a', 10 * u);
    txt(L[1], 418 * u, 38 * u, '#d9f3ff', '#06283a', 8 * u);
    const by = 470 * u, bh = 78 * u, bw = Math.min(left - 60 * u, 460 * u); c.fillStyle = '#ffd23f'; c.strokeStyle = '#fff'; c.lineWidth = 6 * u;
    c.beginPath(); c.roundRect(mx - bw / 2, by, bw, bh, bh / 2); c.fill(); c.stroke();
    c.font = `${34 * u}px ${FONT}`; let bs = 34 * u; const tw = c.measureText(L[2]).width; if (tw > bw - 40 * u) bs = bs * (bw - 40 * u) / tw;
    c.font = `${bs}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#5a2d00'; c.fillText(L[2], mx, by + bh / 2 + bs * .36);
    txt(L[3], 600 * u, 28 * u, '#fff', '#06283a', 7 * u, '600 ' + FONT.split(',').slice(1).join(','));
    return type === 'image/jpeg' ? cv.toDataURL(type, .88) : cv.toDataURL(type);
  }, { W, H, type, L });
  await save(file, url);
}
await browser.close(); srv.close();
