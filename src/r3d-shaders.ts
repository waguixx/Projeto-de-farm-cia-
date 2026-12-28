/* Luz de céu, reflexo de superfície e absorção sob a água.
   Cores no espaço de tela, compartilhadas com os desenhos do álbum. */
import { ShaderMaterial, DoubleSide, NormalBlending, RawShaderMaterial, Vector2, Vector3, Vector4, Color } from 'three';
import { WATER_FS } from './water';

/** Uniforms compartilhados por todos os materiais (os objetos são os mesmos: muda um, muda em todos). */
export const U = {
  // valores que mudam a cada quadro vão em vec4 (uA, uB): números dentro de Vector4 são escritos no lugar, sem caixa nova por quadro
  uA: { value: new Vector4(0, 0, .3, 780) }, uB: { value: new Vector4(2, 0, 0, .1) },
  uC0: { value: new Vector3() }, uC1: { value: new Vector3() },
  uL: { value: new Vector3(-.38, .62, .69).normalize() }, uLC: { value: new Vector3(.62, .62, .6) }, uAmb: { value: new Vector3(.5, .52, .56) },
  uFogD: { value: .0032 }, uFogMul: { value: .92 }, uSkyFogD: { value: .00055 }, uHaze: { value: new Vector3(.9, .97, 1) },
  uPose: { value: new Vector4() },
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
const LIGHT = `
vec3 softN(vec3 n){
  vec3 m=normalize(n+vec3(0.,0.,.00001));
  return m.z<0.?-m:m;
}
vec3 light(vec3 c, vec3 n, float shine){
  float sun=max(0.,dot(n,uL)),sky=.5+.5*n.y;
  vec3 shadow=vec3(.36,.46,.54)+sky*vec3(.25,.27,.27);
  float rim=pow(1.-clamp(n.z,0.,1.),3.);
  vec3 reflected=vec3(.25,.65,.8)*max(-n.y,0.)*.23;
  float glint=pow(max(0.,dot(n,normalize(uL+vec3(0.,0.,1.)))),22.);
  return c*(shadow+sun*vec3(.67,.55,.4))+reflected*c+.12*rim+glint*shine;
}
float shimmer(vec2 p){
  p*=vec2(.086,.125); p.x+=.58*sin(p.y*1.2+uT*.96);
  return pow(.5+.5*sin(p.y+uT+1.2*sin(p.x+.8*sin(p.y*.6-uT*.4))),6.);
}`;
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
varying vec3 vN;varying vec3 vLocal;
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
  vN=normalMatrix*mat3(instanceMatrix)*normal;vLocal=position;
  vWy=-w.y;vec4 v=viewMatrix*w;vPos=v.xyz;vCol=color;vTV=vec2(ty,iAnim.y);
  gl_Position=projectionMatrix*v;
}`;
const ACT_FS = HEAD + LENS + LIGHT + `
varying vec3 vN;varying vec3 vLocal;
varying vec3 vCol;varying vec3 vPos;varying vec2 vTV;varying float vWy;
void main(){
  vec3 c=vCol;float ty=vTV.x,va=vTV.y;bool unlit=ty>.5&&ty<2.5;
  if(va>.5&&va<1.5&&!unlit){float l=dot(c,vec3(.3,.59,.11));c=l<.4?mix(vec3(.62,.33,0.),vec3(1.,.76,.2),l/.4):mix(vec3(1.,.76,.2),vec3(1.,.96,.72),min(1.,(l-.4)/.5));}
  if(va>1.5&&va<2.5&&!unlit){float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l*.5+.086,l*.58+.149,l*.66+.22),.82);}
  vec3 n=softN(vN);
  vec3 col=unlit?c:light(c,n,.28);
#ifdef SWIM
  if(!unlit){
    // Reflexos nas escamas e perda de vermelho em profundidade.
    float scale=.5+.5*cos(vLocal.y*4.)*sin(vLocal.x*3.7+vLocal.y*1.6);
    col*=.955+.08*scale;
    col+=vec3(.10,.20,.24)*pow(max(0.,1.-abs(n.y-.27)),6.)*scale;
    col+=vec3(.12,.20,.19)*shimmer(vec2(vPos.x,vWy))*exp(-max(vWy,0.)/780.);
    col*=mix(vec3(1.),vec3(.75,.98,1.06),smoothstep(80.,3200.,vWy));
    col=mix(col,vec3(.035,.12,.16),.53*(1.-smoothstep(.02,.39,n.z)));
  }
