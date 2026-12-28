/* Renderizador 3D. A partida continua inteiramente no game.js.
   Câmera: perspectiva com tronco assimétrico. O plano z = 0 coincide 1:1 com o mundo 2D (x 0..360, y = camY..camY+H),
   então toque, colisões, anzol e linha ficam exatamente onde estavam. O olho anda (altura e um pouco de x) e o que está
   em z < 0 ganha paralaxe de verdade; z > 0 é a camada da frente.
   Um só contexto WebGL: a água do water.ts é desenhada aqui dentro (num alvo de baixa resolução, como antes) e vira o fundo.
   Sem alocação por quadro: matrizes de instância e atributos são escritos em Float32Array já criados. */
import { BufferAttribute, WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute,
  WebGLRenderTarget, LinearFilter, Points, Group, DynamicDrawUsage, Object3D, Vector2, Vector3, Color, ShaderMaterial, Vector4, ColorManagement } from 'three';
// cores em sRGB de tela, sem conversão para linear (os shaders são próprios e trabalham no mesmo espaço do 2D)
ColorManagement.enabled = false;
import { U, MAT, shared } from './r3d-shaders';
import * as M from './r3d-models';


/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Host {
  G: any; S: () => any; SCENES: any[]; SKINS: any[]; AUXC: string[]; AUXX: number[]; FL: any[]; JELLY: Record<string, string[]>; PIRANHA: any;
  W: number; H: () => number; PPM: number; TIPX: number; BOATX: number; SKY: number;
  eY: (e: any) => number; canBite: () => boolean; boatTier: () => number; lineTier: () => number; hookTier: () => number; rodTier: () => number;
  shake: { x: number; y: number }; onChange: () => void;
}
interface Rec { mesh: InstancedMesh; n: number; cap: number; m: Float32Array; a: Float32Array; aAttr: InstancedBufferAttribute }

const D = 900, NEAR = 120, FAR = 4200;
const YAW = .35; // peixe levemente virado para a câmera (3/4): mostra volume e deixa a onda da natação aparecer
const WTINT: [number, number, number][] = [[.85, 1, .9], [.8, .95, 1], [.75, .92, 1], [.6, .75, 1]], WRAYS = [1, .9, .35, .08];
const SKYS: Record<string, [string, string, string, string, number, number]> = { // topo, meio, baixo, horizonte, posições
  rio: ['#4387c5', '#76b9df', '#f8d5aa', '#ffe7bb', .3, .7], mar: ['#2a2870', '#b94c8c', '#ff955a', '#ffdc8f', .2, .6],
  gelo: ['#050d26', '#123a66', '#2f6f96', '#4f9bbd', .35, .7], abismo: ['#07030f', '#1d0f33', '#2e1a48', '#43275e', .35, .7] };
const HAZE: Record<string, string> = { rio: '#ffe8c0', mar: '#ffd9a0', gelo: '#6faac8', abismo: '#4a2f66' };
const DEPN: Record<string, string> = { rio: '#05231d', mar: '#0b0a2c', gelo: '#0a2c44', abismo: '#05030f' };
const TINY: Record<string, [string, string]> = { rio: ['#9cc9bf', '#e6fff7'], mar: ['#9dbfe0', '#f0f8ff'], gelo: ['#c8e8f7', '#ffffff'], abismo: ['#5fbfb7', '#c9fff7'] };
const RODC = ['#7a4b2a', '#c62828', '#263238'], LINEC = [0xf2f6f8, 0xffe98a, 0x8fe9ff];
const setV = (v: Vector3, h: string) => { const c = M.hex(h); v.set(c[0], c[1], c[2]); };

/** escreve T * Rz(roll) * Ry(yaw) * S numa matriz de instância (coluna principal, como o three espera) */
function inst(m: Float32Array, i: number, x: number, y: number, z: number, yaw: number, roll: number, s: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), o = i * 16;
  m[o] = cr * cy * s; m[o + 1] = sr * cy * s; m[o + 2] = -sy * s; m[o + 3] = 0;
  m[o + 4] = -sr * s; m[o + 5] = cr * s; m[o + 6] = 0; m[o + 7] = 0;
  m[o + 8] = cr * sy * s; m[o + 9] = sr * sy * s; m[o + 10] = cy * s; m[o + 11] = 0;
  m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
}
export function createR3D(before: HTMLElement, host: Host) { return new R3D(before, host); }

function fullTri(): BufferGeometry { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); return g; }

/** grade das paredes: 2 lados x linhas x colunas em profundidade (a primeira coluna fica fora da tela) */
function wallGeo(rows: number, dy: number, cols: number[]): BufferGeometry {
  const p: number[] = [], a: number[] = [], idx: number[] = [];
  for (const side of [-1, 1]) { const o = p.length / 3;
    for (let r = 0; r <= rows; r++) for (const c of cols) { p.push(0, r * dy, 0); a.push(side, c, 0); }
    const nc = cols.length;
    for (let r = 0; r < rows; r++) for (let c = 0; c < nc - 1; c++) { const i0 = o + r * nc + c, i1 = i0 + 1, i2 = i0 + nc + 1, i3 = i0 + nc; idx.push(i0, i1, i2, i0, i2, i3); } }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('aWall', new Float32BufferAttribute(a, 3)); g.setIndex(idx); return g;
}
interface Wall { mesh: Mesh; mat: ShaderMaterial; dy: number; zf: number; base: number; amp: number; rec: number; rough: number; seed: number; zn: number }

