// Robô jogador: joga o jogo REAL (mesmo código de update, colisão, geração de peixes e loja)
// com o tempo acelerado, para medir o ritmo da economia.
// Uso: npm run build && npm run sim [-- --perfil=casual|medio|bom|passivo|mergulhador] [--dias=12] [--anuncios] [--dump=descidas.json]
import { serve, open } from './lib.mjs';
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k)); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
// passivo: só toca e espera (nunca arrasta; só mexe o dedo no tutorial, que exige).
// mergulhador: desvia dos peixes na descida até o fundo, ataca o chefão e pesca na subida.
const PERFIS = { casual: { lat: 260, erro: 26, toques: 5.5, pausa: 5 }, medio: { lat: 340, erro: 16, toques: 6.5, pausa: 4 }, bom: { lat: 460, erro: 8, toques: 8, pausa: 3 },
  passivo: { lat: 260, erro: 26, toques: 5.5, pausa: 5, passivo: true }, mergulhador: { lat: 340, erro: 16, toques: 6.5, pausa: 4, mergulha: true } };
const perfil = arg('perfil', 'medio'), dias = +arg('dias', 14), ads = !!arg('anuncios', false), seeds = +arg('seeds', 3);
const custos = arg('custos', '') ? String(arg('custos')).split(',').map(Number) : null, offEff = +arg('off', -1), quiet = !!arg('quiet', false);
const evento = String(arg('evento', ''));
const srv = await serve('dist');

