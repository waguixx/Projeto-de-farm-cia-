/* Protótipo 3D: shaders próprios (sem os materiais prontos do three). Luz de 3 tons por face (normal tirada das derivadas
   da tela: facetado de verdade, sem precisar de normais na geometria), névoa pela distância atrás do plano do jogo com a
   cor da água naquela profundidade, e corte na linha d'água (o que é do céu não aparece embaixo, e vice-versa). */
import { ShaderMaterial, DoubleSide, NormalBlending, RawShaderMaterial, Vector2, Vector3, Vector4, Color } from 'three';
import { WATER_FS } from './water';

/** Uniforms compartilhados por todos os materiais (os objetos são os mesmos: muda um, muda em todos). */
export const U = {
  // valores que mudam a cada quadro vão em vec4 (uA, uB): números dentro de Vector4 são escritos no lugar, sem caixa nova por quadro
  uA: { value: new Vector4(0, 0, .3, 780) }, uB: { value: new Vector4(2, 0, 0, .1) },
  uC0: { value: new Vector3() }, uC1: { value: new Vector3() },
  uL: { value: new Vector3(-.38, .62, .69).normalize() }, uLC: { value: new Vector3(.62, .62, .6) }, uAmb: { value: new Vector3(.5, .52, .56) },
  uFogD: { value: .0032 }, uFogMul: { value: .92 }, uSkyFogD: { value: .00055 }, uHaze: { value: new Vector3(.9, .97, 1) },
  uD: { value: 900 }, uSpot: { value: new Vector4() },
};

const HEAD = `
uniform vec4 uA,uB;
uniform vec4 uSpot;
#define uT uA.x
#define uCam uA.y
#define uSurf uA.z
#define uViewH uA.w
#define uPx uB.x
#define uActFog uB.y
#define uRod uB.z
#define uRayA uB.w
uniform float uFogD,uFogMul,uSkyFogD,uD;
uniform vec3 uC0,uC1,uL,uLC,uAmb,uHaze;
vec3 waterAt(float wy){return mix(uC0,uC1,pow(clamp(wy/3400.,0.,1.),.6));}
`;
// Mesma vinheta do 2D. Os perigos são compostos fora da sombra.
const LENS = `
vec3 shadeDepth(vec3 c){
  vec2 d=gl_FragCoord.xy/uPx-uSpot.xy;
  return mix(c,vec3(.0,.016,.07),uSpot.z*smoothstep(60.,330.,length(d)));
}`;
const TOON = `
float toon(vec3 p){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float d=dot(n,uL);return d>.55?1.:d>.12?.74:.5;}
`;
const CLIP = `
#ifdef CLIP_UNDER
if(gl_FragCoord.y>(1.-uSurf)*uViewH+.5)discard;
#endif
#ifdef CLIP_SKY
if(gl_FragCoord.y<(1.-uSurf)*uViewH-.5)discard;
#endif
`;

