/* Modelos 3D procedurais do Desce Anzol.
   Convenção: unidades do mundo do jogo, y para cima (o renderizador inverte o y do jogo), cabeça do peixe em +x, lado
   da câmera em +z. Triângulos sem índice, com cores por face e normais suavizadas nas curvas.
   Atributo aSwim por vértice: x = posição ao longo do corpo (0 focinho, 1 ponta da cauda), y = peso de flexão (nadadeira
   peitoral, tentáculo, folha), z = tipo (0 iluminado, 1 sem luz, 2 faísca, 3 cor da instância, 4 bandeira, 5 vara),
   w = livre (comprimento do corpo nos peixes, fase nos tentáculos e faíscas). */
import { BufferGeometry, Float32BufferAttribute } from 'three';

export type V3 = [number, number, number];
export type RGB = [number, number, number];
export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const shade = (c: RGB, a: number): RGB => (a < 0 ? [c[0] * (1 + a), c[1] * (1 + a), c[2] * (1 + a)] : [c[0] + (1 - c[0]) * a, c[1] + (1 - c[1]) * a, c[2] + (1 - c[2]) * a]);
export const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** mesma saturação extra (1,3x) que o 2D aplica nos peixes comuns (vivid em game.js) */
export const vivid = (c: RGB, k = 1.3): RGB => { const l = (c[0] + c[1] + c[2]) / 3; return [c[0], c[1], c[2]].map(x => Math.max(0, Math.min(1, l + (x - l) * k))) as RGB; };
export const hash = (k: number) => { const v = Math.sin(k * 127.1 + 3.3) * 43758.5453; return v - Math.floor(v); };

/** Montador de geometria: triângulos soltos com cor e aSwim por vértice. */
export class GB {
  p: number[] = []; c: number[] = []; a: number[] = [];
  ty = 0; w = 0;
  v(q: V3, col: RGB, flex = 0) { this.p.push(q[0], q[1], q[2]); this.c.push(col[0], col[1], col[2]); this.a.push(0, flex, this.ty, this.w); }
  tri(a: V3, b: V3, c: V3, ca: RGB, cb: RGB = ca, cc: RGB = ca, fa = 0, fb = fa, fc = fa) { this.v(a, ca, fa); this.v(b, cb, fb); this.v(c, cc, fc); }
  /** nadadeiras, velas e folhas: os materiais desenham os dois lados (DoubleSide). */
  tri2(a: V3, b: V3, c: V3, ca: RGB, cb: RGB = ca, cc: RGB = ca, fa = 0, fb = fa, fc = fa) { this.tri(a, b, c, ca, cb, cc, fa, fb, fc); }
  quad(a: V3, b: V3, c: V3, d: V3, col: RGB, col2: RGB = col) { this.tri(a, b, c, col, col, col2); this.tri(a, c, d, col, col2, col2); }
  /** caixa alinhada aos eixos (x0..x1, y0..y1, z0..z1), cores por face: [frente(+z), topo, lados, fundo] */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: RGB, top: RGB = col, side: RGB = col) {
    const P = (x: number, y: number, z: number): V3 => [x, y, z];
    this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col); // +z
    this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), shade(col, -.15)); // -z
    this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), top); // topo
    this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), shade(col, -.3)); // fundo
    this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), side); // +x
    this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), side); // -x
  }
  /** tubo de n lados ao longo de uma lista de pontos (raio por ponto), com tampas */
  tube(pts: V3[], rad: number[], n: number, col: (i: number, j: number) => RGB, cap = true) {
    const rings: V3[][] = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // base ortonormal: u perpendicular à direção no plano xy, v = z (quase sempre)
      let ux = -dy, uy = dx, uz = 0; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      const r: V3[] = [];
      for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, c = Math.cos(a) * rad[i], s = Math.sin(a) * rad[i]; r.push([p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s]); }
      rings.push(r);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j]; this.quad(a, d, c, b, col(i, j)); }
    if (cap) { const f = rings[0], l = rings[rings.length - 1], p0 = pts[0], p1 = pts[pts.length - 1];
      for (let j = 0; j < n; j++) { this.tri(p0, f[j], f[(j + 1) % n], col(0, j)); this.tri(p1, l[(j + 1) % n], l[j], col(rings.length - 2, j)); } }
  }
  /** disco de n lados virado para +z (ou -z com dir=-1), com o centro levemente para fora (bombeado) */
  disc(cx: number, cy: number, cz: number, r: number, n: number, col: RGB, dir = 1, bulge = 0, rot = 0) {
    const c: V3 = [cx, cy, cz + dir * bulge];
    for (let j = 0; j < n; j++) { const a0 = rot + j / n * Math.PI * 2, a1 = rot + (j + 1) / n * Math.PI * 2;
      const p0: V3 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cz], p1: V3 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, cz];
      if (dir > 0) this.tri(c, p0, p1, col); else this.tri(c, p1, p0, col); }
  }
  /** esfera low-poly (n gomos x m anéis), escala por eixo */
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, n: number, m: number, col: (y: number) => RGB) {
    const P = (i: number, j: number): V3 => { const t = i / m * Math.PI, a = j / n * Math.PI * 2; return [cx + Math.sin(t) * Math.cos(a) * rx, cy + Math.cos(t) * ry, cz + Math.sin(t) * Math.sin(a) * rz]; };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j), yc = Math.cos((i + .5) / m * Math.PI);
      if (i === 0) this.tri(a, c, d, col(yc)); else if (i === m - 1) this.tri(a, b, d, col(yc)); else this.quad(a, b, c, d, col(yc)); }
  }
  geo(sFn?: (x: number, y: number, z: number) => number): BufferGeometry {
    if (sFn) for (let i = 0; i < this.a.length / 4; i++) this.a[i * 4] = sFn(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setAttribute('aSwim', new Float32BufferAttribute(this.a, 4));
    // Normais comuns aos vértices coincidentes. O casco e a cabine mantêm
    // arestas vivas, enquanto as curvas recebem luz contínua, sem degraus.
    g.computeVertexNormals();
    const normals=g.getAttribute('normal'), byPoint=new Map<string,number[]>();
    for(let i=0;i<normals.count;i++){
      const j=i*3;
      const key=Math.round(this.p[j]*1000)+','+Math.round(this.p[j+1]*1000)+','+Math.round(this.p[j+2]*1000);
      const group=byPoint.get(key);
      if(group)group.push(i);else byPoint.set(key,[i]);
    }
    const raw=normals.array.slice();
    for(const group of byPoint.values())for(const i of group){
      let x=0,y=0,z=0;
      for(const j of group){
        const a=raw[3*j],b=raw[3*j+1],c=raw[3*j+2];
        if(raw[3*i]*a+raw[3*i+1]*b+raw[3*i+2]*c>.32){x+=a;y+=b;z+=c;}
      }
      const l=Math.hypot(x,y,z)||1;
      normals.setXYZ(i,x/l,y/l,z/l);
    }
    return g;
  }
}

/* ================= PEIXES ================= */
export interface FishDef { id: string; w: number; h: number; c1: string; c2: string; c3?: string; feat: string; junk?: boolean }
type Key = [number, number, number, number, number]; // xf (fração do comprimento, +0,5 focinho), topo, base (em meia-altura), largura (em meia-espessura), centro y
interface Fin { x0: number; x1: number; h: number; sw: number; saw?: boolean }
interface Shape {
  keys: Key[]; thick: number; tail: 'fork' | 'round' | 'moon' | 'square' | 'shark'; tailH: number;
  dorsal: Fin[]; anal: Fin[]; pect: number; pelvic: boolean; eye: number; iris: string;
  pal?: (fx: number, band: number, i: number, j: number, base: RGB) => RGB | null;
  extra?: (b: GB, k: Ctx) => void; finlets?: boolean; brow?: boolean;
}
interface Ctx { L: number; hh: number; hw: number; top: (x: number) => number; bot: (x: number) => number; wid: (x: number) => number; yc: (x: number) => number; C: { back: RGB; side: RGB; low: RGB; belly: RGB; fin: RGB; dark: RGB } }