async function jogar(seed, start = null, opt = {}) {
  const { browser, page, errors } = await open(srv.url, { storage: start || '' , dsf: 1 });
  const res = await page.evaluate(({ cfg, seed, dias, ads, opt, custos, offEff, evento }) => {
    const p = __pesca, G = p.G; window.__simMode = true; window.__event = evento; // sem evento semanal por padrão, para o resultado não depender do dia em que o teste roda
    if (custos) custos.forEach((c, i) => { p.SCENES[i + 1].cost = c; });
    const OFF = offEff >= 0 ? offEff : (p.ECO ? p.ECO.offEff : 1), OFFH = p.ECO ? p.ECO.offHours : 4;
    let sd = seed >>> 0; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    Math.random = rnd; // sorteios do jogo passam a ser reproduzíveis
    document.getElementById('splash').style.display = 'none';
    p.S.mute = true; if (ads) p.S.noads = true;
    const DT = 1 / 60; let T = 0, activeT = 0; const log = [], marks = {};
    const idle = sec => { p.S.coins += p.rate() * sec; p.S.earned += p.rate() * sec; T += sec; activeT += sec; };
    const closeUi = () => { p.closeResult(); p.closePanel(); };
    let noise = 0, noiseT = 0; const descidas = [];
    // mesma regra do jogo para "pode morder agora" (o jogo expõe canBite; sem ela, a regra antiga)
    const canBite = () => p.canBite ? p.canBite() : G.caught.length < p.cap();
    // "pode ser roubado agora" (o jogo expõe robbable; sem ela, a regra antiga: qualquer captura no anzol)
    const robbable = () => p.robbable ? p.robbable() : G.caught.length > 0;
    function cast() {
      closeUi(); const st0 = { ...p.S.stats }, rod = p.S.up.rod, sc = p.SCENES[p.S.scene], eleg = G.mode !== 'daily' && p.depthMax() >= sc.leg.min + 5;
      const dry0 = p.S.legDry || 0; p.startCast(); if (G.phase === 'idle') return 0; const L0 = G.ents.find(e => e.legend && !e.dead), legY = L0 ? Math.round(L0.y / 20) : -1; let steps = 0, tapAcc = 0, lag = 0, react = 0, downSteps = 0;
      // bruto e perdido: diferença de identidade de G.caught entre um passo e o seguinte
      let prev = G.caught.slice(), bruto = 0, perdido = 0;
      const diff = () => { const cur = G.caught, a = new Set(prev), b = new Set(cur); for (const f of cur) if (!a.has(f)) bruto += f.val || 0; for (const f of prev) if (!b.has(f)) perdido += f.val || 0; prev = cur.slice(); };
      while (G.phase !== 'idle' && steps < 60 * 400) {
        diff(); steps++; if (G.phase === 'down') downSteps++;
        if (G.rev > 0) { if (ads) document.getElementById('revyes').click(); else document.getElementById('revno').click(); continue; }
        if (G.duel) { const d = G.duel; // cada chefão pede uma habilidade diferente; o robô erra de vez em quando, como gente
          if (d.k === 'mash' || (d.k === 'stopgo' && (d.ph === 'go' || (lag -= DT) > 0))) { if (d.ph === 'go') lag = 0.22; tapAcc += DT * cfg.toques * (0.85 + rnd() * 0.3); while (tapAcc >= 1 && G.duel) { tapAcc--; p.duelTap(); } }
          else if (d.k === 'timing') { if (Math.abs(d.m - d.z) < d.hw * 0.75) { if (rnd() < 0.22) p.duelTap(); } else if (rnd() < 0.003 * (10 - cfg.toques)) p.duelTap(); }
          else if (d.k === 'sides' && d.gap <= 0) { react += DT; if (react > 0.42 + cfg.erro / 100) { react = 0; p.duelTap(rnd() < 0.88 ? (d.side < 0 ? 0 : p.W) : (d.side < 0 ? p.W : 0)); } }
          p.update(DT); continue; }
        // decide para onde levar o anzol
        const dir = G.phase === 'down' ? 1 : -1, full = !canBite(); let best = null, bs = -1e9, dodge = 0;
        for (const e of G.ents) {
          if (e.dead) continue; const dy = (e.y - G.hy) * dir, dx = e.x - G.hx;
          if (cfg.mergulha && dir > 0 && e.kind === 'fish') { // mergulhador: na descida só quer o chefão; os outros peixes ele evita
            if (e.legend) { best = e; bs = 1e9; } else if (!dodge && dy > -20 && dy < 110 && Math.abs(dx) < 55) dodge = dx >= 0 ? -1 : 1;
            continue; }
          if (e.kind === 'cut' && !(e.cool > 0) && dy > -30 && dy < 95 && Math.abs(dx) < 52) dodge = dx >= 0 ? -1 : 1;
          else if (e.kind === 'steal' && !e.fed && robbable() && dy > -30 && dy < 70 && Math.abs(dx) < 60) dodge = dodge || (dx >= 0 ? -1 : 1);
          else if (e.kind === 'fish' && (e.legend || !full) && dy > 8  /* o chefão pode ser pego mesmo com a descida cheia (2/2), como no jogo */ && dy < 260) { const sc = (e.val || 1) / (1 + dy / 60) / (1 + Math.abs(dx) / 90) * (e.legend ? 0.6 : 1); if (sc > bs) { bs = sc; best = e; } }
        }
        noiseT -= DT; if (noiseT <= 0) { noiseT = 0.35 + rnd() * 0.4; noise = (rnd() - 0.5) * 2 * cfg.erro; }
        let tx = G.hx; if (cfg.passivo) tx = G.hx; else if (dodge) tx = G.hx + dodge * 80; else if (best) tx = best.x + noise;
        if (G.tutPause) tx = G.hx + 90;
        if (G.stun <= 0) { const d = tx - G.hx, m = cfg.lat * DT; G.hx += Math.max(-m, Math.min(m, d)); G.hx = Math.max(26, Math.min(p.W - 26, G.hx)); }
        p.update(DT);
      }
      diff(); T += steps * DT; activeT += steps * DT;
      { const s1 = p.S.stats; descidas.push({ dia: day, rod, eleg, dry0, legY, prof: G.reached / 20, seg: steps * DT, segDesc: downSteps * DT, bruto, perdido, duelo: (s1.bosses + s1.bossFail) - (st0.bosses + st0.bossFail), choques: s1.shocks - st0.shocks, roubos: s1.stolen - st0.stolen, cortes: s1.cuts - st0.cuts }); }
      const d = document.getElementById('resdbl'); if (ads && p.resOn && d && d.style.display !== 'none') { d.click(); idle(20); }
      closeUi(); return steps * DT;
    }
    function shop() {
      const S = p.S; let bought = 0;
      for (let guard = 0; guard < 200; guard++) {
        const nx = S.unlocked.indexOf(false);
        if (nx > 0 && S.coins >= p.SCENES[nx].cost) { S.coins -= p.SCENES[nx].cost; S.unlocked[nx] = true; S.scene = nx; G.mode = null; p.genEnts(); marks[p.SCENES[nx].id] = { min: activeT / 60, dia: day, casts: S.casts }; bought++; continue; }
        const seaCost = nx > 0 ? p.SCENES[nx].cost : Infinity, saving = S.coins >= seaCost * 0.4;
        let pick = null, pc = Infinity;
        for (const u of p.UPS) { const l = S.up[u.k]; if (l >= u.max) continue; if (u.k === 'motor' && !S.up.boat) continue; const c = p.cost(u); if (c > S.coins) continue; if (saving && c > S.coins * 0.06) continue; if (c > seaCost * 0.12) continue; // quem vê a meta do próximo mar para de gastar em melhoria cara
          // jogador comum: compra o mais barato, com leve preferência pelo que rende mais (anzol e vara)
          const w = c * (u.k === 'hook' ? 0.5 : u.k === 'rod' ? 0.7 : u.k === 'boat' ? 0.8 : 1); if (w < pc) { pc = w; pick = u; } }
        if (!pick) break; S.coins -= p.cost(pick); S.up[pick.k]++; bought++;
      }
      if (bought) { if (G.phase === 'idle') p.genEnts(); idle(1.2 * Math.min(bought, 4)); }
    }
    let day = 1; const perDay = [];
    const sessao = min => { const end = activeT + min * 60; while (activeT < end) { const c0 = p.S.coins; cast(); idle(cfg.pausa); shop(); if (opt.stopAt && marks[opt.stopAt]) return true; } return false; };
    const snap = tag => log.push({ tag, min: +(activeT / 60).toFixed(1), dia: day, moedas: p.fmt(p.S.coins), rate: +p.rate().toFixed(1), up: Object.values(p.S.up).join('/'), mar: p.SCENES[p.S.scene].id, melhor: p.fmt(p.S.best.cast), ganho: p.fmt(p.S.earned), perolas: p.pearlGain() });
    // Dia 1: sessão longa de 60 min. Dias seguintes: 3 sessões de 8 min, com ganho offline (máx. 4 h), baú e bônus diário.
    let stop = false;
    for (const m of [5, 10, 15, 20, 30, 45, 60]) { stop = sessao(m - activeT / 60); snap(m + ' min'); if (stop) break; }
    for (day = 2; day <= dias && !stop; day++) {
      p.S.missions = null; p.ensureMissions();
      p.S.coins += p.dailyAmt(((day - 1) % 7) + 1);
      for (let s = 0; s < 3 && !stop; s++) { const off = p.rate() * OFFH * 3600 * OFF; p.S.coins += off + p.chestAmt(); p.S.earned += off; shop(); stop = sessao(8); }
      snap('dia ' + day);
    }
    return { marks, log, descidas, chefes: p.S.stats.bosses + '/' + (p.S.stats.bosses + p.S.stats.bossFail), conquistas: Object.keys(p.S.ach).length, casts: p.S.casts, final: JSON.parse(JSON.stringify(p.S)), activeMin: activeT / 60 };
  }, { cfg: PERFIS[perfil], seed, dias, ads, opt, custos, offEff, evento });
  await browser.close();
  if (errors.length) console.log('ERROS:', errors.slice(0, 3));
  return res;
}