/* ---------- seres do jogo (peixes, perigos, lixo), instanciados ---------- */
const ACT_VS = HEAD + `
attribute vec4 aSwim;
attribute vec4 iAnim; // x = tempo da animação, y = variante (0 normal, 1 dourado, 2 esmaecido, 3 translúcido)
varying vec3 vCol;varying vec3 vPos;varying vec2 vTV;varying float vWy;
void main(){
  vec3 p=position;float T=iAnim.x,s=aSwim.x,fl=aSwim.y,ty=aSwim.z,L=aSwim.w;
#ifdef SWIM
  // natação: onda lateral (eixo z do modelo) que cresce do focinho para a cauda; peitorais batem
  float wv=sin(T*9.-s*5.2);
  p.z+=L*.085*s*s*wv;
  p.z+=fl*sin(T*7.)*1.6*sign(p.z+.001);p.y+=fl*cos(T*7.)*.8;
#endif
#ifdef EEL
  float ph=T*6.+(27.-p.x)*.157;
  if(ty<1.5||ty>2.5){p.y+=sin(ph)*4.5;p.z+=cos(ph)*1.6*s;}
#endif
#ifdef JELLY
  float pul=1.+sin(T*4.)*.06;p.xz*=pul;p.y/=pul;
  p.x+=fl*sin(T*4.+L+fl*3.)*6.;p.z+=fl*cos(T*3.+L)*3.;
#endif
  if(ty>1.5&&ty<2.5){float a=T*3.+L,c=cos(a),sn=sin(a);p.xy=vec2(c*p.x-sn*p.y,(sn*p.x+c*p.y)*.6);p*=step(-.2,sin(T*14.));}
  vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
  vWy=-w.y;vec4 v=viewMatrix*w;vPos=v.xyz;vCol=color;vTV=vec2(ty,iAnim.y);
  gl_Position=projectionMatrix*v;
}`;
const ACT_FS = HEAD + TOON + LENS + `
varying vec3 vCol;varying vec3 vPos;varying vec2 vTV;varying float vWy;
void main(){
  vec3 c=vCol;float ty=vTV.x,va=vTV.y;bool unlit=ty>.5&&ty<2.5;
  if(va>.5&&va<1.5&&!unlit){float l=dot(c,vec3(.3,.59,.11));c=l<.4?mix(vec3(.62,.33,0.),vec3(1.,.76,.2),l/.4):mix(vec3(1.,.76,.2),vec3(1.,.96,.72),min(1.,(l-.4)/.5));}
  if(va>1.5&&va<2.5&&!unlit){float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l*.5+.086,l*.58+.149,l*.66+.22),.82);}
  vec3 col=unlit?c:c*(uAmb+uLC*toon(vPos));
  if(va>2.5&&va<3.5)col=mix(col,waterAt(vWy),.5);
  col=mix(col,waterAt(vWy)*uFogMul,uActFog);
  if(va<3.5)col=shadeDepth(col);
  else {
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    col=mix(col,vec3(1.,.8,.52),.83*(1.-smoothstep(.06,.48,abs(n.z))));
  }
  gl_FragColor=vec4(col,1.);
}`;

/* ---------- objetos soltos (barco, anzol): mesmo visual, sem instância ---------- */
const OBJ_VS = HEAD + `
attribute vec4 aSwim;
varying vec3 vCol;varying vec3 vPos;varying float vTy;varying float vWy;varying float vZ;
void main(){
  vec3 p=position;float ty=aSwim.z,fl=aSwim.y;
  if(ty>3.5&&ty<4.5)p.z+=fl*sin(uT*5.+p.x*.25)*4.;   // bandeira
  if(ty>4.5&&ty<5.5)p.y+=fl*uRod;                     // vara
  if(ty>5.5&&ty<6.5)p.y+=fl*(sin(uT*1.3+p.x*.04+p.z*.03)+sin(uT*1.7-p.x*.025+p.z*.05))*1.7; // ondas da superfície
#ifdef USE_INSTANCING
  vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
#else
  vec4 w=modelMatrix*vec4(p,1.);
#endif
  // plantas e folhas: balanço horizontal na tela, preso ao mundo
  if(ty<.5)w.x+=fl*sin(uT*1.6+w.y*.02+aSwim.w)*6.;
  vec3 c=color;
#ifdef USE_INSTANCING_COLOR
  if(ty>2.5&&ty<3.5)c=instanceColor*c.r;
#endif
  vCol=c;vTy=ty;vWy=-w.y;vZ=w.z;vec4 v=viewMatrix*w;vPos=v.xyz;gl_Position=projectionMatrix*v;
}`;
const OBJ_FS = HEAD + TOON + `
varying vec3 vCol;varying vec3 vPos;varying float vTy;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  vec3 col=vTy>.5&&vTy<1.5?vCol:vCol*(uAmb+uLC*toon(vPos));
#if defined(CLIP_SKY)
  col=mix(col,uHaze,1.-exp(min(vZ,0.)*uSkyFogD));
#elif defined(CLIP_UNDER)
  col=mix(col,waterAt(max(vWy,0.))*uFogMul,1.-exp(min(vZ,0.)*uFogD));
#endif
  gl_FragColor=vec4(col,1.);
}`;