const GENERIC: Key[] = [[.5, 0, 0, 0, -.04], [.43, .42, .36, .4, -.02], [.32, .76, .66, .72, 0], [.16, .97, .9, .92, 0], [0, 1, .94, .95, 0], [-.15, .88, .8, .82, 0], [-.29, .58, .52, .55, 0], [-.42, .22, .22, .25, 0]];
const base = (o: Partial<Shape>): Shape => Object.assign({ keys: GENERIC, thick: .46, tail: 'fork', tailH: 1, dorsal: [{ x0: .14, x1: -.16, h: .9, sw: -.05 }], anal: [{ x0: -.14, x1: -.3, h: .55, sw: -.04 }], pect: 1, pelvic: true, eye: 1, iris: '#2c5470' }, o);
const bandDark = (c: RGB, k = -.45) => shade(c, k);

/** Formas escritas à mão para as espécies do protótipo; as outras usam a forma genérica guiada pelos dados (feat). */
const SHAPES: Record<string, Shape> = {
  // Lambari: corpo prateado e fino, nadadeiras amarelo-alaranjadas, mancha escura atrás da guelra e faixa escura no pedúnculo
  lambari: base({ keys: [[.5, 0, 0, 0, -.04], [.4, .55, .45, .5, 0], [.25, .9, .76, .85, 0], [.05, 1, .86, .9, 0], [-.15, .86, .72, .76, 0], [-.3, .5, .45, .46, 0], [-.42, .24, .22, .22, 0]], thick: .42, tailH: 1.15, eye: 1.2,
    dorsal: [{ x0: .02, x1: -.12, h: 1.1, sw: -.06 }], anal: [{ x0: -.1, x1: -.33, h: .7, sw: -.04 }],
    pal: (fx, band, i, j, b) => (fx > .1 && fx < .2 && band === 1 ? hex('#1d272c') : fx < -.31 && band >= 1 && band <= 2 ? hex('#22292c') : null) }),
  // Tilápia: corpo alto, barras verticais fracas, dorsal longa serrilhada, cauda reta
  tilapia: base({ keys: [[.5, 0, 0, 0, -.1], [.42, .5, .4, .45, -.05], [.3, .85, .7, .8, 0], [.12, 1, .88, .92, 0], [-.08, 1, .88, .9, 0], [-.25, .78, .68, .7, 0], [-.42, .32, .3, .3, 0]], thick: .4, tail: 'square', tailH: 1.05,
    dorsal: [{ x0: .26, x1: -.36, h: .62, sw: -.04, saw: true }], anal: [{ x0: -.08, x1: -.36, h: .6, sw: -.05 }],
    pal: (fx, band, i, j, b) => (band <= 2 && i >= 3 && i <= 11 && i % 2 === 1 ? shade(b, -.28) : null) }),
  // Pacu: disco alto e escuro, barriga vermelho-alaranjada, nadadeira adiposa
  pacu: base({ keys: [[.5, 0, 0, 0, -.1], [.43, .5, .46, .4, -.05], [.32, .9, .82, .7, 0], [.15, 1.05, .98, .85, 0], [-.02, 1.05, .98, .85, 0], [-.2, .86, .8, .7, 0], [-.34, .5, .46, .4, 0], [-.42, .22, .2, .22, 0]], thick: .36, tailH: 1.1,
    dorsal: [{ x0: .02, x1: -.14, h: .55, sw: -.05 }, { x0: -.3, x1: -.36, h: .3, sw: -.03 }], anal: [{ x0: -.12, x1: -.34, h: .5, sw: -.04 }],
    pal: (fx, band, i, j, b) => (band === 2 ? mixc(b, hex('#f0625a'), .55) : null) }),
  // Tucunaré: verde-amarelo, 3 barras escuras, nadadeiras de baixo laranja, ocelo na cauda, boca grande
  tucunare: base({ keys: [[.5, 0, 0, 0, -.1], [.4, .5, .52, .46, -.02], [.25, .82, .8, .76, 0], [.05, .98, .9, .88, 0], [-.15, .92, .82, .8, 0], [-.3, .6, .55, .55, 0], [-.42, .3, .28, .3, 0]], thick: .44, tail: 'round', tailH: 1.1,
    dorsal: [{ x0: .2, x1: -.04, h: .6, sw: -.03, saw: true }, { x0: -.06, x1: -.3, h: .8, sw: -.05 }], anal: [{ x0: -.12, x1: -.32, h: .6, sw: -.04 }],
    pal: (fx, band, i, j, b) => (band <= 1 && (i === 4 || i === 7 || i === 10) ? hex('#2b3810') : null),
    extra: (b, k) => { // ocelo: anel laranja com miolo preto nos dois lados da cauda
      const x = -.56 * k.L; for (const d of [1, -1]) { b.disc(x, 0, d * .25, k.hh * .42, 6, hex('#ff8a1f'), d); b.disc(x, 0, d * .45, k.hh * .25, 6, hex('#141a0a'), d); } } }),
  // Pirarucu: comprido e roliço, cabeça achatada, metade de trás com escamas vermelhas, dorsal e anal lá atrás
  pirarucu: base({ keys: [[.5, 0, 0, 0, -.05], [.44, .4, .4, .55, -.05], [.32, .74, .68, .85, 0], [.15, .9, .82, .95, 0], [-.05, .95, .85, .95, 0], [-.22, .86, .78, .82, 0], [-.34, .62, .58, .6, 0], [-.42, .36, .35, .36, 0]], thick: .8, tail: 'round', tailH: .95,
    dorsal: [{ x0: -.18, x1: -.4, h: .55, sw: -.02 }], anal: [{ x0: -.18, x1: -.4, h: .5, sw: -.02 }], pect: .8,
    pal: (fx, band, i, j, b) => (fx < -.02 && band <= 2 && (i + j) % 2 === 0 ? hex('#c62828') : fx < -.02 && band <= 2 ? mixc(b, hex('#c62828'), .35) : null) }),
  // Sardinha: fina, dorso azul, lateral prateada, fileira de pintas escuras
  sardinha: base({ keys: [[.5, 0, 0, 0, -.03], [.4, .5, .44, .5, 0], [.25, .86, .78, .85, 0], [.05, .95, .88, .9, 0], [-.15, .84, .76, .78, 0], [-.3, .5, .46, .46, 0], [-.42, .22, .2, .22, 0]], thick: .5, tailH: 1.25,
    dorsal: [{ x0: .04, x1: -.1, h: .9, sw: -.05 }], anal: [{ x0: -.2, x1: -.32, h: .4, sw: -.03 }],
    pal: (fx, band, i, j, b) => (band === 1 && i % 3 === 1 && fx > -.3 ? hex('#21375a') : null) }),
  // Atum: torpedo, dorso azul-escuro, pínulas amarelas, cauda em meia-lua
  atum: base({ keys: [[.5, 0, 0, 0, 0], [.42, .45, .42, .5, 0], [.28, .82, .75, .8, 0], [.1, 1, .92, .95, 0], [-.1, .95, .85, .9, 0], [-.26, .6, .55, .6, 0], [-.38, .25, .24, .28, 0], [-.42, .16, .16, .2, 0]], thick: .74, tail: 'moon', tailH: 1.45,
    dorsal: [{ x0: .14, x1: -.02, h: .55, sw: -.05 }, { x0: -.08, x1: -.16, h: .8, sw: -.06 }], anal: [{ x0: -.1, x1: -.17, h: .7, sw: -.06 }], pect: 1.4, finlets: true,
    pal: (fx, band, i, j, b) => (band === 0 ? hex('#16305e') : null) }),
  // Marlim: bico, vela dorsal alta, listras claras
  marlim: base({ keys: [[.5, 0, 0, 0, -.02], [.42, .4, .36, .5, 0], [.28, .76, .66, .78, 0], [.1, .95, .84, .92, 0], [-.1, .9, .78, .86, 0], [-.27, .56, .5, .55, 0], [-.42, .2, .2, .24, 0]], thick: .6, tail: 'moon', tailH: 1.5,
    dorsal: [{ x0: .3, x1: -.2, h: 1.7, sw: -.05 }], anal: [{ x0: -.16, x1: -.3, h: .7, sw: -.05 }],
    pal: (fx, band, i, j, b) => (band >= 1 && band <= 2 && i % 2 === 0 && i > 2 ? mixc(b, hex('#bfe4ff'), .55) : null) }),
};