#endif
  if(va>2.5&&va<3.5)col=mix(col,waterAt(vWy),.5);
  col=mix(col,waterAt(vWy)*uFogMul,uActFog);
  if(va<3.5){
    // A luz de recorte separa a silhueta do peixe da parede no Abismo.
    float dark=smoothstep(800.,2400.,vWy);
    float rim=pow(1.-clamp(n.z,0.,1.),1.5);
    col=mix(col,shadeDepth(col),.64);
    if(!unlit)col+=dark*(vec3(.045,.105,.13)+rim*vec3(.21,.53,.65));
  }
  else {
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    col=mix(col,vec3(1.,.8,.52),.83*(1.-smoothstep(.06,.48,abs(n.z))));
  }
  gl_FragColor=vec4(col,1.);
}`;

/* ---------- objetos soltos (barco, anzol): mesmo visual, sem instância ---------- */
const OBJ_VS = HEAD + `
varying vec3 vN;
#ifdef FISHER
attribute float aPart;
uniform vec4 uPose;
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
#endif
attribute vec4 aSwim;
varying vec3 vCol;varying vec3 vPos;varying float vTy;varying float vWy;varying float vZ;
void main(){
  vec3 p=position;float ty=aSwim.z,fl=aSwim.y;
  vec3 norm=normal;
#ifdef FISHER
  // O punho percorre a circunferência do molinete. Cotovelo e ombro
  // acompanham o movimento, com um giro maior ao comemorar ou se assustar.
  float bend=0.;
  if(aPart<1.5&&aPart>.5){
    bend=uPose.x;
    p.xy=spin(bend)*(p.xy-vec2(20.,43.))+vec2(20.,43.);
  }else if(aPart>3.5){
    p.xy=spin(uPose.z)*(p.xy-vec2(39.,32.))+vec2(39.,32.);
  }else if(aPart>1.5){
    vec2 shoulder=vec2(15.,38.);
    float lift=uPose.y;
    bend=-lift;
    if(aPart>2.5){
      vec2 r=vec2(-3.,1.);
      p.xy+=((spin(uPose.z)*r-r)*uPose.w)*smoothstep(12.,36.,p.x);
      p.xy=spin(lift*1.97)*(p.xy-vec2(12.,28.))+vec2(12.,28.);
      bend+=lift*1.97;
    }
    p.xy=spin(-lift)*(p.xy-shoulder)+shoulder;
  }
  norm.xy=spin(bend)*norm.xy;
  p.y+=.65*sin(uT*3.)*smoothstep(18.,40.,p.y);
#endif
  if(ty>3.5&&ty<4.5)p.z+=fl*sin(uT*5.+p.x*.25)*4.;   // bandeira
  if(ty>4.5&&ty<5.5)p.y+=fl*uRod;                     // vara
  if(ty>5.5&&ty<6.5)p.y+=fl*(sin(uT*1.3+p.x*.04+p.z*.03)+sin(uT*1.7-p.x*.025+p.z*.05))*1.7; // ondas da superfície
#ifdef USE_INSTANCING
  vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
#else
  vec4 w=modelMatrix*vec4(p,1.);
#endif
#ifdef USE_INSTANCING
  vN=normalMatrix*mat3(instanceMatrix)*norm;
#else
  vN=normalMatrix*norm;
#endif
  // plantas e folhas: balanço horizontal na tela, preso ao mundo
  if(ty<.5)w.x+=fl*sin(uT*1.6+w.y*.02+aSwim.w)*6.;
  vec3 c=color;
#ifdef USE_INSTANCING_COLOR
  if(ty>2.5&&ty<3.5)c=instanceColor*c.r;
#endif
  vCol=c;vTy=ty;vWy=-w.y;vZ=w.z;vec4 v=viewMatrix*w;vPos=v.xyz;gl_Position=projectionMatrix*v;
}`;
const OBJ_FS = HEAD + LIGHT + `
varying vec3 vN;
varying vec3 vCol;varying vec3 vPos;varying float vTy;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  vec3 n=softN(vN);
  vec3 col=vTy>.5&&vTy<1.5?vCol:light(vCol,n,.07);