/* ---------- paredes do cânion: grade presa ao mundo, perfil calculado no shader (sem repetição de ladrilho) ---------- */
const WALL_VS = HEAD + `
attribute vec3 aWall; // x = lado (-1 esquerda, 1 direita), y = coluna em profundidade (0..1; -1 = coluna de fora da tela)
uniform vec4 uWall;   // base, amplitude, z da frente, z do fundo
uniform vec4 uWall2;  // y0 do mundo (preso à grade), recuo com a profundidade, aspereza, semente
uniform vec3 uWallC;
varying vec3 vCol;varying vec3 vPos;varying float vWy;varying float vZ;
float n1(float wy,float sd){return sin(wy*.013+sd*40.)*.5+sin(wy*.031+2.+sd*9.)*.3+sin(wy*.0071+5.)*.2;}
float h21(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  float wy=uWall2.x+position.y,sd=aWall.x,zf=aWall.y,grow=clamp((wy-30.)/120.,0.,1.);
  float hv=h21(vec2(floor(wy+.5),floor(zf*8.+.5)+sd*3.+uWall2.w));
  float ex=-90.;
  if(zf>-.5){ex=(uWall.x+uWall.y*n1(wy+uWall2.w,sd))*grow;ex+=uWall2.y*zf*(.55+.45*sin(wy*.021+zf*3.+sd*7.+uWall2.w))*grow;ex+=(hv-.5)*uWall2.z*(.4+grow*.6);}
  float x=sd<0.?ex:360.-ex,z=mix(uWall.z,uWall.w,max(zf,0.));
  vec4 w=modelMatrix*vec4(x,-wy,z,1.);
  vCol=uWallC*(.86+.28*hv);vWy=wy;vZ=w.z;vec4 v=viewMatrix*w;vPos=v.xyz;gl_Position=projectionMatrix*v;
}`;
const WALL_FS = HEAD + LENS + TOON + `
varying vec3 vCol;varying vec3 vPos;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  vec3 col=vCol*(uAmb+uLC*toon(vPos));
  col=mix(col,waterAt(max(vWy,0.))*uFogMul,1.-exp(min(vZ,0.)*uFogD));
  gl_FragColor=vec4(shadeDepth(col),1.);
}`;

/* ---------- partículas: poeira em suspensão (em várias profundidades) e bolhas que sobem ---------- */
const PT_VS = HEAD + `
attribute vec4 aM; // x, y base, z, tipo (0 poeira, 1 bolha)
varying float vK;varying float vF;varying float vWy;
void main(){
  float wy=aM.y;if(aM.w>.5)wy-=uT*(22.+fract(aM.x*.37)*20.);
  float y0=uCam-260.;wy=y0+mod(wy-y0,1500.);
  vec3 p=vec3(aM.x+sin(uT*.6+aM.y)*8.,-wy,aM.z);
  vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  float sz=aM.w>.5?2.4+fract(aM.y*.13)*3.:1.3+fract(aM.y*.29)*1.8;
  gl_PointSize=sz*2.*uPx*uD/max(1.,-v.z);
  vK=aM.w;vF=1.-exp(min(aM.z,0.)*uFogD);vWy=wy;
}`;
const PT_FS = HEAD + `
varying float vK;varying float vF;varying float vWy;
void main(){
` + `
if(gl_FragCoord.y>(1.-uSurf)*uViewH-6.)discard;
  vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
  float a=vK>.5?(r>.55?.55:.1):.42*(1.-r*.6);
  vec3 col=mix(vec3(.92,.98,1.),waterAt(vWy),vF*.7);
  gl_FragColor=vec4(col,a*(1.-vF*.6));
}`;

/* ---------- raios de luz: faixas inclinadas presas à superfície, em profundidades diferentes ---------- */
const RAY_VS = HEAD + `
attribute vec4 aSwim;
varying float vA;varying float vWy;varying float vZ;
void main(){vec3 p=position;p.x+=sin(uT*.23+aSwim.w)*14.*aSwim.x;vec4 w=modelMatrix*vec4(p,1.);vA=aSwim.y;vWy=-w.y;vZ=w.z;gl_Position=projectionMatrix*viewMatrix*w;}`;
const RAY_FS = HEAD + `
varying float vA;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  gl_FragColor=vec4(vec3(1.,1.,.94),vA*uRayA*(.75+.25*sin(uT*.7)));
}`;

/* ---------- fundo: textura da água (renderizada em baixa resolução) ---------- */
const BG_VS = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,.99999,1.);}`;
const BG_FS = HEAD + LENS + `uniform sampler2D tW;varying vec2 vUv;void main(){gl_FragColor=vec4(shadeDepth(texture2D(tW,vUv).rgb),1.);}`;

/* ---------- linha de pesca: fita no plano do jogo ---------- */
const LINE_VS = `void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const LINE_FS = `uniform vec3 uColor;void main(){gl_FragColor=vec4(uColor,1.);}`;