// Perigos que reaproveitam o corpo de peixe
const PIRANHA_SH = base({ keys: [[.5, 0, 0, 0, -.18], [.42, .5, .7, .45, -.08], [.3, .9, .98, .72, 0], [.12, 1.05, 1.02, .85, 0], [-.05, 1, .95, .82, 0], [-.22, .78, .72, .66, 0], [-.42, .26, .24, .25, 0]], thick: .44, tailH: 1.05, brow: true, iris: '#c62828',
  dorsal: [{ x0: .02, x1: -.16, h: .6, sw: -.05 }], anal: [{ x0: -.1, x1: -.3, h: .55, sw: -.04 }],
  pal: (fx, band, i, j, b) => (band >= 2 ? hex(band === 2 ? '#d8402f' : '#b71c1c') : null),
  extra: (b, k) => teeth(b, k, .47, .3, 5) });
const SHARK_SH = base({ keys: [[.5, 0, 0, 0, -.16], [.4, .42, .32, .45, -.1], [.25, .75, .6, .75, -.02], [.08, .95, .8, .9, 0], [-.1, .9, .72, .85, 0], [-.25, .62, .48, .6, 0], [-.36, .3, .25, .3, 0], [-.42, .2, .18, .2, 0]], thick: .8, tail: 'shark', tailH: 1.3, brow: true, iris: '#3b2a1a', eye: .8,
  dorsal: [{ x0: .08, x1: -.12, h: 1.7, sw: -.14 }, { x0: -.3, x1: -.35, h: .45, sw: -.03 }], anal: [{ x0: -.3, x1: -.35, h: .4, sw: -.03 }], pect: 2.4, pelvic: false,
  extra: (b, k) => { teeth(b, k, .44, .42, 6); // guelras: 3 frisos escuros de cada lado
    for (const d of [1, -1]) for (let g = 0; g < 3; g++) { const x = (.2 - g * .035) * k.L, z = d * (k.hw * k.wid(x) * .97 + .3), y0 = k.hh * .35, y1 = -k.hh * .3; b.quad([x, y1, z], [x + 1, y1, z], [x + .4, y0, z], [x - .6, y0, z], hex('#2c3e48')); } } });

function teeth(b: GB, k: Ctx, xf: number, yf: number, n: number) {
  const W = hex('#f7f7f2');
  for (const d of [1, -1]) for (let i = 0; i < n; i++) { const x = (xf - i * .03) * k.L, y = -yf * k.hh * (1 - i * .05), z = d * (k.hw * k.wid(x) * .9 + .2), s = k.hh * .13;
    if (d > 0) b.tri([x - s * .5, y, z], [x + s * .5, y, z], [x, y - s, z], W); else b.tri([x + s * .5, y, z], [x - s * .5, y, z], [x, y - s, z], W); }
}

function lerpKeys(keys: Key[], xf: number): Key {
  if (xf >= keys[0][0]) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (xf <= a[0] && xf >= b[0]) { const t = (a[0] - xf) / (a[0] - b[0]), s = t * t * (3 - 2 * t) * .35 + t * .65; return [xf, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s, a[4] + (b[4] - a[4]) * s]; } }
  return keys[keys.length - 1];
}