#if defined(CLIP_SKY)
  if(vTy>5.5){
    // Reflexos quebrados pela ondulação e faixa de sombra junto ao casco.
    vec2 uv=gl_FragCoord.xy/uPx;
    float z=-vZ;
    float sunX=uSpot.w<.5?215.:240.;
    float band=exp(-abs(uv.x-sunX)*.027);
    float glint=shimmer(vec2(uv.x,z*.35+vPos.x*.05));
    float ripple=sin(uv.y*3.7+uT+sin(uv.x*.17+uT))+sin(uv.y*2.8+.4*sin(uv.x*.26-uT));
    col=mix(vCol*vec3(.4,.72,.8),uHaze,.24+glint*.32);
    col*=.85+.125*ripple;
    col+=vec3(1.,.88,.56)*band*(glint+.3*ripple+.3);
    col*=1.-.5*exp(-z*.009)*(1.-smoothstep(40.,80.,abs(uv.x-118.)));
  }
#elif !defined(CLIP_UNDER)
  if(vWy>3.&&vWy<14.&&vTy<.5)col=mix(col,waterAt(vWy)*.42,.35);
  if(vWy>15.&&vTy<.5)col+=vec3(.14,.12,.10)+.11*(1.-n.z);
  if(vWy>-.6&&vWy<13.&&vTy<.5)col=mix(col,waterAt(vWy)*.64,.74);
  if(vWy<-12.&&vTy<.5)col*=.85+.15*smoothstep(18.,55.,-vWy);
#endif
#if defined(CLIP_SKY)
  if(vTy<.5) {
    col*=.87+.13*fract(sin(dot(floor(vPos.xy*1.6),vec2(11.7,43.4)))*733.7);
    col+=.07*max(n.y,0.);
  }
  col=mix(col,uHaze,1.-exp(min(vZ,0.)*uSkyFogD));
  float air=exp(-abs(gl_FragCoord.x/uPx-(uSpot.w<.5?215.:236.))*.022);
  col+=vec3(.26,.16,.06)*air*step(uSpot.w,1.);
#elif defined(CLIP_UNDER)
  col=mix(col,waterAt(max(vWy,0.))*uFogMul,1.-exp(min(vZ,0.)*uFogD));
  col*=.77+.22*n.y+.09*sin(.11*vWy+.7*uT);
  if(uSpot.w>2.5)col+=vec3(.04,.16,.19)*max(n.y,0.);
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
const WALL_FS = HEAD + LENS + LIGHT + `
varying vec3 vCol;varying vec3 vPos;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec2 p=vec2(vZ*.71+vPos.x,vWy);
  float grain=fract(sin(dot(floor(p*1.3),vec2(13.5,37.1)))*831.7);
  float ca=shimmer(p)*exp(-max(vWy,0.)/690.);
  vec3 col=light(vCol,n,.035)*(.60+.15*grain+ca*.4);
  col+=vec3(.05,.13,.115)*ca;
  col*=.82+.18*sin(p.y*.11+1.6*sin(p.x*.14)+.8*sin(p.y*.36));
  float mist=1.-exp(min(vZ,0.)*.0017);
  vec3 water=waterAt(max(vWy,0.))*vec3(.54,.68,.82);
  col=mix(col,water,mist);
  float beam=sin((vPos.x-vWy*.16)*.06+.4*sin(vWy*.017+uT*.23))*.5+.5;
  col+=vec3(.075,.145,.14)*beam*beam*exp(-vWy*.002)*mist;
  col*=.79+.29*clamp((vPos.z+1150.)/800.,0.,1.);
  float edge=smoothstep(0.,.6,mist);
  col+=edge*vec3(.02,.055,.075);
  if(uSpot.w>2.5)col+=vec3(.035,.017,.084)*(.4+.6*beam);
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
  float a=vK>.5?.38*smoothstep(.34,.86,r)+.5*exp(-length(q+vec2(.3,.4))*5.):.44*(1.-r);
  vec3 col=mix(vec3(.92,.98,1.),waterAt(vWy),vF*.7);
  gl_FragColor=vec4(col,a*(1.-vF*.6));
}`;