if (arg('chefes', false)) {
  const { browser, page } = await open(srv.url, { storage: '', dsf: 1 });
  for (const pf of Object.keys(PERFIS)) {
    const r = await page.evaluate(({ cfg }) => { const p = __pesca, G = p.G; window.__simMode = true; window.__event = ''; p.S.mute = true; document.getElementById('splash').style.display = 'none';
      let sd = 99; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = rnd;
      const out = {}, DT = 1 / 60;
      for (let s = 0; s < 4; s++) { p.S.scene = s; p.S.tut = p.S.tut2 = true; let win = 0, secs = 0; const N = 40;
        for (let i = 0; i < N; i++) { p.closeResult(); p.closePanel(); G.phase = 'idle'; p.genEnts(); p.startCast(); for (let k = 0; k < 30; k++) p.update(DT);
          const b0 = p.S.stats.bosses, e = { kind: 'fish', def: p.SCENES[s].leg, legend: true, gold: false, val: 1, x: G.hx, y: G.hy + 30, vx: 0, base: 110, r: 30, ph: 0, z: 1, face: 1 }; G.ents.length = 0; G.ents.push(e); p.startDuel(e);
          let tapAcc = 0, lag = 0, react = 0, n = 0;
          while (G.duel && n++ < 60 * 30) { const d = G.duel;
            if (d.k === 'mash' || (d.k === 'stopgo' && (d.ph === 'go' || (lag -= DT) > 0))) { if (d.ph === 'go') lag = 0.22; tapAcc += DT * cfg.toques * (0.85 + rnd() * 0.3); while (tapAcc >= 1 && G.duel) { tapAcc--; p.duelTap(); } }
            else if (d.k === 'timing') { if (Math.abs(d.m - d.z) < d.hw * 0.75) { if (rnd() < 0.22) p.duelTap(); } else if (rnd() < 0.003 * (10 - cfg.toques)) p.duelTap(); }
            else if (d.k === 'sides' && d.gap <= 0) { react += DT; if (react > 0.42 + cfg.erro / 100) { react = 0; p.duelTap(rnd() < 0.88 ? (d.side < 0 ? 0 : p.W) : (d.side < 0 ? p.W : 0)); } }
            p.update(DT); }
          secs += n * DT; if (p.S.stats.bosses > b0) win++; document.getElementById('revno').click(); G.phase = 'idle'; }
        out[p.SCENES[s].leg.name] = Math.round(win / N * 100) + '% (' + (secs / N).toFixed(1) + ' s)'; }
      return out; }, { cfg: PERFIS[pf] });
    console.log('chefões, perfil', pf, JSON.stringify(r));
  }
  await browser.close(); srv.close(); process.exit(0);
}
const runs = []; for (let i = 0; i < seeds; i++) runs.push(await jogar(1234 + i * 77));
const med = k => { const v = runs.map(r => r.marks[k]).filter(Boolean); if (!v.length) return 'não liberou em ' + dias + ' dias'; const a = v.map(x => x.min).sort((a, b) => a - b), d = v.map(x => x.dia).sort((a, b) => a - b); return `${a[Math.floor(a.length / 2)].toFixed(1)} min de jogo ativo (dia ${d[Math.floor(d.length / 2)]})  [${a.map(x => x.toFixed(0)).join(', ')}]`; };
console.log(`\nPerfil "${perfil}"${ads ? ' + vê anúncios' : ''}, ${seeds} partidas, até ${dias} dias`);
console.log('  Mar   :', med('mar')); console.log('  Gelo  :', med('gelo')); console.log('  Abismo:', med('abismo'));
console.log('  chefões vencidos/encontrados:', runs.map(r => r.chefes).join(', '), '| conquistas:', runs.map(r => r.conquistas).join(', '));
if (!quiet) console.table(runs[0].log);
// Métricas do laço central (Lote 5 / GD-1): média das sementes
{ const all = runs.flatMap(r => r.descidas), n = all.length || 1, sum = k => all.reduce((a, d) => a + d[k], 0);
  const d214 = all.filter(d => d.dia >= 2), v12 = all.filter(d => d.rod >= 12);
  const met = { perfil, descidas: all.length, profMedD2a14: +(d214.reduce((a, d) => a + d.prof, 0) / (d214.length || 1)).toFixed(1), profMedTudo: +(sum('prof') / n).toFixed(1),
    duelosPorSemente: runs.map(r => r.descidas.reduce((a, d) => a + d.duelo, 0)), descidasVara12: v12.length, pctVara12Passa205: +(100 * v12.filter(d => d.prof > 205).length / (v12.length || 1)).toFixed(1),
    choquesPorDescida: +(sum('choques') / n).toFixed(3), roubosPorDescida: +(sum('roubos') / n).toFixed(3), choquesMaisRoubos: +((sum('choques') + sum('roubos')) / n).toFixed(3), cortesPorDescida: +(sum('cortes') / n).toFixed(4),
    marMin: runs.map(r => r.marks.mar ? +r.marks.mar.min.toFixed(1) : null), geloMin: runs.map(r => r.marks.gelo ? +r.marks.gelo.min.toFixed(1) : null), abismoDia: runs.map(r => r.marks.abismo ? r.marks.abismo.dia : null) };
  // Lote 5 (reapelação): eventos por minuto ativo, duelos por hora ativa, maior seca de chefão, valor perdido e duração da descida
  const actMin = runs.reduce((a, r) => a + r.activeMin, 0) || 1;
  met.eventosPorMin = +((sum('choques') + sum('roubos')) / actMin).toFixed(3);
  met.duelosPorHora = runs.map(r => +(r.descidas.reduce((a, d) => a + d.duelo, 0) / (r.activeMin / 60)).toFixed(2));
  met.duelosPorHoraMed = +(sum('duelo') / (actMin / 60)).toFixed(2);
  met.maiorSeca = runs.map(r => { let run = 0, mx = 0; for (const d of r.descidas) { if (!d.eleg) continue; if (d.duelo > 0) run = 0; else mx = Math.max(mx, ++run); } return mx; });
  met.descidasElegiveis = runs.map(r => r.descidas.filter(d => d.eleg).length);
  // b2/b1 (Lote 5): duelos por descida elegível; maior sequência de descidas elegíveis sem o chefão APARECER (assert ≤10)
  { const el = all.filter(d => d.eleg); met.duelosPorDescElegivel = +(el.reduce((a, d) => a + d.duelo, 0) / (el.length || 1)).toFixed(4);
    met.aparicoesPorDescElegivel = +(el.filter(d => d.legY >= 0).length / (el.length || 1)).toFixed(4); }
  met.maiorSecaAparicao = runs.map(r => { let run = 0, mx = 0; for (const d of r.descidas) { if (!d.eleg) continue; if (d.legY >= 0) run = 0; else mx = Math.max(mx, ++run); } return mx; });
  met.assertB2 = met.maiorSecaAparicao.every(x => x <= 10) ? 'OK' : 'FALHOU';
  if (met.assertB2 !== 'OK') console.log('ASSERT b2 FALHOU: mais de 10 descidas elegíveis seguidas sem o chefão aparecer', met.maiorSecaAparicao);
  met.bruto = Math.round(sum('bruto')); met.perdido = Math.round(sum('perdido')); met.pctPerdido = +(100 * sum('perdido') / (sum('bruto') || 1)).toFixed(2);
  met.segDescida = +(sum('segDesc') / n).toFixed(1); met.segDescidaD2a14 = +(d214.reduce((a, d) => a + d.segDesc, 0) / (d214.length || 1)).toFixed(1); met.segLance = +(sum('seg') / n).toFixed(1);
  met.minAtivoTotal = +actMin.toFixed(1);
  console.log('MÉTRICAS ' + JSON.stringify(met));
  if (arg('dump', '')) (await import('node:fs')).writeFileSync(String(arg('dump')), JSON.stringify(runs.map(r => r.descidas))); }