/** Peixe: corpo por seções transversais de 8 lados, nadadeiras e cauda separadas, olhos em camadas. */
export function buildFish(def: FishDef, kind: 'fish' | 'piranha' | 'shark' = 'fish', palOver?: Partial<Ctx['C']>): BufferGeometry {
  const ft = def.feat || '';
  const sh: Shape = kind === 'piranha' ? PIRANHA_SH : kind === 'shark' ? SHARK_SH : SHAPES[def.id] || genericShape(def);
  const L = def.w, hh = def.h * (ft.includes('flat') ? .34 : .5), hw = hh * sh.thick;
  const c1 = vivid(hex(def.c1)), c2 = vivid(hex(def.c2)), c3 = def.c3 ? vivid(hex(def.c3)) : shade(c1, .55);
  const C = Object.assign({ back: shade(c1, -.32), side: c1, low: mixc(c1, c3, .5), belly: c3, fin: c2, dark: shade(c1, -.6) }, palOver || {});
  const K = sh.keys;
  const ctx: Ctx = { L, hh, hw, C, top: x => lerpKeys(K, x / L)[1], bot: x => lerpKeys(K, x / L)[2], wid: x => lerpKeys(K, x / L)[3], yc: x => lerpKeys(K, x / L)[4] };
  const b = new GB(); b.w = L;
  const N = 8, NS = 14, xs: number[] = [];
  for (let i = 0; i < NS; i++) xs.push(.46 - i * (.88 / (NS - 1)));
  const rings: V3[][] = xs.map(xf => { const k = lerpKeys(K, xf), r: V3[] = [];
    for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); r.push([xf * L, (k[4] + (ca >= 0 ? k[1] : k[2]) * ca) * hh, k[3] * hw * sa]); } return r; });
  const bandOf = (j: number) => (j === 0 || j === 7 ? 0 : j === 1 || j === 6 ? 1 : j === 2 || j === 5 ? 2 : 3);
  const bandC = [C.back, C.side, C.low, C.belly];
  const faceC = (i: number, j: number) => { const band = bandOf(j), fx = (xs[i] + xs[Math.min(NS - 1, i + 1)]) / 2, bc = bandC[band];
    const o = sh.pal && sh.pal(fx, band, i, j < 4 ? j : 7 - j, bc); if (o) return o;
    if (ft.includes('spots') && band <= 2 && hash(i * 13 + (j < 4 ? j : 7 - j) * 7 + L) < .22) return shade(bc, -.38);
    if (ft.includes('stripes') && band <= 2 && i >= 3 && i <= 11 && i % 3 === 0) return shade(bc, -.3);
    return bc; };
  // focinho
  const nose: V3 = [.5 * L, K[0][4] * hh, 0];
  for (let j = 0; j < N; j++) b.tri(nose, rings[0][(j + 1) % N], rings[0][j], j === 3 || j === 4 ? shade(C.belly, -.1) : faceC(0, j));
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < N; j++) { const a = rings[i][j], bb = rings[i][(j + 1) % N], c = rings[i + 1][(j + 1) % N], d = rings[i + 1][j]; const col = faceC(i, j); b.tri(a, bb, c, col); b.tri(a, c, d, col); }
  const last = rings[NS - 1], tc: V3 = [xs[NS - 1] * L - 1, 0, 0];
  for (let j = 0; j < N; j++) b.tri(tc, last[j], last[(j + 1) % N], C.fin);
  // cauda
  const fin = C.fin, finD = shade(fin, -.18), finL = shade(fin, .28), tH = hh * sh.tailH, x0 = -.4 * L;
  if (sh.tail === 'fork' || sh.tail === 'moon' || sh.tail === 'square') {
    const tip = sh.tail === 'moon' ? -.76 : sh.tail === 'square' ? -.7 : -.73, notch = sh.tail === 'moon' ? -.56 : sh.tail === 'square' ? -.67 : -.6, th = sh.tail === 'moon' ? 1.25 : sh.tail === 'square' ? .95 : 1.12;
    const A: V3 = [x0, .2 * hh, 0], B: V3 = [tip * L, th * tH, 0], Cn: V3 = [notch * L, 0, 0], D: V3 = [tip * L, -th * tH, 0], E: V3 = [x0, -.2 * hh, 0];
    b.tri2(A, B, Cn, finD, finL, fin); b.tri2(A, Cn, E, finD, fin, finD); b.tri2(E, Cn, D, finD, fin, finL);
    if (sh.tail === 'moon') { const B2: V3 = [(tip + .08) * L, th * tH * .55, 0], D2: V3 = [(tip + .08) * L, -th * tH * .55, 0]; b.tri2(A, B2, B, finD, fin, finL); b.tri2(E, D, D2, finD, finL, fin); }
  } else if (sh.tail === 'round') {
    const n = 6, cx = -.42 * L, R = .3 * L;
    for (let k = 0; k < n; k++) { const a0 = Math.PI * (.62 + k / n * .76), a1 = Math.PI * (.62 + (k + 1) / n * .76);
      b.tri2([x0, 0, 0], [cx + Math.cos(a0) * R, Math.sin(a0) * tH * 1.1, 0], [cx + Math.cos(a1) * R, Math.sin(a1) * tH * 1.1, 0], finD, finL, finL); }
  } else { // tubarão: lobo de cima longo
    const A: V3 = [x0, .18 * hh, 0], B: V3 = [-.8 * L, 1.55 * tH, 0], Cn: V3 = [-.58 * L, .02 * hh, 0], D: V3 = [-.66 * L, -.85 * tH, 0], E: V3 = [x0, -.18 * hh, 0];
    b.tri2(A, B, Cn, finD, finL, fin); b.tri2(A, Cn, E, finD, fin, finD); b.tri2(E, Cn, D, finD, fin, finL);
  }
  // nadadeiras dorsais e anais (finas, duas faces)
  const finStrip = (f: Fin, up: boolean) => { const n = 4, P: V3[] = [], Q: V3[] = [];
    for (let k = 0; k <= n; k++) { const t = k / n, xf = f.x0 + (f.x1 - f.x0) * t, x = xf * L, prof = t < .3 ? .35 + t / .3 * .65 : 1 - (t - .3) / .7 * .7, sawk = f.saw && k % 2 ? .78 : 1;
      const y = up ? (ctx.yc(x) + ctx.top(x) * .93) * hh : (ctx.yc(x) - ctx.bot(x) * .93) * hh; P.push([x, y, 0]); Q.push([x + f.sw * L, y + (up ? 1 : -1) * f.h * hh * prof * sawk, 0]); }
    for (let k = 0; k < n; k++) { b.tri2(P[k], P[k + 1], Q[k + 1], finD, finD, finL); b.tri2(P[k], Q[k + 1], Q[k], finD, finL, finL); } };
  sh.dorsal.forEach(f => finStrip(f, true)); sh.anal.forEach(f => finStrip(f, false));
  if (sh.finlets) for (let k = 0; k < 5; k++) { const x = (-.2 - k * .04) * L; for (const up of [true, false]) { const y = up ? ctx.top(x) * .9 * hh : -ctx.bot(x) * .9 * hh, s = hh * .2; b.tri2([x, y, 0], [x - s * .6, y + (up ? s : -s), 0], [x - s, y, 0], hex('#ffc928')); } }
  // peitorais (balançam: peso de flexão na ponta) e pélvica
  const pk = sh.pect;
  for (const d of [1, -1]) { const x = .2 * L, zs = d * (hw * ctx.wid(x) * .9), y = -.2 * hh;
    b.tri2([x, y + hh * .12 * pk, zs], [x - L * .03, y - hh * .12, zs], [x - L * .16 * pk, y - hh * .4 * pk, zs + d * 3 * pk], fin, fin, finL, 0, 0, 1);
    if (sh.pelvic) { const px = .04 * L, py = -ctx.bot(px) * .9 * hh; b.tri2([px, py, d * hw * .3], [px - L * .05, py, d * hw * .3], [px - L * .1, py - hh * .35, d * hw * .5], finD, finD, finL, 0, 0, .6); } }
  // olhos: esclera, íris, pupila e brilho em camadas, sem luz (b.ty = 1)
  b.ty = 1;
  const ex = .28 * L, ey = (ctx.yc(ex) + .18) * hh, er = Math.max(2.4, Math.min(7, hh * .34)) * sh.eye, yt = Math.min(.95, (.18 * hh) / (ctx.top(ex) * hh));
  const ez = hw * ctx.wid(ex) * Math.sqrt(Math.max(.05, 1 - yt * yt));
  for (const d of [1, -1]) { const z = d * (ez + .3);
    b.disc(ex, ey, z, er, 7, hex('#f4f8fa'), d, .35 * er * 0);
    b.disc(ex + er * .18, ey, z + d * .25, er * .64, 7, hex(sh.iris), d);
    b.disc(ex + er * .24, ey, z + d * .45, er * .36, 6, hex('#070d12'), d);
    b.disc(ex + er * .4, ey + er * .26, z + d * .6, er * .16, 5, [1, 1, 1], d);
    if (sh.brow) { const bx0 = ex - er * 1.2, by0 = ey + er * 1.35, bx1 = ex + er * 1.15, by1 = ey + er * .65, t = er * .32, zz = z + d * .7; const q: V3[] = [[bx0, by0, zz], [bx1, by1, zz], [bx1, by1 + t, zz], [bx0, by0 + t, zz]];
      if (d > 0) b.quad(q[0], q[1], q[2], q[3], hex('#16212b')); else b.quad(q[0], q[3], q[2], q[1], hex('#16212b')); } }
  b.ty = 0;
  // boca: risco escuro dos dois lados
  for (const d of [1, -1]) { const z = d * (hw * ctx.wid(.44 * L) * .75 + .2), m0: V3 = [.49 * L, (K[0][4] - .02) * hh, z * .3], m1: V3 = [.4 * L, (K[0][4] - .12) * hh, z], m2: V3 = [.41 * L, (K[0][4] - .22) * hh, z];
    if (d > 0) b.tri(m0, m2, m1, C.dark); else b.tri(m0, m1, m2, C.dark); }
  // acessórios dos dados (feat)
  if (ft.includes('bill')) b.tube([[.46 * L, K[0][4] * hh, 0], [.75 * L, 0, 0], [.98 * L, -.02 * hh, 0]], [hh * .14, hh * .07, .3], 5, () => shade(C.back, .1));
  if (ft.includes('horn')) b.tube([[.44 * L, .2 * hh, 0], [.75 * L, .55 * hh, 0], [1.05 * L, .9 * hh, 0]], [hh * .14, hh * .08, .3], 5, (i, j) => (j % 2 ? hex('#fffdf2') : hex('#d9cfb3')));
  if (ft.includes('whiskers')) { b.ty = 0; for (const d of [1, -1]) for (let k = 0; k < 2; k++) { const z = d * hw * (.3 + k * .3), x0w = .44 * L, y0 = (K[0][4] - .1) * hh; b.tri2([x0w, y0, z], [x0w - 1, y0 - 1.4, z], [(.5 + k * .06) * L, y0 - hh * (.9 + k * .3), z + d * 2], C.dark, C.dark, C.dark, 0, 0, 1); } }
  if (ft.includes('lantern')) { b.tube([[.2 * L, ctx.top(.2 * L) * hh, 0], [.42 * L, ctx.top(.2 * L) * hh + hh * .9, 0], [.64 * L, hh * 1.05, 0]], [1, .7, .5], 4, () => C.dark, false); b.ty = 1; b.ball(.66 * L, hh * 1.05, 0, 3.2, 3.2, 3.2, 6, 4, () => hex('#fff6b0')); b.ty = 0; }
  if (sh.extra) sh.extra(b, ctx);
  // posição ao longo do corpo: 0 no focinho, 1 na ponta da cauda (onda da natação)
  return b.geo(x => Math.max(0, Math.min(1, (.5 * L - x) / (1.25 * L))));
}

function genericShape(def: FishDef): Shape {
  const ft = def.feat || '';
  const deep = def.h / def.w; // peixes altos (peixe-lua, baiacu) ganham corpo de disco
  const keys: Key[] = deep > .7 ? [[.5, 0, 0, 0, -.05], [.43, .6, .55, .5, -.02], [.3, .95, .9, .8, 0], [.12, 1.05, 1, .92, 0], [-.08, 1.02, .98, .9, 0], [-.26, .76, .72, .66, 0], [-.42, .3, .28, .3, 0]] : GENERIC;
  return base({ keys, thick: ft.includes('flat') ? .3 : deep > .7 ? .4 : .48, tail: deep > .7 ? 'round' : ft.includes('bill') ? 'moon' : 'fork', tailH: deep > .7 ? .9 : 1.05,
    dorsal: ft.includes('bill') ? [{ x0: .3, x1: -.15, h: 1.3, sw: -.05 }] : SHAPES.lambari.dorsal.map(f => ({ ...f, x0: .14, x1: -.16, h: .85 })) });
}