export class R3D {
  ok = false; failed = false; lost = 0; err = '';
  readonly cv: HTMLCanvasElement;
  info = { calls: 0, tris: 0, ms: 0, programs: 0, geometries: 0 };
  private fisher!: Mesh;
  private h: Host; private r!: WebGLRenderer; private scene = new Scene(); private cam = new PerspectiveCamera();
  private wScene = new Scene(); private oCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private rt!: WebGLRenderTarget; private wMat = MAT.water();
  // Com MSAA, 1,6 amostras lineares por px CSS na cena. A água difusa
  // usa um alvo próprio. O texto do HUD continua na resolução do Canvas.
  private readonly dprCap = 1.6; private readonly wq = .72; private cssW = 360; private cssH = 640;
  private recs = new Map<any, Rec>(); private list: Rec[] = []; private auxC: Color[] = []; private sceneId = ''; private sceneObjs: Object3D[] = []; private sceneGeos: BufferGeometry[] = [];
  private walls: Wall[] = []; private plants: InstancedMesh[] = []; private rocks: InstancedMesh | null = null; private fg: InstancedMesh | null = null; private tiny: Rec | null = null;
  private gAct = new Group(); private gNear = new Group(); private gMid = new Group(); private gFar = new Group(); private sky = new Group(); private clouds: Object3D[] = []; private boat: Mesh | null = null; private aux!: InstancedMesh; private hook: Mesh[] = [];
  private line!: Mesh; private lineP!: Float32Array; private lineMat = MAT.line(); private rays!: Mesh; private pts!: Points;
  private ex = 180; private lastRt = 0; private tip = new Vector3(); private boatKey2 = -1;