/* ---------- raios de luz: faixas inclinadas presas à superfície, em profundidades diferentes ---------- */
const RAY_VS = HEAD + `
attribute vec4 aSwim;
varying float vU;varying float vA;varying float vWy;varying float vZ;
void main(){vec3 p=position;p.x+=sin(uT*.23+aSwim.w)*14.*aSwim.x;vec4 w=modelMatrix*vec4(p,1.);vU=aSwim.z;vA=aSwim.y;vWy=-w.y;vZ=w.z;gl_Position=projectionMatrix*viewMatrix*w;}`;
const RAY_FS = HEAD + `
varying float vU;varying float vA;varying float vWy;varying float vZ;
void main(){
` + CLIP + `
  gl_FragColor=vec4(vec3(1.,1.,.94),sin(3.14159265*vU)*vA*uRayA*1.5*(.75+.25*sin(uT*.7)));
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
vec3 atmosphere(vec2 s, float h) {
  vec3 sky=skyC(h);
  float night=1.-smoothstep(.35,.7,uS3.r);
  vec2 p=vec2(s.x*.013+uT*.015,h*.056);
  float vapor=noise(p)*.5+noise(p*2.4)*.27+noise(p*5.3)*.15+noise(p*12.)*.08;
  vec3 cloud=mix(vec3(1.,.91,.79),sky*.62,night);
  sky=mix(sky,cloud,smoothstep(.46,.79,vapor)*.67);
  vec2 sun=uS3.g>.84&&uS3.b>.72?vec2(215.,100.):vec2(236.,49.);
  float d=length(vec2(s.x,h)-sun);
  sky+=vec3(1.,.65,.3)*(.53*exp(-d*.019)+.4*exp(-d*.074))*(1.-night);
  if(night>.5){
    float stars=hash(floor(vec2(s.x,h)*.54));
    sky+=smoothstep(.996,1.,stars)*night*(.6+.2*sin(h+uT));
  }
  return sky;
}
void main(){`;
export const WATER_FS3 = WATER_FS.replace('uniform float uCam,uT,uGlow,uRay;', 'uniform vec4 uW;\n#define uCam uW.x\n#define uT uW.y\n#define uGlow uW.z\n#define uRay uW.w').replace('void main(){', SKY_FN).replace('if(wy<0.){gl_FragColor=vec4(0.);return;}', 'if(wy<0.){gl_FragColor=vec4(atmosphere(s,-wy),1.);return;}')
  .replace('gl_FragColor=vec4(col,1.);',`
    // Suspensão no fundo e fachos que se espalham com a profundidade.
    float qx=(s.x-224.)/(1.+wy*.0036);
    float shafts=noise(vec2(qx*.1+uT*.08,1.))+.42*noise(vec2(qx*.35,uT*.14));
    float swell=sin(s.x*.083+uT*1.4)+.5*sin(s.x*.22-uT*2.);
    float lens=exp(-wy*.045);
    float crest=exp(-abs(wy-2.1-swell)*.65);
    col*=vec3(.72,.91,.98)*(.75+.3*fog);
    col+=vec3(.30,.39,.32)*pow(shafts,2.8)*exp(-wy*.0027)*uRay;
    col+=(.19*ca+.085)*lens+.53*crest;
    col+=vec3(.09,.18,.18)*exp(-abs(s.x-uHook.x)*.023)*exp(-abs(s.y-uHook.y)*.012);
    gl_FragColor=vec4(col,1.);`);
const WATER_VS = `attribute vec3 position;varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

type Defs = Record<string, string | number | boolean>;
const mk = (vs: string, fs: string, defines: Defs = {}, extra: Record<string, { value: unknown }> = {}, opts: Record<string, unknown> = {}) =>
  new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, extra), defines, vertexColors: true, side: DoubleSide, ...opts });

export const MAT = {
  fish: () => mk(ACT_VS, ACT_FS, { SWIM: 1 }),
  still: () => mk(ACT_VS, ACT_FS, {}),
  eel: () => mk(ACT_VS, ACT_FS, { EEL: 1 }),
  jelly: () => mk(ACT_VS, ACT_FS, { JELLY: 1 }),
  fisher: () => mk(OBJ_VS, OBJ_FS, { FISHER: 1 }),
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