// Prestígio: recomeça com as pérolas ganhas ao liberar o Abismo/fim e mede o tempo até o Gelo de novo
const f = runs[0].final, g = Math.floor(Math.sqrt((f.earned || 0) / (globalThis.PEARL_DIV || 40000)));
const pg = await (async () => { const { browser, page } = await open(srv.url, { storage: f, dsf: 1 }); const v = await page.evaluate(() => __pesca.pearlGain()); await browser.close(); return v; })();
if (pg > 0) {
  const st = { ...f, coins: 0, scene: 0, unlocked: [true, false, false, false], up: { rod: 0, sink: 0, reel: 0, hook: 0, line: 0, boat: 0, motor: 0 }, piggy: 0, earned: 0, pearls: (f.pearls || 0) + pg, last: Date.now(), maxT: Date.now() };
  const r2 = await jogar(999, st, { stopAt: 'gelo' });
  const a = runs[0].marks.gelo, b = r2.marks.gelo;
  console.log(`\nPrestígio ao fim da 1ª partida: +${pg} pérolas (+${pg * 10}%).`);
  console.log(`  2ª volta: Mar em ${r2.marks.mar ? r2.marks.mar.min.toFixed(1) : '?'} min, Gelo em ${b ? b.min.toFixed(1) : '?'} min (1ª volta: Gelo em ${a ? a.min.toFixed(1) : '?'} min)`);
}
srv.close();