  constructor(before: HTMLElement, host: Host) {
    this.h = host;
    this.cv = document.createElement('canvas'); this.cv.id = 'gl3';
    this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none';
    before.parentElement!.insertBefore(this.cv, before);
    this.cv.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (this.dead) return;
      this.ok = false; this.lost++; this.h.onChange();
    });

  }

  /** cria o contexto e a cena; devolve false (e o jogo fica no 2D) se o WebGL2 não existir ou um shader não compilar */
  init(): boolean {

    try {
      // WebGL2 é exigido pelo three atual: testa antes (sem ele, o three escreveria um erro no console) e passa o contexto pronto
      const attrs = { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' as const, preserveDrawingBuffer: false };
      const gl = this.cv.getContext('webgl2', attrs) as WebGL2RenderingContext | null; if (!gl) throw new Error('sem WebGL2');
      this.r = new WebGLRenderer({ canvas: this.cv, context: gl as unknown as WebGLRenderingContext, ...attrs });

      this.r.debug.onShaderError = () => { this.failed = true; };
      // sem ordenação por quadro (o sort do three aloca): a ordem é a da cena, da frente para o fundo, e a água por último
      this.r.info.autoReset = false; this.r.sortObjects = false;
      this.scene.add(this.gAct, this.gNear, this.gMid, this.gFar, this.sky);
      this.rt = new WebGLRenderTarget(64, 64, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
      const wm = new Mesh(fullTri(), this.wMat); wm.frustumCulled = false; this.wScene.add(wm);
      this.cam.matrixAutoUpdate = true;
      this.buildStatic();
      // fundo (água) por último, com teste de profundidade: só pinta o que nada cobriu
      const bg = new Mesh(fullTri(), MAT.bg(this.rt.texture)); bg.frustumCulled = false; this.scene.add(bg);
      this.cv.style.display = 'block'; this.ok = true;
      this.render(); // compila os programas agora (e não no primeiro quadro de jogo)
      if (this.failed) throw new Error('shader');
      this.diag(); // memoriza a GPU antes de uma possível perda do contexto
      return true;
    } catch (e) { this.err = String(e && (e as Error).stack || e); this.failed = true; this.ok = false; this.cv.style.display = 'none';  return false; }

  }

  private dead = false;
  destroy() {
    if (this.dead) return;
    this.dead = true; this.ok = false; this.cv.remove();
    if (!this.r) return;
    const materials = new Set<ShaderMaterial>();
    for (const scene of [this.scene, this.wScene]) {
      scene.traverse(o => {
        if (!(o instanceof Mesh || o instanceof Points)) return;
        if (o instanceof InstancedMesh) o.dispose();
        o.geometry.dispose();
        materials.add(o.material as ShaderMaterial);
      });
      scene.clear();
    }
    for (const material of materials) material.dispose();
    this.rt?.dispose();
    this.r.dispose();
    if (!this.r.getContext().isContextLost()) this.r.forceContextLoss();
  }
  resize(cssW: number, cssH: number) {
    this.cssW = cssW; this.cssH = cssH; if (!this.r) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.r.setPixelRatio(dpr); this.r.setSize(cssW, cssH, false);
    this.rt.setSize(Math.max(64, Math.round(cssW * this.wq)), Math.max(64, Math.round(cssH * this.wq)));
  }
  forceLose() { this.r.forceContextLoss(); }
  private gpu = '';
  /** só para o painel do teste de FPS: DPR efetivo, tamanhos (3D e água), antialias de fato e GPU */
  diag() {
    const r = this.r; if (!r) return null; const gl = r.getContext(); const a = gl.getContextAttributes();
    if (!this.gpu) { try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (_) { /* nada */ } }
    return { dpr: r.getPixelRatio(), w: this.cv.width, h: this.cv.height, rtW: this.rt.width, rtH: this.rt.height, wq: this.wq, aa: !!(a && a.antialias), gpu: this.gpu };
  }

  /** projeta um ponto do mundo do jogo (y para baixo) para pixels CSS do canvas (para o teste de 1:1) */
  project(x: number, y: number, z: number): [number, number] { const v = new Vector3(x, -y, z).project(this.cam); return [(v.x + 1) / 2 * this.cssW, (1 - v.y) / 2 * this.cssH]; }

  /* ---------------- construção ---------------- */
  private buildStatic() {
    this.fisher=new Mesh(M.buildFisher(),MAT.fisher());
    this.fisher.frustumCulled=false;
    // partículas: poeira em várias profundidades e bolhas
    { const a: number[] = []; for (let i = 0; i < 110; i++) { const k = i < 90 ? 0 : 1; a.push(-60 + M.hash(i + 1) * 480, M.hash(i + 50) * 1500, k ? -20 - M.hash(i + 9) * 160 : -560 + M.hash(i + 9) * 640, k); }
      const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(new Array(110 * 3).fill(0), 3)); g.setAttribute('aM', new Float32BufferAttribute(a, 4));
      this.pts = new Points(g, MAT.points()); this.pts.frustumCulled = false; this.gNear.add(this.pts); }
    // raios de luz
    { const b = new M.GB(); for (let i = 0; i < 5; i++) { const x = 30 + i * 74 + M.hash(i + 120) * 30, w0 = 10 + M.hash(i + 121) * 16, w1 = w0 * 3, sk = -90 - M.hash(i + 122) * 40, z = -140 - i * 90, al = .55 + M.hash(i + 123) * .3; b.w = i * 1.7;
        b.v([x, 0, z], [1, 1, 1], al); b.v([x + w0, 0, z], [1, 1, 1], al); b.v([x + w0 + sk + w1, -620, z], [1, 1, 1], 0); b.v([x, 0, z], [1, 1, 1], al); b.v([x + w0 + sk + w1, -620, z], [1, 1, 1], 0); b.v([x + sk, -620, z], [1, 1, 1], 0); }
      const g = b.geo(); const ap = g.getAttribute('aSwim'); for (let i = 0; i < ap.count; i++) {
        ap.setX(i, g.getAttribute('position').getY(i)<-1?1:0);
        ap.setZ(i,[0,1,1,0,1,0][i%6]);
      }
      this.rays = new Mesh(g, MAT.rays()); this.rays.frustumCulled = false; this.gMid.add(this.rays); }
    // paredes: perto, meio e longe (mesmo programa, uniforms diferentes)
    const mkWall = (dy: number, rows: number, cols: number[], o: Omit<Wall, 'mesh' | 'mat' | 'dy'>) => { const mat = MAT.wall(new Vector3(.2, .3, .25)); const mesh = new Mesh(wallGeo(rows, dy, cols), mat); mesh.frustumCulled = false; (o.zf > -200 ? this.gNear : o.zf > -500 ? this.gMid : this.gFar).add(mesh); this.walls.push({ mesh, mat, dy, ...o }); };
    mkWall(34, 44, [-1, 0, .2, .45, .72, 1], { zf: -150, base: 14, amp: 11, rec: 30, rough: 9, seed: 0, zn: -6 });
    mkWall(52, 45, [-1, 0, .33, .66, 1], { zf: -430, base: 34, amp: 26, rec: 46, rough: 20, seed: 900, zn: -250 });
    mkWall(86, 44, [-1, 0, .5, 1], { zf: -1050, base: 9, amp: 41, rec: 65, rough: 36, seed: 1300, zn: -760 });
    // barquinhos auxiliares: cor do casco e da vela por instância (cores do jogo, convertidas uma vez)
    this.aux = new InstancedMesh(M.buildAux(), MAT.obj(), 6); // material próprio: instanciado com cor (o do barco não é) this.aux.frustumCulled = false; this.aux.instanceMatrix.setUsage(DynamicDrawUsage);
    this.auxC = this.h.AUXC.map(c => new Color(c)); for (let k = 0; k < 6; k++) this.aux.setColorAt(k, this.auxC[k % this.auxC.length]); this.gAct.add(this.aux);
    for (let t = 0; t < 3; t++) { const m = new Mesh(M.buildHook(t), shared('obj')); m.frustumCulled = false; m.visible = false; this.hook.push(m); this.gAct.add(m); }
    this.lineP = new Float32Array(17 * 2 * 3); const lg = new BufferGeometry(); const la = new BufferAttribute(this.lineP, 3); la.setUsage(DynamicDrawUsage); lg.setAttribute('position', la); // BufferAttribute usa o mesmo array (Float32BufferAttribute copiaria)
    const li: number[] = []; for (let i = 0; i < 16; i++) li.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); lg.setIndex(li);
    this.line = new Mesh(lg, this.lineMat); this.line.frustumCulled = false; this.gAct.add(this.line);
  }

  private own<T extends Object3D>(o: T): T { o.frustumCulled = false; this.sceneObjs.push(o); return o; }
  private instMesh(g: BufferGeometry, mat: ShaderMaterial, cap: number): Rec {
    const mesh = new InstancedMesh(g, mat, cap); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const a = new Float32Array(cap * 4), aAttr = new InstancedBufferAttribute(a, 4); aAttr.setUsage(DynamicDrawUsage); g.setAttribute('iAnim', aAttr);
    mesh.count = 0; this.gAct.add(mesh);
    return { mesh, n: 0, cap, m: mesh.instanceMatrix.array as Float32Array, a, aAttr };
  }

  /** troca de mar: refaz cores, plantas, perigos, céu; peixes do mar anterior são descartados */
  private setScene(sc: any) {
    this.sceneId = sc.id;
    for (const o of this.sceneObjs) { o.parent && o.parent.remove(o); if (o instanceof InstancedMesh) o.dispose(); }
    for (const g of this.sceneGeos) g.dispose();
    for (const r of this.list) { this.gAct.remove(r.mesh); r.mesh.dispose(); r.mesh.geometry.dispose(); } // materiais são compartilhados (shared): não descarta
    this.recs.clear(); this.list = []; this.sceneObjs = []; this.sceneGeos = []; this.clouds = [];
    if (this.tiny) { this.tiny.mesh.removeFromParent(); this.tiny.mesh.dispose(); this.tiny.mesh.geometry.dispose(); this.tiny = null; }
    const id = sc.id, wall = M.hex(sc.wall), w1 = M.hex(sc.water[1]);
    const wc = [M.shade(wall, .05), M.mixc(wall, w1, .3), M.mixc(M.shade(wall, -.2), w1, .35)];
    this.walls.forEach((w, i) => { const c = wc[i]; (w.mat.uniforms.uWallC.value as Vector3).set(c[0], c[1], c[2]); });
    // plantas da parede (Rio: tufos; Mar: corais; Gelo: cristais; Abismo: corais escuros)
    const colors=id==='mar'?['#ff6354','#f7ba50','#d776cc','#ffc797']:
      id==='gelo'?['#73b8ed','#aedffe','#72dad7','#d1f3ff']:
      id==='abismo'?['#5641bf','#4bbbaf','#a25cb6','#5486ba']:['#216953','#a4ae58','#5b9956','#397670'];
    this.plants=colors.map((color,k)=>{
      const seed=2+k*5;
      const pg=id==='rio' ? M.buildGrass(seed) : M.buildCoral(seed,M.hex(color));
      this.sceneGeos.push(pg);
      const plant=this.own(new InstancedMesh(pg,shared('under'),12));
      plant.instanceMatrix.setUsage(DynamicDrawUsage);
      this.gNear.add(plant);return plant;
    });
    const rg = M.buildRock(7, M.mixc(wall, w1, .15), 1, .8, 1); this.sceneGeos.push(rg); this.rocks = this.own(new InstancedMesh(rg, shared('under'), 12)); this.rocks.instanceMatrix.setUsage(DynamicDrawUsage); this.gMid.add(this.rocks);
    const fgG = M.buildRock(19, M.hex(DEPN[id] || DEPN.rio), 1, 1.5, .8); this.sceneGeos.push(fgG); this.fg = this.own(new InstancedMesh(fgG, shared('under'), 6)); this.fg.instanceMatrix.setUsage(DynamicDrawUsage); this.gAct.add(this.fg);
    const tc = TINY[id] || TINY.rio; this.tiny = this.instMesh(M.buildTiny(M.hex(tc[0]), M.hex(tc[1])), shared('fish'), 32); this.gMid.add(this.tiny.mesh);
    // céu e horizonte (só aparecem acima da linha d'água)
    this.buildSky(sc);
    const S = SKYS[id] || SKYS.rio, wm = this.wMat.uniforms;
    setV(wm.uS0.value as Vector3, S[0]); setV(wm.uS1.value as Vector3, S[1]); setV(wm.uS2.value as Vector3, S[2]); setV(wm.uS3.value as Vector3, S[3]); (wm.uSP.value as Vector2).set(S[4], S[5]);
    setV(U.uHaze.value, HAZE[id] || HAZE.rio);
    // cores da água: só na troca de mar (antes eram convertidas de texto a cada quadro)
    setV(U.uC0.value, sc.water[0]); setV(U.uC1.value, sc.water[1]); wm.uC0.value = U.uC0.value; wm.uC1.value = U.uC1.value;
    const ti = Math.min(3, this.h.SCENES.indexOf(sc)), T = WTINT[ti < 0 ? 0 : ti]; (wm.uTint.value as Vector3).set(T[0], T[1], T[2]);
  }

  private buildSky(sc: any) {
    const id = sc.id, add = (g: BufferGeometry, x: number, y: number, z: number, s = 1, ry = 0) => { this.sceneGeos.push(g); const m = this.own(new Mesh(g, shared('sky'))); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; this.sky.add(m); return m; };
    // superfície até o horizonte: grade de triângulos com ondas no shader, clara perto e cor do céu longe
    { const b = new M.GB(), nx = 18, nz = 12, w0 = M.shade(M.hex(sc.water[0]), .08), far = M.hex(HAZE[id] || HAZE.rio); b.ty = 6;
      const zr = (k: number) => -Math.pow(k / nz, 1.8) * 3200, xr = (i: number) => -1400 + i / nx * 3160;
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const z0 = zr(k), z1 = zr(k + 1), x0 = xr(i), x1 = xr(i + 1), c0 = M.mixc(w0, far, Math.pow(k / nz, .7) * .8), c1 = M.mixc(w0, far, Math.pow((k + 1) / nz, .7) * .8), f0 = 1 - k / nz, f1 = 1 - (k + 1) / nz;
        b.tri([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], c0, c0, c1, f0, f0, f1); b.tri([x0, 0, z0], [x1, 0, z1], [x0, 0, z1], c0, c1, c1, f0, f1, f1); }
      add(b.geo(), 0, 0, -2); }
    if (id === 'rio') {
      add(M.buildSun(60, M.hex('#fff9d2'), M.hex('#ffe697')), 316, 209, -2600);
      add(M.buildRidge(1, -900, 700, 156, -260, M.hex('#6b9f96'), 45, .18), 0, 0, -1500);
      add(M.buildRidge(2, -260, 300, 86, -140, M.hex('#327967'), 34, .21), 0, 0, -620);
      add(M.buildRidge(3, 160, 620, 92, -120, M.hex('#255f57'), 34, .2), 0, 0, -520);
      add(M.buildRiverbank(),0,0,0);
      for (let i = 0; i < 1; i++) this.clouds.push(add(M.buildCloud(i + 4, M.hex('#ffffff'), M.hex('#b9d6ea')), 0, 330 + i * 60, -1500 - i * 200, 1.6 + i * .2));
    } else if (id === 'mar') {
      add(M.buildSun(99, M.hex('#fff0b8'), M.hex('#ffd59a')), 400, 6, -2600); // pôr do sol: metade escondida pela superfície
      add(M.buildRidge(5, -1200, 300, 150, -200, M.hex('#6a3f78'), 12, .45), 0, 0, -1700);
      add(M.buildRidge(6, 300, 560, 64, -90, M.hex('#3a2458'), 8, .3), 0, 0, -420);
      add(M.buildPalm(), 430, 34, -430, 1.4);
      for (let i = 0; i < 1; i++) this.clouds.push(add(M.buildCloud(i + 9, M.hex(i % 2 ? '#ffc4aa' : '#a5739f'), M.hex(i % 2 ? '#c86e82' : '#5a3a72')), 0, 300 + i * 70, -1500 - i * 220, 1.7 + i * .2));
    } else if (id === 'gelo') {
      add(M.buildRidge(7, -900, 900, 260, -200, M.hex('#2f5f86'), 10, .6), 0, 0, -1700);
      add(M.buildRidge(8, 190, 520, 140, -100, M.hex('#dff3fb'), 6, .7), 0, 0, -380);
      add(M.buildRidge(9, -140, 110, 80, -80, M.hex('#eef9fd'), 5, .7), 0, 0, -340);
      add(M.buildSun(58, M.hex('#fffde9'), M.hex('#9fb7d6')), 640, 520, -2600);
    } else {
      add(M.buildRidge(10, -900, 900, 220, -200, M.hex('#1d1030'), 14, .9), 0, 0, -1600);
      add(M.buildRidge(11, 180, 560, 120, -80, M.hex('#140b24'), 9, 1), 0, 0, -380);
      add(M.buildRidge(12, -160, 120, 70, -80, M.hex('#140b24'), 6, 1), 0, 0, -360);
    }
  }

  /** malha instanciada por espécie (ou por tipo de perigo), criada na primeira vez que aparece; sem closures por quadro */
  private recOf(e: any, sc: any): Rec {
    const key = e.kind === 'fish' ? e.def : e.kind === 'cut' ? sc.cut : sc.steal;
    const r = this.recs.get(key); if (r) return r;
    return this.make(key, e.kind === 'fish' && e.legend ? 3 : 36);
  }
  private recDef(def: any): Rec { return this.recs.get(def) || this.make(def, 36); }
  private make(key: any, cap: number): Rec {
    let g: BufferGeometry, mat: ShaderMaterial;
    if (typeof key !== 'string') { if (key.junk) { g = M.buildJunk(key.id); mat = shared('still'); cap = 8; } else { g = M.buildFish(key); mat = shared('fish'); } }
    else if (key === 'eel') { g = M.buildEel(); mat = shared('eel'); cap = 16; }
    else if (key.startsWith('jelly')) { g = M.buildJelly(this.h.JELLY[key] || this.h.JELLY.jelly); mat = shared('jelly'); cap = 16; }
    else if (key === 'piranha') { g = M.buildFish(this.h.PIRANHA, 'piranha'); mat = shared('fish'); cap = 12; }
    else if (key === 'shark' || key === 'shark2') { const a = key === 'shark'; g = M.buildFish({ id: key, w: 58, h: 26, c1: a ? '#7a93a0' : '#4b4468', c2: a ? '#5b7887' : '#3a3456', c3: a ? '#eef2f4' : '#857da8', feat: '' }, 'shark', { back: M.hex(a ? '#4f6a78' : '#2b2640') }); mat = shared('fish'); cap = 12; }
    else { g = M.buildFish({ id: key, w: 50, h: 26, c1: '#9fb0bb', c2: '#7d8f9c', c3: '#e2e9ee', feat: '' }); mat = shared('fish'); cap = 12; } // foca: modelo genérico no protótipo
    const r = this.instMesh(g, mat, cap); this.recs.set(key, r); this.list.push(r); return r;
  }

  /* ---------------- quadro ---------------- */
  render() {
    if (!this.ok) return;

    try { this.frame(); if (this.failed) throw new Error("shader"); } catch (e) { this.err = String(e && (e as Error).stack || e); this.ok = false; this.failed = true; this.cv.style.display = 'none'; this.h.onChange(); }
  }
  private frame() {
    const t0 = performance.now(), h = this.h, G = h.G, S = h.S(), sc = h.SCENES[S.scene] || h.SCENES[0], W = h.W, H = h.H(), cast = G.phase !== 'idle', t = G.t, rt = G.rt;
    if (sc.id !== this.sceneId) this.setScene(sc);
    const dt = Math.max(0, Math.min(.1, rt - this.lastRt)); this.lastRt = rt;
    const cam = G.camY;
    // ---- câmera: janela do plano z = 0 igual à do 2D (com tremida e "soco" de zoom), olho com paralaxe
    let x0 = 0, x1 = W, y0 = cam, y1 = cam + H;
    { const sx = h.shake.x, sy = h.shake.y; x0 -= sx; x1 -= sx; y0 -= sy; y1 -= sy; } // tremida: o mesmo deslocamento sorteado no draw() do 2D
    if (G.punch > 0) { const k = 1 + G.punch * .022, cx = W / 2, cy = cam + H * .42; x0 = cx + (x0 - cx) / k; x1 = cx + (x1 - cx) / k; y0 = cy + (y0 - cy) / k; y1 = cy + (y1 - cy) / k; }
    const kd = Math.max(0, Math.min(1, (cam + h.SKY) / 300)), ks = kd * kd * (3 - 2 * kd);
    const ey = -62 + (cam + H * .45 + 62) * ks;
    this.ex += ((cast ? W / 2 + (G.hx - W / 2) * .22 : W / 2) - this.ex) * Math.min(1, dt * 4);
    const ex = this.ex, f = NEAR / D;
    this.cam.position.set(ex, -ey, D); this.cam.updateMatrixWorld();
    this.cam.projectionMatrix.makePerspective((x0 - ex) * f, (x1 - ex) * f, (ey - y0) * f, (ey - y1) * f, NEAR, FAR);
    this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    // ---- uniforms comuns
    const surfFrac = (0 - y0) / (y1 - y0);
    U.uA.value.set(rt, cam, surfFrac, this.cv.height);
    const deep = Math.max(0, cam) / h.PPM;
    U.uB.value.set(this.cv.height / H, Math.min(.18, deep / 900), cast ? -2 : 2, (sc.id === 'abismo' ? .02 : sc.id === 'gelo' ? .06 : .1) * Math.max(0, 1 - deep / 90));
    const abyss = sc.id === 'abismo', dm = (Math.max(cam, 0) + cam + H) / (2*h.PPM);
    U.uSpot.value.set(cast ? G.hx : W*.5, cast ? H-G.hy+cam : H*.5,
      Math.min(abyss ? .72 : .62, Math.max(0,(dm-(abyss ? 20 : 55))/260)), S.scene);
    // água: mesmos valores do water.ts
    const wu = this.wMat.uniforms, i = Math.min(3, S.scene);
    (wu.uSize.value as Vector2).set(W, H); (wu.uW.value as Vector4).set(cam, rt % 1000, i === 3 ? 1 : 0, WRAYS[i]);
    (wu.uHook.value as Vector2).set(G.hx, cast ? G.hy - cam : H * .5); wu.uHz.value = Math.max(0, -ey);
    // ---- paredes: grade presa ao mundo, posicionada pela faixa visível na profundidade de cada camada
    for (const w of this.walls) { const k = (D - w.zf) / D, top = ey + (y0 - ey) * k; const u = w.mat.uniforms;
      (u.uWall.value as Vector4).set(w.base, w.amp, w.zn, w.zf); (u.uWall2.value as Vector4).set(Math.floor((top - 60) / w.dy) * w.dy, w.rec, w.rough, w.seed); }
    // ---- plantas (borda da parede de perto), pedras do meio e da frente: vagas presas ao mundo
    {
      for (const plant of this.plants) plant.count=0;
      // Cada trecho usa cachos presos à parede, com intervalos e lados independentes.
      for (let k=Math.floor((cam-200)/162); k<=Math.floor((cam+H+95)/162); k++) {
        const y=k*162+M.hash(k+18)*89, right=M.hash(k+13)>.5, sd=right?1:-1;
        for(let j=0;j<(M.hash(k+11)>.55?3:2);j++){
          const h=M.hash(k*9+j+51), plant=this.plants[Math.floor(h*4)];
          const wy=y+j*18;
          if(wy<75||plant.count>=12)continue;
          const nn=Math.sin(wy*.013+sd*40)*.5+Math.sin(wy*.031+2+sd*9)*.3+Math.sin(wy*.0071+5)*.2;
          const ed=(14+11*nn)*Math.min(1,(wy-30)/120)-4;
          const size=(j===1?1:.62)*(.77+M.hash(k*17+j)*.57);
          inst(plant.instanceMatrix.array as Float32Array,plant.count++,right?W-ed:ed,-wy,-3,
            h*1.3-.65,sd*(.22+.62*M.hash(k*11+j+41)),size);
        }
      }
      for(const plant of this.plants)plant.instanceMatrix.needsUpdate=true; }
    if (this.rocks) { const m = this.rocks.instanceMatrix.array as Float32Array; let n = 0;
      for (let k = Math.floor((cam - 500) / 170); k <= Math.floor((cam + H + 500) / 170) && n < 12; k++) { const wy = k * 170 + M.hash(k + 7) * 80; if (wy < 120) continue;
        const side = M.hash(k + 3) < .5, x = 10 + M.hash(k + 4) * 70, z = -200 - M.hash(k + 5) * 160, s = 16 + M.hash(k + 6) * 22; inst(m, n++, side ? W - x : x, -wy, z, M.hash(k) * 6, 0, s); }
      this.rocks.count = n; this.rocks.instanceMatrix.needsUpdate = true; }
    if (this.fg) { const m = this.fg.instanceMatrix.array as Float32Array; let n = 0;
      for (let k = Math.floor((cam - 300) / 380); k <= Math.floor((cam + H + 300) / 380) && n < 6; k++) { const wy = k * 380 + M.hash(k + 40) * 120; if (wy < 160) continue;
        const side = k & 1, s = 22 + M.hash(k + 41) * 12; inst(m, n++, side ? W + 14 : -14, -wy, 105, M.hash(k + 42) * 6, 0, s); }
      this.fg.count = n; this.fg.instanceMatrix.needsUpdate = true; }
    // ---- cardume de ambiente: 2 grupos de 14 em profundidades diferentes, atravessando a tela devagar
    const ty = this.tiny; if (ty) { ty.n = 0;
      for (let g = 0; g < 2; g++) { const z = g ? -210 : -420, spd = g ? 13 : 8, dir = g ? 1 : -1, span = W + 700, cx = ((g * 300 + t * spd * dir) % span + span) % span - 350, base = g ? 520 : 900, cy = Math.floor((cam + H * .5 - base) / 1400 + .5) * 1400 + base;
        if (cy < 140) continue;
        for (let k = 0; k < 14; k++) { const u = M.hash(g * 31 + k * 3.1), v = M.hash(g * 17 + k * 5.7), x = cx + (u - .5) * 120, y = cy + (v - .5) * 50 * Math.sin(.4 + u * 2.4), j = ty.n++;
          inst(ty.m, j, x, -(y + Math.sin(t * .7 + k) * 3), z, dir > 0 ? -.3 : -Math.PI + .3, 0, 1.15); ty.a[j * 4] = t * 1.4 + k; ty.a[j * 4 + 1] = 0; } }
      ty.mesh.count = ty.n; ty.mesh.instanceMatrix.needsUpdate = true; ty.aAttr.needsUpdate = true; }
    // ---- seres do jogo
    const L = this.list; for (let k = 0; k < L.length; k++) L[k].n = 0;
    const sy = -cam, dim = G.phase === 'down' && !h.canBite(), ents = G.ents;
    for (let k = 0; k < ents.length; k++) { const e = ents[k]; if (e.dead) continue; const wy = h.eY(e), ys = wy - cam; if (ys < -80 || ys > H + 80 || ys < sy + 24) continue;
      const r = this.recOf(e, sc); if (r.n >= r.cap) continue; const j = r.n++, z = e.z || 1, fsg = e.face >= 0 ? 1 : -1;
      let yaw = yawOf(e.face), roll = 0, T = t + e.ph, va = 0;
      if (e.kind === 'fish') { roll = -Math.cos(t * 1.7 + e.ph) * .07 * fsg; T = t * (e.scare > 0 ? 2.2 : 1) + e.ph; if (e.def.junk) { yaw = T * .5; roll = Math.sin(T * 1.3) * .15; } va = dim && !e.legend ? 2 : e.gold ? 1 : 0; }
      else { va = e.cool > 0 || e.fed ? 3 : 4; if (e.kind === 'cut' && sc.cut !== 'eel') yaw = 0; }
      inst(r.m, j, e.x, -wy, 0, yaw, roll, z); r.a[j * 4] = T; r.a[j * 4 + 1] = va; }
    // peixes no anzol e peixes voando para o barco
    const hyS = cast ? G.hy - cam : sy + 34 + Math.sin(t * 2) * 3, hyW = hyS + cam;
    if (cast) for (let k = 0; k < G.caught.length; k++) { const c = G.caught[k], r = this.recDef(c.def); if (r.n >= r.cap) continue; const j = r.n++, s = Math.min(.8, 34 / c.def.w);
      inst(r.m, j, G.hx + (k % 2 ? 6 : -6), -(hyW + 21 + k * 5), 3 + k * .6, -YAW, Math.PI / 2 - Math.sin(t * 10 + k) * .18, s); r.a[j * 4] = t * 1.6 + k; r.a[j * 4 + 1] = c.gold ? 1 : 0; }
    for (let k = 0; k < h.FL.length; k++) { const f0 = h.FL[k]; if (f0.t < 0) continue; const r = this.recDef(f0.def); if (r.n >= r.cap) continue;
      const p = f0.t / f0.d, j = r.n++, x = f0.x0 + (h.BOATX - 8 - f0.x0) * p, y = 8 - 34 * p - 74 * Math.sin(p * Math.PI); inst(r.m, j, x, -y, 4, -YAW, -p * 7, Math.min(.9, 36 / f0.def.w)); r.a[j * 4] = t * 2 + k; r.a[j * 4 + 1] = f0.gold ? 1 : 0; }
    for (let k = 0; k < L.length; k++) { const r = L[k]; r.mesh.count = r.n; r.mesh.visible = r.n > 0; if (r.n) { r.mesh.instanceMatrix.needsUpdate = true; r.aAttr.needsUpdate = true; } } // envia o buffer inteiro (até 36 x 64 bytes): sem objetos de faixa por quadro
    // ---- barco, barquinhos, céu
    const showTop = sy > -140; this.sky.visible = showTop; this.aux.visible = showTop;
    if (showTop) {
      for (let k = 0; k < this.clouds.length; k++) { const c = this.clouds[k]; c.position.x = ((k * 520 + t * (14 + k * 3)) % 2200 + 2200) % 2200 - 1000; }
      const tier = h.boatTier(), skI = S.skin | 0, sk = h.SKINS[skI] || h.SKINS[0], rodT = h.rodTier(), key = skI * 100 + tier * 10 + rodT;
      if (key !== this.boatKey2) { if (this.boat) { this.gAct.remove(this.boat); this.boat.geometry.dispose(); } this.boat = new Mesh(M.buildBoat(sk, tier, RODC[rodT]), shared('obj')); this.boat.frustumCulled = false; this.boat.add(this.fisher); this.gAct.add(this.boat); this.boatKey2 = key; }
      const cheer=!cast&&G.rt<G.cheerUntil, up=G.phase==='up', shock=G.stun>0;
      U.uPose.value.set(shock ? .4 : cheer ? .21 : up ? -.07 : cast ? -.15 : .035*Math.sin(t*3),
        shock?1.25:cheer?1.75:0,up?t*11:0,up&&!shock?1:0);
      const bx = h.BOATX, bob = Math.sin(t * 2 + bx) * 2.5;
      this.boat!.position.set(bx, -bob, 0); this.boat!.rotation.set(Math.sin(t * 1.25) * .045, 0, -Math.sin(t * 1.6 + bx) * .035); this.boat!.visible = true;
      const am = this.aux.instanceMatrix.array as Float32Array, na = Math.min(6, S.up.boat | 0);
      for (let k = 0; k < na; k++) { const x = h.AUXX[k]; inst(am, k, x, -(-3 + Math.sin(t * 2 + x) * 2.5), -36, .25, -Math.sin(t * 1.7 + x) * .05, 1); }
      this.aux.count = na; this.aux.instanceMatrix.needsUpdate = true;
    } else if (this.boat) this.boat.visible = false;
    // ---- anzol e linha (no plano do jogo)
    const ht = h.hookTier(), lt = h.lineTier(), bn = (1 + ht * .15) * (1 + (cast ? Math.max(0, .2 - G.comboT) * 2.2 : 0));
    for (let k = 0; k < 3; k++) { const m = this.hook[k]; m.visible = k === ht; if (k === ht) { m.position.set(G.hx, -hyW, 1.5); m.scale.setScalar(bn); m.rotation.set(0, Math.sin(rt * 1.3) * .5, 0); } }
    { this.boat ? this.tip.set(62, 78 + (cast ? -2 : 2), 0).applyMatrix4(this.boat.matrixWorld.compose(this.boat.position, this.boat.quaternion, this.boat.scale)) : this.tip.set(h.TIPX, 78, 0);
      const tx = this.tip.x, tyW = -this.tip.y, hx = G.hx, hy = hyW - 9, cx = (h.TIPX + hx) / 2 + (cast ? (hx - h.TIPX) * .2 : 0), cy = (tyW + hy) / 2 + (G.duel ? 0 : 10), wl = (1.6 + lt * .5) / 2, P = this.lineP;
      for (let k = 0; k <= 16; k++) { const u = k / 16, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u, x = a * tx + b * cx + c * hx, y = a * tyW + b * cy + c * hy;
        const dx = 2 * (1 - u) * (cx - tx) + 2 * u * (hx - cx), dy = 2 * (1 - u) * (cy - tyW) + 2 * u * (hy - cy), l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * wl, ny = dx / l * wl, o = k * 6;
        P[o] = x + nx; P[o + 1] = -(y + ny); P[o + 2] = .5; P[o + 3] = x - nx; P[o + 4] = -(y - ny); P[o + 5] = .5; }
      (this.line.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
      const lc = G.duel ? (Math.sin(rt * 30) > 0 ? 0xff8a80 : 0xffffff) : LINEC[lt]; (this.lineMat.uniforms.uColor.value as Color).setHex(lc); }
    // ---- desenha: água no alvo pequeno, depois a cena
    const r = this.r; r.info.reset();
    r.setRenderTarget(this.rt); r.render(this.wScene, this.oCam); r.setRenderTarget(null); r.render(this.scene, this.cam);
    const inf = this.info; inf.calls = r.info.render.calls; inf.tris = r.info.render.triangles; inf.programs = r.info.programs ? r.info.programs.length : 0; inf.geometries = r.info.memory.geometries; inf.ms = performance.now() - t0;
  }
}
const yawOf = (face: number) => -YAW + (1 - Math.max(-1, Math.min(1, face))) * .5 * (-Math.PI + 2 * YAW);