/* ================= PERIGOS ================= */
/** Enguia elétrica: tubo de 6 lados ondulando, crista, olho bravo e 3 faíscas que giram e piscam. */
export function buildEel(): BufferGeometry {
  const b = new GB(); b.w = 0;
  // Corpo de 52,8 × 5,28 unidades. A crista e os arcos elétricos ficam fora deste volume.
  const n = 13, pts: V3[] = [], rad = [1.2,2.55,2.64,2.6,2.52,2.44,2.31,2.15,1.98,1.72,1.45,1,.3];
  for (let i = 0; i < n; i++) pts.push([27 - i * 4.4, 0, 0]);
  const top = hex('#2f5f1b'), side = vivid(hex('#7cb342'), 1.1), belly = hex('#d4e9b4');
  b.tube(pts, rad, 6, (i, j) => (j === 1 || j === 2 ? side : j === 0 || j === 3 ? shade(side, -.2) : j === 4 || j === 5 ? (j === 5 ? belly : shade(belly, -.08)) : side));
  // corrige a orientação: o tubo usa u = perpendicular no plano xy; gomos 1-2 ficam em cima
  for (let i = 2; i < 12; i++) { const x0 = pts[i][0], x1 = pts[i + 1][0], y0 = rad[i] * .95, y1 = rad[i + 1] * .95; b.tri2([x0, y0, 0], [x1, y1, 0], [x1 + 1, y1 + 3.2, 0], shade(top, .15), shade(top, .15), shade(side, .2)); }
  b.ty = 1;
  for (const d of [1, -1]) { const x = 21, y = .68, z = d * 2.43, r = 1.52; b.disc(x, y, z, r, 7, hex('#f4f8fa'), d); b.disc(x + .5, y, z + d * .25, r * .64, 7, hex('#9a6a00'), d); b.disc(x + .7, y, z + d * .45, r * .36, 6, hex('#070d12'), d);
    const zz = z + d * .7, q: V3[] = [[x - r * 1.2, y + r * 1.35, zz], [x + r * 1.15, y + r * .6, zz], [x + r * 1.15, y + r * .95, zz], [x - r * 1.2, y + r * 1.7, zz]]; if (d > 0) b.quad(q[0], q[1], q[2], q[3], hex('#16212b')); else b.quad(q[0], q[3], q[2], q[1], hex('#16212b')); }
  // faíscas: zigue-zague de 14 a 25 u, giradas no shader (b.w = ângulo de base)
  b.ty = 2; const Y = hex('#fff59d');
  for (let k = 0; k < 3; k++) { b.w = k * 2.1; const z = 6; const zz: [number, number][] = [[14, 0], [18, 2.6], [17.5, -1.2], [21.5, 1.2], [25, -.6]];
    for (let q = 0; q < zz.length - 1; q++) { const [x0, y0] = zz[q], [x1, y1] = zz[q + 1]; b.quad([x0, y0 - .9, z], [x1, y1 - .9, z], [x1, y1 + .9, z], [x0, y0 + .9, z], Y); } }
  b.ty = 0; b.w = 0;
  return b.geo(x => Math.max(0, Math.min(1, (27 - x) / 54)));
}

/** Água-viva: sino de 8 gomos com borda recortada, 5 tentáculos que balançam e olhos bravos. Paleta por mar. */
export function buildJelly(C: string[]): BufferGeometry {
  const b = new GB();
  const c0 = hex(C[0]), c1 = hex(C[1]), c2 = hex(C[2]), N = 8;
  const rings: [number, number][] = [[19, 0], [17.5, 7], [13, 13.5], [7, 16.8], [2.5, 17.5]];
  const P = (r: number, y: number, j: number, scal = 1): V3 => { const a = (j + .5) / N * Math.PI * 2; return [Math.cos(a) * r * scal, y, Math.sin(a) * r * scal]; };
  const ringC = [shade(c0, .45), shade(c0, .2), c0, mixc(c0, c1, .5), c1];
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const [y0, r0] = rings[i], [y1, r1] = rings[i + 1];
    if (i === 0) b.tri([0, y0, 0], P(r1, y1, j + 1), P(r1, y1, j), ringC[1]); else b.quad(P(r0, y0, j), P(r0, y0, j + 1), P(r1, y1, j + 1), P(r1, y1, j), ringC[i + 1]); }
  // borda recortada e parte de baixo côncava (escura)
  for (let j = 0; j < N; j++) { const r = rings[4][1], y = rings[4][0]; const mid = P(r * 1.02, y - 2.6, j + .5 - .5); b.tri(P(r, y, j), P(r, y, j + 1), [mid[0], mid[1], mid[2]], c1);
    b.quad(P(r, y, j + 1), P(r, y, j), P(9, 5.5, j), P(9, 5.5, j + 1), c2); b.tri(P(9, 5.5, j + 1), P(9, 5.5, j), [0, 7.5, 0], shade(c2, -.2)); }
  // tentáculos: tiras finas, peso de flexão cresce para baixo, b.w = fase
  for (let k = 0; k < 5; k++) { b.w = k * 1.3; const x = (k - 2) * 5.5, z = (k % 2 ? 3 : -2), col = k % 2 ? c0 : c1, n = 5;
    for (let s = 0; s < n; s++) { const y0 = 2 - s * 5.6, y1 = y0 - 5.6, w0 = 1.8 * (1 - s / n * .6), w1 = 1.8 * (1 - (s + 1) / n * .6);
      b.tri2([x - w0, y0, z], [x + w0, y0, z], [x + w1, y1, z], col, col, shade(col, .2), s / n, s / n, (s + 1) / n); b.tri2([x - w0, y0, z], [x + w1, y1, z], [x - w1, y1, z], col, shade(col, .2), shade(col, .2), s / n, (s + 1) / n, (s + 1) / n); } }
  b.w = 0; b.ty = 1;
  for (const d of [1, -1]) { const x = d * 6, y = 8, z = Math.sqrt(16 * 16 - 36) * .92, r = 3.1;
    b.disc(x, y, z, r, 7, hex('#f4f8fa'), 1); b.disc(x - d * .3, y, z + .25, r * .64, 7, hex(C[2]), 1); b.disc(x - d * .4, y, z + .45, r * .36, 6, hex('#070d12'), 1); b.disc(x - d * .1, y + .9, z + .6, r * .15, 5, [1, 1, 1], 1);
    const zz = z + .7, x0 = x + d * r * 1.25, x1 = x - d * r * 1.15; const q: V3[] = [[x0, y + r * 1.5, zz], [x1, y + r * .75, zz], [x1, y + r * 1.1, zz], [x0, y + r * 1.85, zz]]; if (d < 0) b.quad(q[0], q[1], q[2], q[3], hex('#16212b')); else b.quad(q[0], q[3], q[2], q[1], hex('#16212b')); }
  b.ty = 0;
  return b.geo();
}

/* ================= LIXO (modelos genéricos coloridos) ================= */
export function buildJunk(id: string): BufferGeometry {
  const b = new GB();
  if (id === 'pneu') { const R = 10, r = 4.6, n = 12, m = 6; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (i: number, j: number): V3 => { const a = i / n * Math.PI * 2, c = j / m * Math.PI * 2; return [Math.cos(a) * (R + Math.cos(c) * r), Math.sin(a) * (R + Math.cos(c) * r), Math.sin(c) * r]; };
      b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), j === 0 || j === m - 1 ? hex(i % 2 ? '#56656d' : '#3d4a51') : hex('#2a3439')); } }
  else if (id === 'garrafa' || id === 'lata') { const g = id === 'garrafa', col = hex(g ? '#5cae5f' : '#cfd8dc'), band = hex(g ? '#fff3c4' : '#e53935');
    const pts: V3[] = g ? [[-14, 0, 0], [-6, 0, 0], [2, 0, 0], [6, 0, 0], [9, 0, 0], [15, 0, 0], [17, 0, 0]] : [[-12, 0, 0], [-4, 0, 0], [4, 0, 0], [12, 0, 0]];
    const rad = g ? [5.5, 5.8, 5.8, 5.2, 2.6, 2.4, 2.4] : [7.5, 7.5, 7.5, 7.5];
    b.tube(pts, rad, 8, i => (g ? (i === 1 ? band : i === 5 ? hex('#a1887f') : col) : i === 1 ? band : col)); }
  else if (id === 'patinho') { const y = hex('#fdd835'); b.ball(-1, -2, 0, 12, 8, 9, 8, 5, k => shade(y, k * .15)); b.ball(7, 8, 0, 6.5, 6.5, 6.5, 8, 5, k => shade(y, k * .12));
    b.tube([[12, 7.5, 0], [17, 7, 0], [20, 7.2, 0]], [2.4, 1.8, .4], 5, () => hex('#ff7043')); b.ty = 1; for (const d of [1, -1]) { b.disc(9.5, 10, d * 5.6, 1.6, 6, hex('#070d12'), d); } b.ty = 0; }
  else if (id === 'bau') { const w = hex('#8d5a3b'), g = hex('#ffc21f'); b.box(-14, 14, -10, 4, -9, 9, w, shade(w, .1), shade(w, -.1)); b.box(-14.5, 14.5, 3, 6, -9.5, 9.5, g); b.tube([[-14, 6, 0], [14, 6, 0]], [9, 9], 8, (i, j) => (j < 4 ? shade(w, .15) : w)); b.box(-2.5, 2.5, -1, 6, 9, 10, g); }
  else { const cols: Record<string, [string, string]> = { chinelo: ['#1e88e5', '#bbdefb'], celular: ['#263238', '#3f7fd1'], bota: ['#795548', '#4e342e'], dentadura: ['#f48fb1', '#ffffff'] };
    const [a, c] = cols[id] || ['#90a4ae', '#607d8b'], A = hex(a), Cc = hex(c);
    if (id === 'chinelo') { b.box(-16, 16, -3, 2, -6, 6, A, Cc, A); b.tube([[-4, 2, 0], [3, 8, 0], [10, 2, 0]], [1.2, 1.2, 1.2], 4, () => [1, 1, 1]); }
    else if (id === 'celular') { b.box(-8, 8, -14, 14, -2, 2, A); b.box(-6.5, 6.5, -11, 10, 2, 2.3, Cc); }
    else if (id === 'bota') { b.box(-7, 5, -8, 14, -6, 6, A, shade(A, .1)); b.box(-7, 14, -14, -6, -6, 6, A, shade(A, .1)); b.box(-7.5, 14.5, -15, -13, -6.5, 6.5, Cc); }
    else { b.ball(0, -1, 0, 14, 6, 8, 8, 4, () => A); for (let i = -3; i <= 3; i++) b.box(i * 3.8 - 1.6, i * 3.8 + 1.6, -1, 3.5, 6, 8.5, Cc); }
  }
  return b.geo();
}

