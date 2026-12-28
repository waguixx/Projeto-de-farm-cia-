// Apenas no build de teste. Nenhum dado sai do aparelho sem ação do jogador.
type Estado = {
  r3dOn?: boolean; r3d?: {diag(): {gpu: string}}; lowfxAuto: boolean; waterOk: boolean;
  G: {phase: string, reached: number}; PPM: number;
}
export function startTesteFps(p: Estado) {
  const box = document.createElement('div');
  box.id = 'tf';
  box.style.cssText = 'position:absolute;left:8px;bottom:calc(100px + var(--sab));z-index:4;max-width:80%;padding:5px;background:#031a29df;border-radius:6px;color:white;font:13px system-ui';
  box.innerHTML = '<output></output><button>Medir 60 s</button><button hidden>Copiar código</button>';
  const [start, copy] = box.querySelectorAll('button');
  const out = box.querySelector('output')!;
  for (const b of [start,copy]) b.style.cssText = 'color:white;background:#0c586c;border:1px solid #86d9d6;min-height:44px;padding:5px 10px;border-radius:4px';
  document.getElementById('app')!.append(box);
  const depths: number[] = [];
  const frames = new Float32Array(16384), counts = new Uint16Array(60);
  let began = 0, last = 0, n = 0, running = false, prev = '', code = '', guard = false;
  start.onclick = () => {
    began = last = n = 0; counts.fill(0); running = true; guard = false;
    copy.hidden = start.hidden = true; out.textContent = 'Medindo…';
  };
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(code); copy.textContent = 'Copiado'; }
    catch { window.prompt('Copie o código de teste', code); }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) {
      running = false; start.hidden = false; out.textContent = 'Medição interrompida. ';
    }
  });
  function tick(ts: number) {
    requestAnimationFrame(tick);
    const phase = p.G.phase;
    if (prev === 'down' && phase !== 'down' && depths.length < 10) depths.push(Math.round(p.G.reached / p.PPM));
    prev = phase;
    if (!running) return;
    if (!began) { began = last = ts; return; }
    const second = Math.floor((ts - began) / 1000);
    if (n < frames.length) frames[n++] = ts - last;
    last = ts;
    guard ||= p.lowfxAuto;
    if (second < 60) {
      if (++counts[second] === 1) out.textContent = 'Medindo ' + (second + 1) + '/60 s';
      return;
    }
    running = false;
    const sorted = frames.slice(0,n).sort(); counts.sort();
    const fps = (counts[29]+counts[30])/2, p95 = +sorted[Math.ceil(n*.95)-1].toFixed(1);
    const mode = p.r3dOn ? '3D' : p.waterOk ? '2D' : '2D leve';
    const gl = p.waterOk ? (document.getElementById('gl') as HTMLCanvasElement).getContext('webgl') : null;
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const gpu = p.r3d?.diag()?.gpu || (ext && gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || 'indisponível';
    code = JSON.stringify({fps, p95, guarda:guard, gpu, modo:mode, viradasM:depths});
    out.textContent = mode + ' · ' + fps + ' FPS · p95 ' + String(p95).replace('.',',') + ' ms ';
    copy.hidden = start.hidden = false; copy.textContent = 'Copiar código';
  }
  requestAnimationFrame(tick);
}