/* ---------- água (o shader do water.ts, sem mudar nada embaixo d'água) + céu em degradê acima da linha ---------- */
const SKY_FN = `uniform vec3 uS0,uS1,uS2,uS3;uniform vec2 uSP;uniform float uHz;
vec3 skyC(float h){float u=clamp((h-uHz)/(210.-uHz+40.),0.,1.);return u<uSP.x?mix(uS3,uS2,u/uSP.x):u<uSP.y?mix(uS2,uS1,(u-uSP.x)/(uSP.y-uSP.x)):mix(uS1,uS0,(u-uSP.y)/(1.-uSP.y));}
void main(){`;
export const WATER_FS3 = WATER_FS.replace('uniform float uCam,uT,uGlow,uRay;', 'uniform vec4 uW;\n#define uCam uW.x\n#define uT uW.y\n#define uGlow uW.z\n#define uRay uW.w').replace('void main(){', SKY_FN).replace('if(wy<0.){gl_FragColor=vec4(0.);return;}', 'if(wy<0.){gl_FragColor=vec4(skyC(-wy),1.);return;}');
const WATER_VS = `attribute vec3 position;varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

type Defs = Record<string, string | number | boolean>;
const mk = (vs: string, fs: string, defines: Defs = {}, extra: Record<string, { value: unknown }> = {}, opts: Record<string, unknown> = {}) =>
  new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, extra), defines, vertexColors: true, side: DoubleSide, ...opts });

export const MAT = {
  fish: () => mk(ACT_VS, ACT_FS, { SWIM: 1 }),
  still: () => mk(ACT_VS, ACT_FS, {}),
  eel: () => mk(ACT_VS, ACT_FS, { EEL: 1 }),
  jelly: () => mk(ACT_VS, ACT_FS, { JELLY: 1 }),
  obj: () => mk(OBJ_VS, OBJ_FS, {}),
  under: () => mk(OBJ_VS, OBJ_FS, { CLIP_UNDER: 1 }),
  sky: () => mk(OBJ_VS, OBJ_FS, { CLIP_SKY: 1 }),
  wall: (c: Vector3) => mk(WALL_VS, WALL_FS, { CLIP_UNDER: 1 }, { uWall: { value: new Vector4() }, uWall2: { value: new Vector4() }, uWallC: { value: c } }, { vertexColors: false }),
  points: () => mk(PT_VS, PT_FS, {}, {}, { vertexColors: false, transparent: true, depthWrite: false, blending: NormalBlending }),
  rays: () => mk(RAY_VS, RAY_FS, { CLIP_UNDER: 1 }, {}, { vertexColors: false, transparent: true, depthWrite: false }),
  bg: (tex: unknown) => new ShaderMaterial({ vertexShader: BG_VS, fragmentShader: BG_FS, uniforms: { ...U, tW: { value: tex } }, depthTest: true, depthWrite: false }),
  line: () => new ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, uniforms: { uColor: { value: new Color(1, 1, 1) } }, side: DoubleSide }),
  water: () => new RawShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS3, depthTest: false, depthWrite: false,
    uniforms: { uSize: { value: new Vector2(360, 640) }, uW: { value: new Vector4(0, 0, 0, 1) }, uC0: { value: new Vector3() }, uC1: { value: new Vector3() }, uTint: { value: new Vector3() }, uHook: { value: new Vector2() },
      uS0: { value: new Vector3() }, uS1: { value: new Vector3() }, uS2: { value: new Vector3() }, uS3: { value: new Vector3() }, uSP: { value: new Vector2(.4, .8) }, uHz: { value: 60 } } }),
};
/** Uma instância por tipo de material, dividida por todas as malhas: o three só reenvia uniforms quando o material muda. */
const ONE = new Map<string, ShaderMaterial>();
export const shared = (k: 'fish' | 'still' | 'eel' | 'jelly' | 'obj' | 'under' | 'sky'): ShaderMaterial => { let m = ONE.get(k); if (!m) { m = MAT[k](); ONE.set(k, m); } return m; };