/* ================= BARCO, PESCADOR, ANZOL ================= */
export interface Skin { hull: string; trim: string; flag?: string }
/** Bento. As partes usam a mesma malha e giram nas juntas em OBJ_VS.
 * A origem acompanha a inclinação e o balanço do barco. */
export function buildFisher(): BufferGeometry {
  const b = new GB(), parts: number[] = [];
  let part = 0;
  function joint(next: number) {
    while (parts.length < b.p.length / 3) parts.push(part);
    part = next;
  }
  const tan = hex('#ef9d62'), ink = hex('#192736'), red = hex('#ea552a');
  const wool = hex('#008881'), gold = hex('#ffb534'), white = hex('#fff1d3');
  const ball = (x:number,y:number,z:number,a:number,d:number,e:number,c:RGB,n=9) =>
    b.ball(x,y,z,a,d,e,n,Math.ceil(n*.5),k=>shade(c,-.14+.17*k));
  const tube = (p:V3[],r:number[],c:RGB) => b.tube(p,r,7,()=>c,true);
  // Colete acolchoado, cinto, bolso e mão de apoio, presa à vara.
  tube([[20,17,3],[20,28,3],[20,40,3],[20,45,3]], [10,12,12,7], red);
  tube([[18,18,13],[17,31,14.7],[15,41,13],[17,45,10]],[2,2,2,2],ink);
  b.box(23,30,22,30,11,15,hex('#c13a1c'),gold);
  b.box(23,30,27,30,14.5,15.5,gold);
  tube([[25,38,-1],[33,30,-2],[40,39,3]],[4.2,3.4,2.5],tan);
  ball(40,39,4,3.5,4,3,tan);
  tube([[32,30,5],[42,42,5]],[2.2,1.6],ink);
  ball(39,32,9,5,5,3,ink);
  b.disc(39,32,12.3,3.9,12,hex('#a9d4ce'));
  b.disc(39,32,12.6,2.8,10,ink);
  joint(1); // cabeça
  ball(21,54,4,12.9,13,12,tan,14);
  ball(18.5,49,5,12,9.3,11.1,ink,12);
  ball(24,46,8,10,8,8.5,ink,11);
  ball(19,53,10,6.6,5.9,6,ink);
  ball(14,54,15,3,3.3,2.2,tan);
  ball(14,54,17,1.4,1.5,.6,hex('#b55736'));
  ball(33,54,10,3.6,2.9,3.5,hex('#f78e56'));
  ball(27.7,53,14,4.8,2.5,2.5,hex('#f69661'));
  ball(28.8,55.8,13.8,1.65,2.35,1.8,ink);
  ball(29.3,56.4,15.6,.5,.55,.6,white,6);
  tube([[25,59,15],[27.4,60,14],[30.5,59.5,12]],[1.1,1.25,.75],ink);
  tube([[22.8,48,16],[26,46.9,16.3],[29.5,47.8,15.5]],[.28,1.05,.25],white);
  // Gorro de lã com dobra, pontos da costura e etiqueta.
  ball(18.3,65,3.6,13.8,10.4,13,wool,14);
  ball(20,62.8,4,15,5.5,14,hex('#0aa79b'),14);
  for(let i=-5;i<=5;i++) {
    const a=i*.23, x=20+14*Math.sin(a), z=4+13.6*Math.cos(a);
    tube([[x,61,z],[x+.5,65,z]],[.55,.43],hex('#006b6a'));
  }
  b.box(21,27,60,66,16.7,18.3,gold);
  joint(2); // ombro e cotovelo
  tube([[14,37,12],[11,34,16],[12,28,18]],[5.3,5.5,4.4],white);
  tube([[11.5,31,17],[12,28,18]],[5.2,5.3],hex('#a1c1c8'));
  joint(3); // antebraço e manopla
  tube([[12,28,18],[17,27,19],[28,31,17],[36,33,16]],[4,4.4,3.6,2.8],tan);
  ball(36,33,16,4.2,4.2,4,tan);
  ball(36,36,18,2.8,1.7,1.6,hex('#ffbf7c'));
  joint(4);
  tube([[39,32,13],[36,33,13],[36,33,16]],[1,1,1.4],gold);
  joint(0);
  const g=b.geo();
  g.setAttribute('aPart',new Float32BufferAttribute(parts,1));
  return g;
}

/** Barco principal com vara. Origem = linha d'água no meio do barco (BOATX); ponta da vara em (62, 78) e z = 0. */
export function buildBoat(sk: Skin, tier: number, rodc: string): BufferGeometry {
  const b = new GB();
  const hull = hex(sk.hull), trim = hex(sk.trim), bottom = shade(hull, -.42), dark = shade(hull, -.62), white = hex('#f2f6f8');
  // casco: seções de popa (-55) a proa (61); níveis: borda 18, friso 13, 3, linha d'água -4, quilha
  const XS = [-55, -48, -36, -18, 2, 22, 38, 50, 58, 61];
  const keel = (x: number) => (x < -39 ? -11 + 19 * Math.pow((-39 - x) / 16, 1.6) : x > 37 ? -11 + 27 * Math.pow((x - 37) / 24, 1.5) : -11);
  const hwOf = (x: number) => (x > 38 ? 19 * Math.pow(Math.max(0, (61 - x) / 23), .7) : x < -48 ? 14 : 19 - Math.max(0, (-30 - x)) * .2);
  const lv = [18, 13, 3, -4];
  const ring = (x: number): V3[] => { const hw = hwOf(x), k = keel(x), r: V3[] = [];
    for (let i = 0; i < lv.length; i++) { const y = Math.max(lv[i], k), s = i < 2 ? 1 : i === 2 ? .97 : .86; r.push([x, y, -hw * s]); }
    r.push([x, k, 0]);
    for (let i = lv.length - 1; i >= 0; i--) { const y = Math.max(lv[i], k), s = i < 2 ? 1 : i === 2 ? .97 : .86; r.push([x, y, hw * s]); }
    return r; };
  const R = XS.map(ring), bandC = [trim, hull, shade(hull, -.12), bottom, bottom, shade(hull, -.12), hull, trim];
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 8; j++) { const a = R[i][j], c = R[i + 1][j + 1], d = R[i + 1][j], bb = R[i][j + 1]; b.tri(a, d, c, bandC[j]); b.tri(a, c, bb, bandC[j]); }
  // espelho de popa e convés
  const st = R[0]; for (let j = 0; j < 8; j++) b.tri([-55, 6, 0], st[j + 1], st[j], j === 0 || j === 7 ? trim : hull);
  const deck = hex('#cbb38a'), dy = 16.5; for (let i = 0; i < XS.length - 1; i++) { const x0 = XS[i], x1 = XS[i + 1], w0 = hwOf(x0) * .92, w1 = hwOf(x1) * .92; b.quad([x0, dy, -w0], [x0, dy, w0], [x1, dy, w1], [x1, dy, -w1], i % 2 ? deck : shade(deck, -.06)); }
  // friso da borda (corrimão) e escotilhas
  b.ty = 1; for (const px of [-22, 0]) { b.disc(px, 6, hwOf(px) * .985 + .2, 4.6, 7, white, 1); b.disc(px, 6, hwOf(px) * .985 + .35, 3.4, 7, hex('#5fb3e6'), 1); b.disc(px - 1, 7.2, hwOf(px) * .985 + .5, 1.1, 5, [1, 1, 1], 1); } b.ty = 0;
  // cabine
  b.box(-38, 0, 17, 48, -12, 12, white, white, hex('#d8e2e8'));
  b.box(-42, 4, 47, 56, -14, 14, shade(hull, .12), shade(hull, .25), hull);
  b.ty = 1; b.disc(-19, 33, 12.2, 8.4, 8, hex('#b0bec5'), 1); b.disc(-19, 33, 12.4, 6.6, 8, hex('#3d8fcf'), 1); b.disc(-21.5, 35.5, 12.6, 2, 5, hex('#e1f8ff'), 1); b.ty = 0;
  if (tier >= 2) { b.box(-40, -16, 56, 71, -9, 9, white, white, hex('#d8e2e8')); b.box(-43, -13, 71, 77, -11, 11, shade(hull, .12), shade(hull, .25), hull); b.ty = 1; b.quad([-36, 60, 9.2], [-20, 60, 9.2], [-20, 67, 9.2], [-36, 67, 9.2], hex('#7fd6ff')); b.ty = 0; }
  // mastro e bandeira (b.ty = 4: ondula no shader, peso pela distância do mastro)
  b.box(-31.6, -28.4, 56, 88, -1.6, 1.6, hex('#5d4037'));
  b.ty = 4; const fc = hex(sk.flag || sk.hull); b.tri2([-30, 87, 0], [-30, 74, 0], [-6, 82, 0], shade(fc, .1), shade(fc, -.1), shade(fc, .25), 0, 0, 1); b.ty = 0;
  if (sk.flag) { b.ty = 1; b.disc(-21, 81, .3, 2.4, 6, [1, 1, 1], 1); b.disc(-21, 81, -.3, 2.4, 6, [1, 1, 1], -1); b.ty = 0; }
  if (tier >= 1) { b.box(-9, -7, 56, 75, -1, 1, hex('#546e7a')); b.ty = 1; b.ball(-8, 77, 0, 2.6, 2.6, 2.6, 6, 4, () => hex('#ff5252')); b.ty = 0;
    // boia salva-vidas no costado
    const R2 = 5, r2 = 1.8, n = 10, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (i: number, j: number): V3 => { const a = i / n * Math.PI * 2, c = j / m * Math.PI * 2; return [32 + Math.cos(a) * (R2 + Math.cos(c) * r2), 4 + Math.sin(a) * (R2 + Math.cos(c) * r2), hwOf(32) * .9 + 2 + Math.sin(c) * r2]; };
      b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), i % 5 < 2 ? white : hex('#e64a19')); } }
  // vara: tubo fino curvo da mão até a ponta (b.ty = 5: a ponta sobe/desce com o arremesso)
  b.ty = 5; { const rc = hex(rodc), pts: V3[] = []; for (let k = 0; k <= 6; k++) { const t = k / 6, x = (1 - t) * (1 - t) * 37 + 2 * (1 - t) * t * 54 + t * t * 62, y = (1 - t) * (1 - t) * 36 + 2 * (1 - t) * t * 58 + t * t * 78; pts.push([x, y, 4 * (1 - t)]); }
    const rad = [1.9, 1.7, 1.5, 1.3, 1.1, .9, .7]; const b0 = b.a.length; b.tube(pts, rad, 4, () => rc, true);
    for (let i = b0 / 4; i < b.a.length / 4; i++) b.a[i * 4 + 1] = Math.max(0, (b.p[i * 3] - 37) / 25) ** 2; // peso da curva
    if (rodc === '#263238') { b.ty = 1; b.ball(62, 78, 0, 2.4, 2.4, 2.4, 6, 3, () => hex('#ffd23f')); } }
  b.ty = 0;
  return b.geo();
}

/** Barquinho auxiliar (veleiro), cor do casco e da vela pela instância (b.ty = 3: cor da instância x tom do vértice). */
export function buildAux(): BufferGeometry {
  const b = new GB();
  const XS = [-20, -14, -4, 8, 18, 22], keel = (x: number) => (x < -13 ? -5 + 9 * ((-13 - x) / 7) ** 1.5 : x > 12 ? -5 + 13 * ((x - 12) / 10) ** 1.4 : -5), hw = (x: number) => (x > 12 ? 8 * Math.max(0, (22 - x) / 10) ** .7 : 8);
  const ring = (x: number): V3[] => { const k = keel(x), w = hw(x); return [[x, 9, -w], [x, Math.max(2, k), -w * .9], [x, k, 0], [x, Math.max(2, k), w * .9], [x, 9, w]]; };
  const R = XS.map(ring);
  b.ty = 3;
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 4; j++) { const tone: RGB = j === 0 || j === 3 ? [1, 1, 1] : [.62, .62, .62]; b.tri(R[i][j], R[i + 1][j], R[i + 1][j + 1], tone); b.tri(R[i][j], R[i + 1][j + 1], R[i][j + 1], tone); }
  b.ty = 0; const white = hex('#f2f6f8');
  for (let i = 0; i < XS.length - 1; i++) b.quad([XS[i], 9, -hw(XS[i]) * .95], [XS[i], 9, hw(XS[i]) * .95], [XS[i + 1], 9, hw(XS[i + 1]) * .95], [XS[i + 1], 9, -hw(XS[i + 1]) * .95], white);
  b.box(-1, 1, 9, 37, -.8, .8, hex('#5d4037'));
  b.tri2([1.5, 36, 0], [1.5, 12, 0], [15, 12, 0], white, shade(white, -.08), shade(white, -.12));
  b.ty = 3; b.tri2([-1.5, 33, 0], [-12, 12, 0], [-1.5, 12, 0], [1.15, 1.15, 1.15], [.85, .85, .85], [1, 1, 1]); b.ty = 0;
  return b.geo();
}

/** Anzol em J (tubo de 6 lados), farpa e boia. Cor do metal por nível do anzol. Origem no olho do anzol (y = 0 é a curva). */
export function buildHook(tier: number): BufferGeometry {
  const b = new GB();
  const metal = hex(['#dfe7ec', '#ffd23f', '#8ff3ff'][tier]), dk = shade(metal, -.35);
  const pts: V3[] = [[0, 9, 0], [0, 3, 0]]; for (let k = 1; k <= 6; k++) { const a = -k / 6 * Math.PI * .95; pts.push([-5 + Math.cos(a) * 5, 3 + Math.sin(a) * 5, 0]); }
  b.tube(pts, pts.map((_, i) => (i === pts.length - 1 ? .5 : 1.65)), 8, (i, j) => (j < 3 ? metal : dk));
  const tip = pts[pts.length - 1]; b.tri2([tip[0], tip[1], 0], [tip[0] + 2.6, tip[1] + 1, 0], [tip[0] + .4, tip[1] + 3.2, 0], metal, dk, dk);
  // boia vermelha e branca acima do olho
  b.ball(0, 10.8, 0, 4.1, 4.1, 4.1, 12, 6, k => (k > .1 ? hex('#e53935') : hex('#f4f4f4')));
  return b.geo();
}

/* ================= CENÁRIO ================= */
/** Pedra low-poly: octaedro subdividido uma vez com o raio sorteado por vértice (semente fixa). */
export function buildRock(seed: number, col: RGB, sx = 1, sy = 1, sz = 1): BufferGeometry {
  const b = new GB();
  const V: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
  const jit = (p: V3, k: number): V3 => { const l = Math.hypot(p[0], p[1], p[2]), r = .78 + hash(seed * 31 + k * 7.3) * .4; return [p[0] / l * r * sx, Math.max(-.35, p[1] / l * r) * sy, p[2] / l * r * sz]; };
  const key = (p: V3) => Math.round(p[0] * 100) * 1e6 + Math.round(p[1] * 100) * 1e3 + Math.round(p[2] * 100);
  const ids = new Map<number, number>();
  const J = (p: V3) => { const k = key(p); let i = ids.get(k); if (i === undefined) { i = ids.size; ids.set(k, i); } return jit(p, i); };
  let f = 0;
  for (const t of F) { const a = V[t[0]], c = V[t[1]], d = V[t[2]], ab: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], bc: V3 = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, (c[2] + d[2]) / 2], ca: V3 = [(d[0] + a[0]) / 2, (d[1] + a[1]) / 2, (d[2] + a[2]) / 2];
    for (const q of [[a, ab, ca], [ab, c, bc], [ca, bc, d], [ab, bc, ca]] as V3[][]) { const tone = shade(col, (hash(seed + f++ * 3.7) - .5) * .25); b.tri(J(q[0]), J(q[1]), J(q[2]), tone); } }
  return b.geo();
}

/** Tufo de plantas (Rio): lâminas finas curvadas; peso de balanço cresce para a ponta. */
export function buildGrass(seed: number): BufferGeometry {
  const b = new GB(), g1 = hex('#197970'), g2 = hex('#509955'), g3 = hex('#a0bc55');
  for (let k = 0; k < 6; k++) { const ang = (hash(seed + k) - .5) * 1.1, hgt = 34 + hash(seed + k * 3) * 46, z = (hash(seed + k * 5) - .5) * 14, n = 4, w = 2.6;
    for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, bend = (t: number) => Math.sin(ang) * hgt * t * t * .8, x0 = bend(t0) + k * 2 - 6, x1 = bend(t1) + k * 2 - 6, y0 = hgt * t0, y1 = hgt * t1, w0 = w * (1 - t0 * .8), w1 = w * (1 - t1 * .8), col = s < 2 ? (k % 2 ? g1 : g2) : (k % 2 ? g2 : g3);
      b.tri2([x0 - w0, y0, z], [x0 + w0, y0, z], [x1 + w1, y1, z], col, col, col, t0, t0, t1); b.tri2([x0 - w0, y0, z], [x1 + w1, y1, z], [x1 - w1, y1, z], col, col, col, t0, t1, t1); } }
  return b.geo();
}

/** Coral (Mar): galhos de 5 lados com ponta arredondada, em duas cores. */
export function buildCoral(seed: number, tint?: RGB): BufferGeometry {
  const b = new GB(), col = tint || hex(hash(seed) > .5 ? '#ff7aa8' : '#ffa552'), tip = shade(col, .4);
  for (let k = 0; k < 5; k++) { const a = -1.1 + k * .55 + (hash(seed + k) - .5) * .3, l = 18 + hash(seed + k * 2) * 20, z = (hash(seed + k * 7) - .5) * 10;
    const p0: V3 = [0, 0, z * .3], p1: V3 = [Math.sin(a) * l * .5, Math.cos(a) * l * .55, z * .6], p2: V3 = [Math.sin(a) * l, Math.cos(a) * l, z];
    b.tube([p0, p1, p2], [3.2, 2.4, 1.8], 5, () => shade(col, -.08 * (k % 2)), false);
    for (let i = b.a.length / 4 - 5 * 2 * 2 * 3; i < b.a.length / 4; i++) b.a[i * 4 + 1] = Math.max(0, b.p[i * 3 + 1] / l) * .5;
    if(seed%3===0) b.ball(p2[0],p2[1],p2[2],3.8,4,3.8,5,3,()=>tip);
    else {
      for(const d of [-1,1]){
        const u:V3=[p2[0]+d*(seed%2?5:2),p2[1]+(seed%2?3:9),p2[2]+d*3];
        b.tube([p1,p2,u],[1.9,1.6,.6],4,(i)=>i?tip:col,false);
      }
    } }
  return b.geo();
}

/** Mata ciliar. Toda a margem usa uma única malha. */
export function buildRiverbank(): BufferGeometry {
  const b=new GB();
  for(let i=0;i<32;i++){
    const x=-108+i*19, z=-340-hash(i)*210, h=(23+hash(i+30)*53)*(.45+.55*Math.min(1,Math.abs(x-215)/125));
    b.box(x-15,x+15,-4,10,z-10,z+4,hex('#174239'));
    const tint=mixc(hex('#164844'),hex('#69933e'),hash(i+200)*.85);
    b.tube([[x,0,z],[x+1,h*.7,z]],[h*.07,h*.028],4,()=>hex('#47392c'),false);
    for(let k=0;k<3;k++){
      const r=h*(.185+hash(i*81+k)*.18);
      const top=k===2;
      b.ball(x+(top?0:(k-.5)*h*.38),h*(top?.88:.5+hash(45*i+k)*.2),z-k*6,r*1.29,r*.93,r,6,3,
        t=>shade(tint,(top?.1:-.09)+t*.24));
    }
  }
  return b.geo();
}

/** Coqueiro da ilha (Mar): tronco curvo em gomos e 6 folhas. */
export function buildPalm(): BufferGeometry {
  const b = new GB(), tr = hex('#3a2a48'), lf = hex('#2a1a42');
  const pts: V3[] = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([-6 * t * t + 2 * t, t * 52, 0]); }
  b.tube(pts, [3, 2.7, 2.4, 2.2, 2, 1.8], 5, i => (i % 2 ? tr : shade(tr, .12)), false);
  const top = pts[5];
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a) * .8; const n = 3;
    for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, P = (t: number, side: number): V3 => [top[0] + dx * 26 * t + (-dz) * side * 4 * (1 - t), top[1] + 6 * t - 22 * t * t, top[2] + dz * 26 * t + dx * side * 4 * (1 - t)];
      b.tri2(P(t0, -1), P(t0, 1), P(t1, 1), lf, lf, shade(lf, .15), t0, t0, t1); b.tri2(P(t0, -1), P(t1, 1), P(t1, -1), lf, shade(lf, .15), shade(lf, .15), t0, t1, t1); } }
  return b.geo();
}

/** Morros: faixa de triângulos com perfil serrilhado e profundidade (cunha), para o horizonte. */
export function buildRidge(seed: number, x0: number, x1: number, h: number, dep: number, col: RGB, n = 14, jag = .35): BufferGeometry {
  const b = new GB();
  const top: V3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = h * (Math.sin(t * Math.PI) * .75 + .25 + (hash(seed + i * 1.7) - .5) * jag) * (i === 0 || i === n ? .15 : 1); top.push([x, Math.max(0, y), 0]); }
  for (let i = 0; i < n; i++) { const a = top[i], c = top[i + 1], ab: V3 = [a[0], a[1] * .55, dep * .5], cb: V3 = [c[0], c[1] * .55, dep * .5];
    b.quad([a[0], -4, 0], [c[0], -4, 0], c, a, shade(col, -.06 * (i % 2)));
    b.quad(a, c, cb, ab, shade(col, .1 + .06 * (i % 3))); b.quad(ab, cb, [c[0], -4, dep], [a[0], -4, dep], shade(col, .02)); }
  return b.geo();
}

/** Nuvem: bolhas achatadas de 8 gomos, base mais escura. */
export function buildCloud(seed: number, col: RGB, shd: RGB): BufferGeometry {
  const b = new GB();
  for (let k = 0; k < 4; k++) { const x = (k - 1.5) * 15 + (hash(seed + k) - .5) * 6, r = 11 + hash(seed + k * 3) * 9, y = r * .35 + (k === 1 || k === 2 ? 4 : 0);
    b.ball(x, y, 0, r, r * .75, r * .7, 8, 4, yy => (yy < -.2 ? shd : yy < .3 ? mixc(col, shd, .35) : col)); }
  return b.geo();
}

/** Disco do sol (sem luz) com anel mais claro. */
export function buildSun(r: number, core: RGB, ring: RGB): BufferGeometry {
  const b = new GB(); b.ty = 1; b.disc(0, 0, 0, r * 1.35, 14, ring, 1, 0, .1); b.disc(0, 0, 1, r, 14, core, 1, 0, .1); b.ty = 0; return b.geo();
}

/** Cardume de ambiente: peixinhos de 4 triângulos, um por instância. */
export function buildTiny(col: RGB, belly: RGB): BufferGeometry {
  const b = new GB(); b.w = 10;
  b.tri2([5, 0, 0], [-3, 2.2, 0], [-3, -2.2, 0], col, col, belly); b.tri([5, 0, 0], [-3, 0, 1.6], [-3, 2.2, 0], shade(col, .15)); b.tri([5, 0, 0], [-3, -2.2, 0], [-3, 0, 1.6], belly);
  b.tri2([-3, 0, 0], [-6.5, 2.4, 0], [-6.5, -2.4, 0], shade(col, -.1));
  return b.geo(x => Math.max(0, Math.min(1, (5 - x) / 11.5)));
}
