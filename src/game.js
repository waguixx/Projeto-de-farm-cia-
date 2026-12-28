import {loadState,saveState,clockRolledBack,dayKey,PASS_STEP,WEEK_GOAL} from './save';
import {Water} from './water';
import {AUDIO} from './audio';
import {drawCard,shareCanvas} from './share';
import {initPlatform,adsLive,iapLive,showRewarded,showInterstitial,purchase,restore,priceOf,setDeliver,isNative,onBack,exitApp,adPrivacy,adPrivacyRequired,LIVE,IAP} from './platform';
const $=id=>document.getElementById(id);
const SPLASH=$('splash');
const app=$('app'),cv=$('c'),ctx=cv.getContext('2d');
const APP_VERSION='2.0.0',PRIVACY_URL=''; // PRIVACY_URL: endereço publicado de docs/privacidade.html (Lote 9; depende do Wagner)
let installEvt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;});
const canInstall=()=>!!installEvt;
function doInstall(){if(!installEvt)return;try{installEvt.prompt();}catch(err){}installEvt=null;}
const GAME_URL=''; // endereço do jogo publicado: aparece na imagem e no texto compartilhado
const W=360,PPM=20,SKY=210,TIPX=180,BOATX=118;
const FONT='"Lilita One",Fredoka,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
let H=640,DPR=1,SCALE=1,satU=0,TOPU=0,F12=12; // satU: entalhe (safe-area do topo) em unidades do mundo; TOPU: quanto o painel do canvas desce (entalhe, ou o HUD de 44 px em tela estreita); F12: tamanho do canvas que dá 12 px na tela (Lote 8)
const fz=n=>Math.max(n,F12);
const WATER=new Water(cv);

/* ================= ÍCONES ================= */
const O='stroke="#0b3a4a" stroke-linejoin="round" stroke-linecap="round"';
const coinSv=(x,y,r)=>`<circle cx="${x}" cy="${y+1.5}" r="${r}" fill="#b86a00"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffc21f" stroke="#b86a00" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="${r*.62}" fill="none" stroke="#e08a00" stroke-width="2"/><ellipse cx="${x-r*.35}" cy="${y-r*.4}" rx="${r*.28}" ry="${r*.16}" fill="#fff" opacity=".8" transform="rotate(-30 ${x-r*.35} ${y-r*.4})"/>`;
const SPK=`<path d="M7 19h7l10-8v26l-10-8H7z" fill="#4fc3f7" ${O} stroke-width="3"/><path d="M9 21h4" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
const IC={
 shop:`<path d="M16 12V7h16v5" fill="none" ${O} stroke-width="4"/><rect x="4" y="12" width="40" height="29" rx="5" fill="#1da49a" ${O} stroke-width="3"/><path d="M4 23h40v-7q0-4-5-4H9q-5 0-5 4z" fill="#ff8653" ${O} stroke-width="3"/><path d="M10 20h7v10h-7zM31 20h7v10h-7z" fill="#ffe487" ${O} stroke-width="2.6"/><path d="M10 35h28" stroke="#087077" stroke-width="3"/>`,
 album:`<path d="M24 12C18 8 10 8 5 10v28c5-2 13-2 19 2 6-4 14-4 19-2V10c-5-2-13-2-19 2z" fill="#4fc3f7" ${O} stroke-width="3"/><path d="M24 12v28" ${O} stroke-width="3"/><path d="M9 15c4-1 8-1 11 1M9 20c4-1 8-1 11 1M28 16c3-2 7-2 11-1M28 21c3-2 7-2 11-1" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/><path d="M9 28c3-3 7-3 10 0-3 3-7 3-10 0zM19 28l2-2v4z" fill="#ffd23f" ${O} stroke-width="1.5"/>`,
 target:`<g transform="rotate(-16 24 24)" ${O} stroke-width="3"><path d="M7 8h34v11q-8 5 0 10v11H7V29q8-5 0-10z" fill="#ffce6e"/><path d="M27 18v10a5 5 0 0 1-10 0l1-4 3 3" fill="none"/><circle cx="27" cy="16" r="3" fill="#fff"/><path d="M13 35h22" stroke="#bf6534" stroke-width="2" stroke-dasharray="3 2"/></g>`,
 map:`<path d="M4 12l13-5 14 5 13-5v29l-13 5-14-5-13 5z" fill="#aee571" ${O} stroke-width="3"/><path d="M17 7v29M31 12v29" ${O} stroke-width="2.5" opacity=".45"/><path d="M7 31c6-4 10 2 16-2s10 0 17-4" stroke="#29b6f6" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M35 21c0-6.5-10-6.5-10 0 0 4.5 5 9 5 9s5-4.5 5-9z" fill="#ff5a52" ${O} stroke-width="2.5"/><circle cx="30" cy="20.5" r="2" fill="#fff"/>`,
 gift:`<rect x="7" y="20" width="34" height="22" rx="3" fill="#ab47bc" ${O} stroke-width="3"/><rect x="5" y="13" width="38" height="9" rx="3" fill="#ce93d8" ${O} stroke-width="3"/><path d="M24 13v29" stroke="#ffd23f" stroke-width="6"/><path d="M24 13c-4-8-14-8-10-1M24 13c4-8 14-8 10-1" fill="none" ${O} stroke-width="3"/><path d="M10 25v10" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>`,
 trophy:`<path d="M14 8h20v8c0 8-4 13-10 13S14 24 14 16z" fill="#ffc21f" ${O} stroke-width="3"/><path d="M14 11H7c0 7 4 10 8 10M34 11h7c0 7-4 10-8 10" fill="none" ${O} stroke-width="3"/><path d="M24 29v6" ${O} stroke-width="3"/><rect x="15" y="35" width="18" height="7" rx="2" fill="#8d6e63" ${O} stroke-width="3"/><path d="M18 11v6c0 3 1 5 3 7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".75"/>`,
 sound:SPK+`<path d="M30 18c3 3 3 9 0 12M35 13c6 6 6 16 0 22" fill="none" ${O} stroke-width="3"/>`,
 mute:SPK+`<path d="M31 18l10 12M41 18L31 30" stroke="#ff5a52" stroke-width="4" stroke-linecap="round"/>`,
 rod:`<path d="M7 42L38 7" stroke="#0b3a4a" stroke-width="6" stroke-linecap="round"/><path d="M7 42L38 7" stroke="#8d5a3b" stroke-width="3" stroke-linecap="round"/><path d="M38 7c4 7 4 17 2 27" fill="none" stroke="#5e8fa3" stroke-width="1.6"/><circle cx="15" cy="34" r="6" fill="#90a4ae" ${O} stroke-width="2.5"/><circle cx="15" cy="34" r="2" fill="#0b3a4a"/><path d="M41 33c0 5-5 5-5 1" fill="none" ${O} stroke-width="2.5"/>`,
 sink:`<path d="M24 4v9" stroke="#5e8fa3" stroke-width="2"/><path d="M24 13c-8 6-12 13-12 19a12 12 0 0024 0c0-6-4-13-12-19z" fill="#78909c" ${O} stroke-width="3"/><ellipse cx="19" cy="28" rx="3" ry="6" fill="#fff" opacity=".45"/><path d="M24 30v8M20 35l4 4 4-4" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 reel:`<g ${O} stroke-width="3"><path d="M6 7h26M16 7l4 14" fill="none"/><path d="M24 18q-7-3-15 5t7 15h12l9-14z" fill="#138890"/><path d="M30 13l11 6-8 13-10-6z" fill="#ffbf48"/><path d="M27 12l16 8M21 24l14 9" fill="none"/><circle cx="16" cy="29" r="7" fill="#c5edf3"/><path d="M16 29l8 11h7" fill="none"/><rect x="29" y="36" width="11" height="8" rx="4" fill="#df7442"/></g>`,
 hook:`<path d="M27 6v24a9 9 0 01-18 0v-3" fill="none" stroke="#0b3a4a" stroke-width="8" stroke-linecap="round"/><path d="M27 6v24a9 9 0 01-18 0v-3" fill="none" stroke="#dfe7eb" stroke-width="4" stroke-linecap="round"/><path d="M6 31l3.5-7 3.5 7z" fill="#dfe7eb" ${O} stroke-width="2"/><circle cx="27" cy="6" r="4" fill="#ff5a52" ${O} stroke-width="2"/>`,
 line:`<rect x="11" y="7" width="26" height="6" rx="2.5" fill="#8d6e63" ${O} stroke-width="2.5"/><rect x="11" y="35" width="26" height="6" rx="2.5" fill="#8d6e63" ${O} stroke-width="2.5"/><rect x="14" y="13" width="20" height="22" fill="#ffe98a" ${O} stroke-width="2.5"/><path d="M14 17h20M14 21h20M14 25h20M14 29h20" stroke="#e0a100" stroke-width="1.6"/><path d="M34 30c6 2 8 8 6 13" stroke="#0b3a4a" stroke-width="2" fill="none"/><path d="M17 15v18" stroke="#fff" stroke-width="2.5" opacity=".6"/>`,
 boat:`<path d="M24 5v25" stroke="#6d4c41" stroke-width="3"/><path d="M26 7c9 6 12 15 11 21H26z" fill="#fff" ${O} stroke-width="2.5"/><path d="M22 10L11 28h11z" fill="#42a5f5" ${O} stroke-width="2.5"/><path d="M4 30h40l-6 11H10z" fill="#ff7043" ${O} stroke-width="3"/><path d="M8 33h32" stroke="#fff" stroke-width="2" opacity=".6"/>`,
 motor:`<g fill="#29b6f6" ${O} stroke-width="2.5"><path d="M24 20c-2-9 2-15 8-14 4 1 1 10-8 14z"/><path d="M27.5 26c8-4 14-1 13 4-1 5-10 4-13-4z"/><path d="M20.5 26c-5 7-12 7-13 2s8-7 13-2z"/></g><circle cx="24" cy="24" r="4.5" fill="#0b3a4a"/><circle cx="23" cy="23" r="1.4" fill="#fff"/>`,
 coin1:coinSv(24,23,16),
 coin3:coinSv(15,31,10)+coinSv(33,31,10)+coinSv(24,17,10),
 chest:`<path d="M6 21c0-11 36-11 36 0v20H6z" fill="#a1694a" ${O} stroke-width="3"/><path d="M6 21h36v6H6z" fill="#ffc21f" ${O} stroke-width="2.5"/><path d="M15 12v29M33 12v29" stroke="#7a4a30" stroke-width="2"/><rect x="20" y="24" width="8" height="10" rx="2" fill="#ffd54f" ${O} stroke-width="2.5"/><path d="M11 15c3-3 7-4 11-4" stroke="#fff" stroke-width="2" opacity=".5" fill="none" stroke-linecap="round"/>`,
 flag:`<path d="M12 5v39" stroke="#6d4c41" stroke-width="4" stroke-linecap="round"/><path d="M14 7h27l-5 9 5 9H14z" fill="#222" ${O} stroke-width="2.5"/><circle cx="25" cy="15" r="4.5" fill="#fff"/><path d="M19 21l12-5M19 16l12 5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
 x2:`<circle cx="24" cy="24" r="19" fill="#7c4dff" ${O} stroke-width="3"/><circle cx="24" cy="24" r="14" fill="none" stroke="#b39ddb" stroke-width="2"/><text x="24" y="31" text-anchor="middle" font-family="Lilita One,Fredoka,system-ui,sans-serif" font-size="19" fill="#fff">x2</text>`,
 piggy:`<ellipse cx="23" cy="27" rx="16" ry="12" fill="#f48fb1" ${O} stroke-width="3"/><path d="M13 18l-2-7 7 4" fill="#f48fb1" ${O} stroke-width="2.5"/><ellipse cx="38" cy="27" rx="4" ry="5" fill="#f06292" ${O} stroke-width="2.5"/><circle cx="31" cy="22" r="2" fill="#0b3a4a"/><path d="M19 15h8" ${O} stroke-width="3"/><path d="M14 37v5M30 37v5" ${O} stroke-width="4"/><ellipse cx="17" cy="23" rx="4" ry="2.5" fill="#fff" opacity=".55"/>`,
 noads:`<rect x="6" y="11" width="36" height="26" rx="5" fill="#455a64" ${O} stroke-width="3"/><path d="M20 18v12l10-6z" fill="#fff"/><path d="M8 40L40 8" stroke="#ff5a52" stroke-width="5" stroke-linecap="round"/>`,
 ticket:`<path d="M5 14h38v6a4 4 0 000 8v6H5v-6a4 4 0 000-8z" fill="#ffb300" ${O} stroke-width="3"/><path d="M24 17l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="#fff" ${O} stroke-width="1.5"/>`,
 pearl:`<path d="M7 30c0-15 34-15 34 0z" fill="#90caf9" ${O} stroke-width="3"/><circle cx="24" cy="25" r="9" fill="#f3f0ff" ${O} stroke-width="2.5"/><circle cx="21" cy="22" r="3" fill="#fff"/><path d="M5 31h38l-4 8H9z" fill="#64b5f6" ${O} stroke-width="3"/>`,
 cal:`<rect x="7" y="10" width="34" height="31" rx="4" fill="#fff" ${O} stroke-width="3"/><path d="M7 14a4 4 0 014-4h26a4 4 0 014 4v6H7z" fill="#ff5a52" ${O} stroke-width="3"/><path d="M16 6v8M32 6v8" ${O} stroke-width="3"/><text x="24" y="35" text-anchor="middle" font-family="Lilita One,Fredoka,system-ui,sans-serif" font-size="11" fill="#0b3a4a">HOJE</text>`,
 star:`<path d="M24 5l5.6 11.6 12.7 1.6-9.3 8.8 2.4 12.6L24 33.4l-11.4 6.2 2.4-12.6-9.3-8.8 12.7-1.6z" fill="#ffc21f" ${O} stroke-width="3"/><path d="M20 16l2-4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
 check:`<circle cx="24" cy="24" r="18" fill="#43c04a" ${O} stroke-width="3"/><path d="M15 24l6 6 12-13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
};
IC.gear=`<g fill="none" ${O} stroke-width="5"><path d="M3 24h42M24 3v42M9 9l30 30M9 39 39 9"/><circle cx="24" cy="24" r="15" stroke-width="8"/><circle cx="24" cy="24" r="15" stroke="#d37a40" stroke-width="4"/><circle cx="24" cy="24" r="6" fill="#ffd263" stroke-width="3"/></g>`;
const svg=n=>'<svg viewBox="0 0 48 48" width="100%" height="100%">'+(IC[n]||'')+'</svg>';
const icon=n=>'<div class="ic">'+svg(n)+'</div>';

/* ================= DADOS ================= */
const F=(id,name,min,val,w,h,c1,c2,c3,feat)=>({id,name,min,val,w,h,c1,c2,c3,feat:feat||''});
const J=(id,name,val,w,h,pop,bonus)=>({id,name,val,w,h,pop,junk:true,bonus:!!bonus,feat:'',min:0,c1:'#90a4ae',c2:'#607d8b'});
const SCENES=[
 {id:'rio',name:'Rio',cost:0,mult:1,sky:'#8fd3ff',water:['#4cc7cc','#08343d'],wall:'#1d4a3a',cut:'eel',steal:'piranha',cutName:'enguias elétricas',stealName:'piranhas',
  fish:[F('lambari','Lambari',0,5,28,13,'#c9d6dc','#ffb347','#f4f8fa'),F('tilapia','Tilápia',15,12,36,20,'#8fa7b3','#4f6b78','#e4edf0','stripes'),F('pacu','Pacu',40,30,38,29,'#6f8793','#3e5560','#f0625a'),F('tucunare','Tucunaré',80,70,48,22,'#c3cf3a','#ff7a3d','#fff6c2','stripes'),F('pirarucu','Pirarucu',130,160,68,22,'#5f7a61','#c62828','#f1a39b','spots')],
  leg:F('jau','Jaú Gigante',200,3000,104,42,'#7a6450','#44342a','#e1cfb1','whiskers spots')},
 {id:'mar',name:'Mar',cost:12500,mult:6,sky:'#ff9e6b',water:['#2b9fdc','#04173a'],wall:'#3a2f66',cut:'jelly',steal:'shark',cutName:'águas-vivas',stealName:'tubarões',
  fish:[F('sardinha','Sardinha',0,30,28,12,'#9db8d9','#4d6f9c','#f1f6fb'),F('robalo','Robalo',15,80,42,19,'#9db39a','#566b55','#f2f5ee'),F('atum','Atum',40,200,52,26,'#3567b0','#ffc928','#e6f1fb'),F('espada','Peixe-espada',80,450,58,20,'#5a69c4','#273590','#e9ebf8','bill'),F('marlim','Marlim-azul',130,1000,68,24,'#1572d3','#0a3f96','#e3f1fd','bill stripes')],
  leg:F('peixelua','Peixe-lua Real',200,20000,84,74,'#8fa3b8','#56687c','#eef3f7','spots')},
 {id:'gelo',name:'Gelo',cost:500000,mult:36,sky:'#123a66',water:['#3f8fb5','#050f2a'],wall:'#9fd6ee',cut:'jellyice',steal:'seal',cutName:'águas-vivas polares',stealName:'focas',
  fish:[F('bacalhau','Bacalhau',0,180,40,19,'#a4897c','#6a4a3d','#f1e8e3','spots'),F('salmao','Salmão',15,450,48,21,'#ff8259','#b9350d','#ffe3d8','spots'),F('linguado','Linguado',40,1100,46,26,'#bda985','#86685b','#eadfc8','flat spots'),F('lanterna','Peixe-lanterna',80,2500,42,28,'#51447a','#2a2145','#8a7bb8','lantern'),F('lula','Lula gigante',130,6000,62,26,'#ee6b6b','#b92525','#ffd0d0','squid')],
  leg:F('narval','Narval',200,120000,104,34,'#a9bac6','#6c7f8c','#f3f7fa','horn spots')},
 {id:'abismo',name:'Abismo',cost:30000000,mult:220,sky:'#2b1645',water:['#25508f','#01030d'],wall:'#1a1033',cut:'jellydeep',steal:'shark2',cutName:'águas-vivas abissais',stealName:'tubarões-duende',
  fish:[F('vibora','Peixe-víbora',0,1100,44,16,'#3d3a5c','#1c1a33','#7a6fb0','lantern'),F('machado','Peixe-machado',15,2600,30,30,'#c0cad6','#6c7a8c','#eef3f7'),F('vampira','Lula-vampira',40,6500,46,24,'#7b1f3a','#3d0f1d','#c75a77','squid'),F('celacanto','Celacanto',80,15000,62,26,'#3b5c8c','#1d2f4a','#a9c2e0','spots'),F('tamboril','Tamboril',130,36000,52,36,'#4a3a2a','#251c14','#8a7458','lantern spots')],
  leg:F('kraken','Kraken',200,800000,110,44,'#8e1b4a','#4a0a24','#e07aa0','squid')}
];
const JUNK=[J('chinelo','Chinelo perdido',3,32,12,'UM CHINELO?!'),J('pneu','Pneu velho',2,30,30,'PNEU VELHO…'),J('celular','Celular de alguém',25,18,30,'ALÔ?!'),J('bota','Bota furada',4,28,30,'SÓ UMA BOTA…'),J('garrafa','Garrafa com mensagem',0,32,12,'MENSAGEM NA GARRAFA!',1),J('patinho','Patinho de borracha',15,26,24,'QUÉÉÉ!'),J('dentadura','Dentadura do vovô',40,28,18,'A DENTADURA DO VOVÔ!')];
/* Valores de referência da economia ficam presos aos peixes originais, para o conteúdo novo não bagunçar preços e prêmios. */
SCENES.forEach(s=>{s.ref=s.fish[4].val;s.bonus=s.fish[3].val*4;});
const NOVOS={rio:[F('traira','Traíra',25,20,40,18,'#8a7a52','#4f4326','#e9dfbf','spots'),F('surubim','Surubim',105,110,64,20,'#a89f8c','#3c3a36','#f1ece0','whiskers spots')],
 mar:[F('baiacu','Baiacu',25,130,30,27,'#d9c36a','#8a6f1f','#fbf4d0','spots'),F('garoupa','Garoupa',105,700,54,30,'#b5553c','#6e2a1a','#f3d5c8','spots')],
 gelo:[F('arenque','Arenque',25,750,34,13,'#8fb4c9','#3f6c86','#eef6fa'),F('peixegelo','Peixe-gelo',105,4000,54,20,'#cfeaf5','#7fb6cf','#ffffff','stripes')],
 abismo:[F('dragao','Peixe-dragão',25,4200,50,15,'#3a2a5c','#0e0a1c','#7a68b0','lantern'),F('colossal','Lula-colossal',105,24000,70,28,'#b34a6a','#5e1c33','#f0a9c0','squid')]};
SCENES.forEach(s=>{s.fish.push(...NOVOS[s.id]);s.fish.sort((a,b)=>a.min-b.min||a.val-b.val);});
/* Lote 6 (GD-I2 + GD-8): o passe deixou de pagar por peixe, e era ele que bancava boa parte do Rio (~7 mil moedas antes do Mar).
   Os peixes do Rio (não o chefão) passam a valer RIO_VM vezes mais. As referências (ref/bonus, usadas em baú, pacotes e prêmios) ficam presas aos valores originais. */
const RIO_VM=1.55;SCENES[0].fish.forEach(f=>{f.val=Math.round(f.val*RIO_VM);});
JUNK.push(J('lata','Lata de sardinha',6,26,16,'JÁ VEIO ENLATADA!'),J('bau','Baú do tesouro',0,30,26,'TESOURO!!!',1));
const FISH={};SCENES.forEach(s=>{s.fish.forEach(f=>FISH[f.id]=f);FISH[s.leg.id]=s.leg;});JUNK.forEach(j=>FISH[j.id]=j);
const SKINS=[{n:'Clássico',hull:'#e5483b',trim:'#ffffff',cost:0},{n:'Banana',hull:'#fdd835',trim:'#7a5230',cost:2500},{n:'Flamingo',hull:'#ff7eb3',trim:'#ffffff',cost:20000},{n:'Pirata',hull:'#3b3f4a',trim:'#d7b46a',cost:150000,flag:'#15161a'},{n:'Dourado',hull:'#ffb300',trim:'#fff3c4',cost:1000000,shine:1},{n:'Neon',hull:'#00bcd4',trim:'#ff4081',cost:-1,shine:1}];
const AUXC=['#42a5f5','#ab47bc','#26a69a','#ff7043','#ec407a','#8d6e63'],AUXX=[258,316,38,288,338,14];
const depthMax=(l=S.up.rod)=>30+15*l, vDown=(l=S.up.sink)=>130+14*l, vUp=(l=S.up.reel)=>170+28*l, cap=(l=S.up.hook)=>2+l,
      timeMax=(l=S.up.line)=>10+1.5*l, shieldsOf=(l=S.up.line)=>l>=7?2:l>=3?1:0;
const downCap=()=>Math.min(2,cap()), BITE_FRACTION=.60;
function canBite(){
  return G.phase==='down' ? G.hy>=G.biteY&&G.caught.length<downCap() : G.caught.length<cap();
}
// V2a (Lote 5): o ladrão só persegue/rouba na subida; na descida o anzol (até 2 peixes) está a salvo dele
const robbable=()=>G.caught.length>0&&G.phase!=='down';
const UPS=[
 {k:'rod',name:'Vara',ic:'rod',base:25,g:1.6,g0:1.45,knee:12,max:1e9,label:'Profundidade',val:l=>depthMax(l)+' m'},
 {k:'sink',name:'Chumbada',ic:'sink',base:30,g:1.65,max:15,label:'Descida',val:l=>dec(vDown(l)/PPM)+' m/s'},
 {k:'reel',name:'Carretilha',ic:'reel',base:35,g:1.7,max:12,label:'Subida',val:l=>dec(vUp(l)/PPM)+' m/s'},
 {k:'hook',name:'Anzol',ic:'hook',base:120,g:2.5,max:10,label:'Peixes por pescaria',val:l=>cap(l)},
 {k:'line',name:'Linha reforçada',ic:'line',base:40,g:1.6,max:1e9,label:'Fôlego',val:l=>String(timeMax(l)).replace('.',',')+'\u00a0s · '+shieldsOf(l)+' escudo'+(shieldsOf(l)==1?'':'s')},
 {k:'boat',name:'Barco auxiliar',ic:'boat',base:80,g:3,max:6,label:'Pesca automática',val:l=>l+' barco'+(l==1?'':'s')},
 {k:'motor',name:'Motor dos barcos',ic:'motor',base:100,g:1.6,max:15,label:'Velocidade',val:l=>'x'+dec(1+.35*l,2)}
];
/* Lote 6 (GD-5/GD-8): a vara tem uma curva mais suave nos níveis do Rio (g0 até o joelho) e depois volta ao crescimento normal (g),
   continuando do preço do joelho. Assim o Rio chega aos 200 m do chefão mais cedo, e o resto da curva não dá salto. */
const cost=u=>{const l=S.up[u.k];if(!u.knee)return Math.round(u.base*Math.pow(u.g,l));const k=Math.min(l,u.knee);return Math.round(u.base*Math.pow(u.g0,k)*Math.pow(u.g,l-k));};
const unit=()=>cost(UPS[0]);
const ru=()=>Math.round(SCENES[S.scene].ref*3*pm());
const PACKS=[{id:'p1',n:'Punhado de moedas',ic:'coin1',price:'R$ 4,90',m:4,min:800},{id:'p2',n:'Balde de moedas',ic:'coin3',price:'R$ 14,90',m:16,min:4000},{id:'p3',n:'Baú de moedas',ic:'chest',price:'R$ 34,90',m:45,min:15000}];
const packAmt=p=>Math.max(p.min,Math.round(ru()*p.m));
const starterAmt=()=>Math.max(1500,Math.round(ru()*8));
const piggyCap=()=>Math.max(5000,Math.round(ru()*40));
/* Lote 6: o cofrinho só é vendido com pelo menos metade cheia */
const piggyOk=()=>(S.piggy||0)>=piggyCap()*.5;
const RANKS=[['Novato',0],['Pescador',40],['Pescador experiente',150],['Mestre do anzol',500],['Capitão',1500],['Lobo do mar',4000],['Lenda dos mares',10000]];
const rankOf=n=>{let r=0;RANKS.forEach((x,i)=>{if(n>=x[1])r=i;});return r;};
const weekend=()=>{const d=new Date().getDay();return d===0||d===6;};
const EVENTS=[{id:'cardume',n:'Semana do Cardume',d:'Muito mais peixes na água'},{id:'ouro',n:'Maré de Ouro',d:'Peixes dourados aparecem 3x mais'},{id:'chefe',n:'Semana dos Chefões',d:'Chefões aparecem 2x mais e valem +50%'},{id:'combo',n:'Frenesi',d:'Combos valem o dobro'},{id:'achados',n:'Caça ao Tesouro',d:'Achados do fundo aparecem 4x mais e valem 3x'}];
const monday=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7));};
const weekKey=()=>{const t=monday();return t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate();};
const evt=()=>{if(window.__event!==undefined)return EVENTS.find(e=>e.id===window.__event)||{id:'',n:'',d:''};const t=monday(),w=Math.floor(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/6048e5);return EVENTS[((w%EVENTS.length)+EVENTS.length)%EVENTS.length];};
const ev=id=>evt().id===id;
/* Lote 6 (GD-I2): a meta da semana conta missões concluídas (WEEK_GOAL=12, em save.ts). */
function ensureWeek(){if(!S.week||S.week.k!==weekKey())S.week={k:weekKey(),p:0,got:false,u:2};}
const weekAmt=()=>Math.round(ru()*10);
const ITEMS=[{k:'isca',n:'Isca dourada',d:'4x mais peixes dourados',m:6,ic:'star'},{k:'ima',n:'Ímã de peixes',d:'Os peixes vêm até o anzol',m:5,ic:'hook'},{k:'escudo',n:'Bolha protetora',d:'+2 escudos contra choques',m:4,ic:'pearl'}];
const itemCost=it=>Math.round(ru()*it.m);
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

/* ================= ESTADO ================= */
/* Números da economia ajustados com o robô (tools/sim.mjs). */
const ECO={offEff:.35,offHours:4,pearlDiv:2e5,pearlExp:.42,pearlBonus:.1};
const UP0={rod:0,sink:0,reel:0,hook:0,line:0,boat:0,motor:0};
let S={coins:0,scene:0,unlocked:[true,false,false,false],up:Object.assign({},UP0),album:{},casts:0,missions:null,last:Date.now(),mute:false,
  best:{cast:0,depth:0,fish:0,combo:0,legend:0},x2:false,chestAt:0,streak:{day:'',n:0},skin:0,skins:[true,false,false,false,false,false],
  tut:false,tut2:false,rule2:false,starter:false,starterSeen:false,coinDot:false,piggy:0,rank:0,pearls:0,earned:0,lastDbl:-9,noads:false,pass:null,daily:null,
  maxT:0,tutDc:0,legDry:0,items:{isca:0,ima:0,escudo:0},ach:{},stats:{gold:0,junk:0,shocks:0,stolen:0,bosses:0,bossFail:0,full:0,clean:0,ads:0,shares:0,sec:0,spent:0,cuts:0,inter:0},cfg:{music:true,sfx:true,vib:true,r3d:'auto',lowfx:false,shake:true},week:null,prestiges:0,adbag:{d:'',n:0},rbSeen:0,txDone:[],d0:'',inter:{d:'',n:0,c:0,t:0,rw:0,free:0}};
let loadStatus='novo';
function load(){const r=loadState(S,{scenes:SCENES.length,skins:SKINS.length,upMax:Object.fromEntries(UPS.map(u=>[u.k,u.max])),fishIds:Object.keys(FISH),missionTypes:['fish','depth','total','gold','full','combo']});
  S=r.state;loadStatus=r.status;if(S.rank<0)S.rank=rankOf(S.best.fish);}
let saveFailed=false,noSave=false;
function save(){if(noSave)return;const ok=saveState(S);if(!ok&&!saveFailed){saveFailed=true;setTimeout(()=>banner('<b>Sem espaço para salvar</b>Libere espaço no aparelho para não perder o progresso.',5000),300);}if(ok)saveFailed=false;}
const timeOk=()=>!clockRolledBack(S);
/* Relógio travado (ENG-1/QA-7): se o relógio ficar atrás do maior horário já visto por 48 h seguidas,
   aceita o horário atual como certo (o baú recomeça em 3 h e a sequência diária zera). Se voltar ao normal antes, nada muda. */
const RB_WAIT=48*3600*1000;
function clockGuard(){
  if(clockRolledBack(S)){
    if(!S.rbSeen)S.rbSeen=Date.now();
    else if(Date.now()-S.rbSeen>=RB_WAIT){const n=Date.now();S.maxT=n;S.last=Math.min(S.last||n,n);S.rbSeen=0;S.chestAt=n+3*3600*1000;S.streak={day:'',n:0};save();return true;}
  }else if(S.rbSeen)S.rbSeen=0;
  return false;}
const pm=()=>1+ECO.pearlBonus*(S.pearls||0);
const rate=()=>S.up.boat*.6*(1+.35*S.up.motor)*SCENES[S.scene].mult*pm();
const pearlGain=()=>Math.floor(Math.pow((S.earned||0)/ECO.pearlDiv,ECO.pearlExp));
/* Lote 8 (QA-6): números em pt-BR, com vírgula e "mil/mi/bi/tri/qua" ("18,0 mil", "52,0 mi"), com espaço que não quebra */
const dec=(n,d=1)=>n.toFixed(d).replace('.',',');
function fmt(n){n=Math.floor(n);if(n<1e4)return n<1e3?String(n):Math.floor(n/1e3)+'.'+String(n%1e3).padStart(3,'0');const u=['\u00a0mil','\u00a0mi','\u00a0bi','\u00a0tri','\u00a0qua'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++;}return (n<100?dec(n):String(Math.round(n)))+u[i];}

/* ================= SOM E MÚSICA (ver audio.ts) ================= */
const sfx=(f,d,type,v,slide)=>AUDIO.beep(f,d,type,v,slide);
const noise=(d,v,fq)=>AUDIO.noise(d,v,fq);
const buzz=ms=>AUDIO.buzz(ms);
const jingle=(arr,gap)=>AUDIO.jingle(arr,gap);
const snd=(n,k)=>AUDIO.play(n,k);
function audioCfg(){AUDIO.configure({mute:S.mute,music:S.cfg.music,sfx:S.cfg.sfx,vib:S.cfg.vib});AUDIO.setScene(S.scene);}
function musicStart(){audioCfg();AUDIO.start();}
function setMute(m){S.mute=m;audioCfg();}

/* ================= BANNER ================= */
let bannerT=0,bannerTill=0;
function banner(html,ms=2600){const b=$('banner');b.innerHTML=html;b.classList.add('on');clearTimeout(bannerT);bannerTill=performance.now()+ms;bannerT=setTimeout(()=>b.classList.remove('on'),ms);}

/* ================= MISSÕES / DIÁRIO / PASSE / DESAFIO ================= */
function dkey(off=0){const d=new Date(Date.now()+off*864e5);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function mkey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1);}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function seedOf(s){let h=7;for(const ch of s)h=h*31+ch.charCodeAt(0)|0;return h;}
function ensureMissions(){
  const k=dkey();if(S.missions&&S.missions.day===k)return;
  const rnd=mulberry(seedOf(k));
  const av=SCENES[S.scene].fish.filter(f=>f.min<=depthMax());const best=av[av.length-1].val;
  // GD-4 (Lote 6): a missão de peixe só sorteia espécies que o jogador já pescou neste mar (com o álbum vazio, a mais rasa)
  const seen=av.filter(f=>S.album[f.id]&&S.album[f.id].n>0),pool=seen.length?seen:av.slice(0,1);
  const types=['fish','depth','total','gold','full','combo'];
  for(let i=types.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
  const list=types.slice(0,3).map(t=>{
    if(t==='fish'){const f=pool[Math.floor(rnd()*pool.length)];return{t,id:f.id,n:5+Math.floor(rnd()*6),p:0,r:Math.max(50,best*10)};}
    if(t==='depth'){
      const alcance=depthMax(),piso=alcance*BITE_FRACTION,reach=Math.floor(Math.min(alcance,timeMax()*vDown()/PPM)/5)*5;
      const n=5*Math.round(Math.min(reach,Math.max(piso+10,.55*alcance))/5);
      return{t,n,p:0,r:Math.max(50,best*15)};}
    if(t==='total')return{t,n:15+Math.floor(rnd()*4)*5,p:0,r:Math.max(50,best*10)};
    if(t==='gold')return{t,n:1,p:0,r:Math.max(100,best*25)};
    if(t==='combo')return{t,n:Math.min(cap(),3),p:0,r:Math.max(50,best*12)};
    return{t,n:3,p:0,r:Math.max(50,best*12)};
  });
  S.missions={day:k,list};
}
function mText(m){
  if(m.t==='fish')return 'Pesque '+m.n+'× '+FISH[m.id].name;
  if(m.t==='depth')return 'Desvie até '+m.n+' m e volte com a linha inteira';
  if(m.t==='total')return 'Pesque '+m.n+' peixes';
  if(m.t==='gold')return 'Pesque 1 peixe dourado';
  if(m.t==='combo')return 'Faça um combo x'+m.n;
  return 'Volte com o anzol cheio '+m.n+' vezes';
}
function missionProgress(caught,maxM,full,combo){
  const msgs=[];
  for(const m of S.missions.list){
    if(m.done)continue;
    if(m.t==='fish')m.p+=caught.filter(c=>c.def.id===m.id).length;
    else if(m.t==='total')m.p+=caught.filter(c=>!c.def.junk).length;
    else if(m.t==='gold')m.p+=caught.filter(c=>c.gold).length;
    else if(m.t==='depth'){if(maxM>=m.n)m.p=m.n;else m.p=Math.max(m.p,Math.floor(maxM));}
    else if(m.t==='combo')m.p=Math.max(m.p,Math.min(m.n,combo));
    else if(m.t==='full'&&full)m.p++;
    if(m.p>=m.n){m.p=m.n;m.done=true;S.coins+=m.r;ensurePass();S.pass.xp+=PASS_XP.missao;ensureWeek();S.week.p++;msgs.push('Missão concluída! +'+fmt(m.r));}
  }
  return msgs;
}
const ACH=[
 ['f100','Primeiros cem','Pesque 100 peixes',()=>S.best.fish>=100,3],['f1k','Mil na conta','Pesque 1.000 peixes',()=>S.best.fish>=1000,8],['f10k','Dez mil!','Pesque 10.000 peixes',()=>S.best.fish>=10000,20],
 ['d50','Molhando o pé','Chegue a 50 m de profundidade',()=>S.best.depth>=50,2],['d150','Mergulhador','Chegue a 150 m',()=>S.best.depth>=150,6],['d300','Fossa abissal','Chegue a 300 m',()=>S.best.depth>=300,15],
 ['c5','Mão cheia','Faça um combo x5',()=>S.best.combo>=5,3],['c10','Imparável','Faça um combo x10',()=>S.best.combo>=10,10],
 ['g1','Brilho','Pesque um peixe dourado',()=>S.stats.gold>=1||Object.values(S.album).some(a=>a.g>0),2],['g50','Febre do ouro','Pesque 50 peixes dourados',()=>S.stats.gold>=50,12],
 ['b1','Caçador de chefão','Capture um chefão',()=>S.best.legend>=1,8],['b4','Os quatro grandes','Capture o chefão de cada mar',()=>SCENES.every(s=>S.album[s.leg.id]),30],
 ['j1','Achado não é roubado','Pesque um achado do fundo',()=>JUNK.some(j=>S.album[j.id]),2],['jall','Colecionador de tralha','Encontre todos os achados do fundo',()=>JUNK.every(j=>S.album[j.id]),15],
 ['full20','Anzol lotado','Volte com o anzol cheio 20 vezes',()=>S.stats.full>=20,5],['clean25','Intocável','Faça 25 pescarias sem choque nem roubo',()=>S.stats.clean>=25,6],
 ['mar','Rumo ao mar','Libere o Mar',()=>S.unlocked[1],4],['gelo','Sangue frio','Libere o Gelo',()=>S.unlocked[2],8],['abismo','Sem fundo','Libere o Abismo',()=>S.unlocked[3],15],
 ['alb1','Rio completo','Complete o álbum do Rio',()=>SCENES[0].fish.every(f=>S.album[f.id])&&!!S.album[SCENES[0].leg.id],10],['alball','Enciclopédia','Complete o álbum inteiro',()=>Object.keys(FISH).every(id=>S.album[id]),50],
 ['p1','Vida nova','Aposente o barco pela primeira vez',()=>S.prestiges>=1||S.pearls>=1,10],['st7','Fiel','Pegue o bônus diário 7 dias seguidos',()=>S.streak.n>=7,10],
 ['boats','Frota completa','Tenha 6 barcos auxiliares',()=>S.up.boat>=6,6],['share','Contador de história','Compartilhe um recorde',()=>S.stats.shares>=1,3]];
const achAmt=a=>Math.max(50,Math.round(ru()*a[4]*.2));
const toastQ=[];let toastOn=false;
function toast(title,sub,ic){toastQ.push([title,sub,ic]);if(!toastOn){toastOn=true;setTimeout(nextToast,0);}}
/* Lote 8 (QA-5): com a tela de resultado aberta, a fila espera (o aviso não cobre o resultado). O primeiro aviso também
   espera um instante, porque a conquista é conferida no fim da pescaria logo antes de o resultado abrir. */
function nextToast(){if(resOn&&toastQ.length){toastOn=true;setTimeout(nextToast,400);return;}const q=toastQ.shift(),el=$('toast');if(!q){toastOn=false;return;}toastOn=true;el.innerHTML=icon(q[2]||'star')+'<div><b>'+q[0]+'</b>'+q[1]+'</div>';el.classList.add('on');snd('shield');setTimeout(()=>{el.classList.remove('on');setTimeout(nextToast,380);},2300);}
function checkAch(quiet){let n=0,tot=0;for(const a of ACH){if(S.ach[a[0]])continue;let ok=false;try{ok=!!a[3]();}catch(e){}if(!ok)continue;S.ach[a[0]]=1;const v=achAmt(a);S.coins+=v;n++;tot+=v;if(!quiet)toast('Conquista: '+a[1],'+'+fmt(v)+' moedas','trophy');}
  if(quiet&&n)setTimeout(()=>banner('<b>'+n+' conquista'+(n>1?'s':'')+'!</b>Pelo que você já tinha feito: +'+fmt(tot)+' moedas.',4200),1500);return n;}
const achCount=()=>ACH.filter(a=>S.ach[a[0]]).length;
/* Bolsa diária de vídeos premiados (baú e item): 6 por dia, também com Sem Anúncios. Fica travada com o relógio alterado. */
const AD_DAY=6;
const adLeft=()=>Math.max(0,AD_DAY-(S.adbag&&S.adbag.d===dkey()?S.adbag.n:0));
const adOk=()=>adLeft()>0&&timeOk();
function adTake(){const k=dkey();if(!S.adbag||S.adbag.d!==k)S.adbag={d:k,n:0};S.adbag.n++;}
const chestReady=()=>timeOk()&&Date.now()>=(S.chestAt||0);
const dailyReady=()=>timeOk()&&S.streak.day!==dkey();
const dailyN=()=>S.streak.day===dkey(-1)?(S.streak.n%7)+1:1;
const chestAmt=()=>Math.max(150,ru());
const dailyAmt=n=>Math.max(200,Math.round(ru()*(.5+.5*n)));
function ensurePass(){if(!S.pass||S.pass.m!==mkey())S.pass={m:mkey(),xp:0,got:0,pgot:0,prem:false,u:2};}
/* Lote 6 (GD-I2): o passe anda por missão concluída, bônus diário e chefão vencido (não por peixe).
   Chefão vale 1 (e não 5): com ~8 duelos por hora ativa (Lote 5), +5 levava o casual de 1 sessão/dia ao nível 10 no dia 12, e o de 3 sessões no dia 7–8. */
const PASS_XP={missao:3,diario:2,chefe:1};
const passNeed=i=>PASS_STEP*i;
/* dias que faltam para o passe do mês acabar (conta hoje); com menos de 7, o premium não é vendido */
const passDaysLeft=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate()+1;};
const PASS_MIN_DAYS=7;
const passFree=i=>Math.max(100,Math.round(ru()*(1+.3*i)));
const passPremTxt=i=>i===10?'Barco Neon':i===5?'1 pérola':'3x moedas';
function grantPrem(i){if(i===10){S.skins[5]=true;return 'Barco Neon liberado';}if(i===5){S.pearls=(S.pearls||0)+1;return '+1 pérola';}const v=passFree(i)*3;S.coins+=v;return '+'+fmt(v)+' moedas';}
function checkPass(){ensurePass();const p=S.pass,msgs=[];while(p.got<10&&p.xp>=passNeed(p.got+1)){p.got++;const v=passFree(p.got);S.coins+=v;msgs.push('Passe nível '+p.got+': +'+fmt(v));}
  if(p.prem)while(p.pgot<p.got){p.pgot++;msgs.push('Premium nível '+p.pgot+': '+grantPrem(p.pgot));}return msgs;}
function ensureDaily(){if(!S.daily||S.daily.day!==dkey())S.daily={day:dkey(),tries:0,best:0,scene:-1};}
/* Lote 8 (CMO P2): mar em que saiu o melhor resultado da Pesca do Dia (save antigo: -1, usa o mar atual) */
const dailyScene=()=>S.daily&&S.daily.scene>=0&&S.daily.scene<SCENES.length?S.daily.scene:S.scene;
function shareText(){return'Desce Anzol, meus recordes:\nMelhor pescaria: '+fmt(S.best.cast)+' moedas\nProfundidade: '+S.best.depth+' m\nMaior combo: x'+S.best.combo+'\nPeixes pescados: '+fmt(S.best.fish)+'\nLendários: '+S.best.legend+'\nTítulo: '+RANKS[S.rank||0][0]+'\nConsegue me passar?';}
function dailyText(){ensureDaily();const d=new Date();return'Pesca do Dia '+d.getDate()+'/'+(d.getMonth()+1)+' no Desce Anzol: fiz '+fmt(S.daily.best)+' moedas no '+SCENES[dailyScene()].name+'! O mar é o mesmo para todo mundo hoje. Consegue me passar?';}

/* ================= JOGO ================= */
const G={phase:'idle',hx:TIPX,hy:0,caught:[],time:0,shields:0,ents:[],maxPx:0,reached:0,camY:-SKY,camK:0,upPend:false,biteY:0,hadDuel:false,t:0,rt:0,floats:[],shake:0,castT:0,boatAcc:0,boatTick:0,combo:0,comboT:9,maxCombo:0,slow:0,flash:0,pop:null,
  hearts:3,stun:0,freeze:0,tutPause:false,rev:0,revived:false,tutor:null,duel:null,mode:null,arm:{},boost:{},punch:0,hits:0};
const P=[],CO=[],FL=[];
const hash=k=>{const v=Math.sin(k*127.1+3.3)*43758.5453;return v-Math.floor(v);};
/* Lote 4: partículas e textos flutuantes com campos numéricos já em ponto flutuante (mesmo motivo de ent()). */
function part(o){const p={x:.5,y:.5,vx:.5,vy:.5,life:.5,k:.5,r:.5,col:'',type:'',g:.5};for(const k in o)p[k]=o[k];return p;}
function burst(x,y,n,col,spd=110,type='dot',g=0){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=spd*(.3+Math.random()*.9);P.push(part({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,k:1.4+Math.random(),r:2+Math.random()*3,col,type,g}));}}
function ring(x,y,col){P.push(part({x,y,vx:0,vy:0,life:1,k:2.6,r:6,col,type:'ring',g:0}));}
function splash(x){for(let i=0;i<18;i++)P.push(part({x:x+(Math.random()-.5)*14,y:0,vx:(Math.random()-.5)*190,vy:-110-Math.random()*200,life:1,k:1.5,r:2+Math.random()*3,col:'#ffffff',type:'drop',g:560}));ring(x,2,'#ffffff');snd('splash');}
function coinFly(n){for(let i=0;i<n;i++)CO.push({x:BOATX+30+(Math.random()-.5)*40,y:-G.camY-40+(Math.random()-.5)*20,t:-i*.045,d:.55+Math.random()*.25,ox:(Math.random()-.5)*120});}

function pickFish(d,R){
  const av=SCENES[S.scene].fish.filter(f=>f.min<=d);let tot=0;const ws=av.map((f,i)=>{const w=i===av.length-1?3:i===av.length-2?2:1;tot+=w;return w;});
  let r=R()*tot;for(let i=0;i<av.length;i++){r-=ws[i];if(r<=0)return av[i];}return av[0];
}
/* Lote 4: todo ser (peixe, perigo, lixo, chefão) nasce com o mesmo formato e com os campos numéricos já em ponto flutuante.
   Com formatos diferentes e campos que nascem inteiros, o V8 criava um número novo no heap a cada quadro para cada
   ser atualizado (~9 KB/quadro com 70 seres). Os valores são os mesmos de antes; os campos que faltavam valem 0/false/null. */
function ent(o){const e={kind:'',def:null,gold:false,val:.5,x:.5,y:.5,vx:.5,base:.5,shy:false,r:.5,ph:.5,z:.5,face:.5,junk:false,legend:false,near:0,dead:false,cool:.5,scare:.5,fed:false};
  e.val=0;e.x=0;e.y=0;e.vx=0;e.base=0;e.r=0;e.ph=0;e.z=1;e.face=0;e.cool=0;e.scare=0;
  for(const k in o)e[k]=o[k];return e;}
function genEnts(seeded){
  const R=seeded||Math.random,out=[],sc=SCENES[S.scene];G.maxPx=depthMax()*PPM;
  const dens=ev('cardume')?.7:1,pj=ev('achados')?.18:.045,pg=(weekend()?.08:.04)*(ev('ouro')?3:1)*(G.arm&&G.arm.isca&&!seeded?4:1);
  for(let y=80;y<G.maxPx+30;y+=(42+R()*24)*dens){
    const d=y/PPM,r=R();
    const pc=d<8?0:Math.min(.28,.07+d/1400)+S.scene*.015, ps=d<25?0:Math.min(.18,.05+d/2200);
    const x=40+R()*(W-80),dir=R()<.5?-1:1,ph=R()*6,z=.88+R()*.22;
    if(r<pc)out.push({kind:'cut',x,y,vx:dir*(15+R()*30),r:15,ph,z:1});
    else if(r<pc+ps){const sp=70+R()*50;out.push({kind:'steal',x,y,vx:dir*sp,base:sp,r:S.scene===0?13:19,ph:0,z:1});}
    else if(r<pc+ps+.05)continue;
    else if(R()<pj){const j=JUNK[Math.floor(R()*JUNK.length)];out.push({kind:'fish',def:j,junk:true,gold:false,val:(j.bonus?Math.round(sc.bonus):Math.round(j.val*sc.mult))*(ev('achados')?3:1),x,y,vx:dir*8,base:8,r:13,ph,z:1});}
    else{const def=pickFish(d,R),gold=R()<pg,rank=sc.fish.indexOf(def),sp=28+rank*17+R()*25,rad=Math.min(30,Math.max(def.w,def.h)*.38);
      let val=def.val*(1+Math.max(0,d-150)/300);const bv=Math.round(val);if(gold)val*=5;
      out.push({kind:'fish',def,gold,val:Math.round(val),x,y,vx:dir*sp,base:sp,shy:rank>=3||gold,r:rad,ph,z});
      if(rank===0&&!gold&&R()<.5)for(let k=1;k<=2;k++)out.push({kind:'fish',def,gold:false,val:bv,x:Math.max(40,Math.min(W-40,x-dir*k*24)),y:y+(k%2?10:-9),vx:dir*sp,base:sp,shy:false,r:rad,ph:R()*6,z});}
  }
  // chefão (Lote 5): chance normal de 6% (12% no evento) e garantia: após 9 descidas elegíveis sem duelo, ele aparece perto do topo da zona dele.
  // A Pesca do Dia (com semente) não usa a garantia, para o mar continuar igual para todo mundo.
  const legOk=depthMax()>=sc.leg.min+5,legForce=legOk&&!seeded&&(S.legDry||0)>=9;
  if(legOk&&(legForce||R()<(ev('chefe')?.12:.06))){const y=(legForce?sc.leg.min+2+R()*Math.min(20,depthMax()-sc.leg.min-5):sc.leg.min+R()*(depthMax()-sc.leg.min-3))*PPM;
    out.push({kind:'fish',def:sc.leg,legend:true,gold:false,val:Math.round(sc.leg.val*(ev('chefe')?1.5:1)),x:W/2,y,vx:(R()<.5?-1:1)*110,base:110,shy:false,r:30,ph:0,z:1});}
  // 1º lançamento de um save novo (V2): o dourado nada devagar para o meio, logo depois do perigo do tutorial (o tutorial manda arrastar
  // para a direita), em vez de fugir pela borda. Save antigo já tem tut2 e não muda nada.
  if(!S.tut2&&S.casts===0){const def=sc.fish[0];out.push({kind:'fish',def,gold:true,val:def.val*5,x:TIPX+46,y:430,vx:-10,base:10,shy:false,r:14,ph:1,z:1.25});}
  for(const e of out)e.face=e.vx>=0?1:-1;
  G.ents=out.map(ent);
}
function startCast(){
  if(G.phase!=='idle'||adOn||resOn||paused)return;
  ensureMissions();G.hits=0;G.recD=false;G.mile=0;AUDIO.setIntensity(1);
  G.boost={};if(G.mode!=='daily')for(const it of ITEMS)if(G.arm[it.k]&&S.items[it.k]>0){S.items[it.k]--;G.boost[it.k]=true;}G.arm={};
  G.cheerUntil=0;G.phase='down';G.hx=TIPX;G.hy=0;G.caught=[];G.time=timeMax();G.shields=shieldsOf()+(G.boost.escudo?2:0);G.reached=0;G.castT=0;G.combo=0;G.comboT=9;G.maxCombo=0;
  G.hearts=3;G.stun=0;G.freeze=0;G.tutPause=false;G.rev=0;G.revived=false;G.tutor=null;G.duel=null;G.upPend=false;G.pop=null;G.hadDuel=false;
  const L=G.ents.find(e=>e.legend&&!e.dead);
  // Mesmo com sonar, nunca abrir a mordida dos pequenos antes do piso.
  G.biteY=Math.max(G.maxPx*BITE_FRACTION,L?L.y+2*PPM:0);
  if(L)banner('<b>SONAR: '+L.def.name+' a '+Math.round(L.y/PPM)+' m!</b>Os pequenos só mordem depois dele.',2600);
  if(!S.tut){G.ents=G.ents.filter(e=>e.y>400);G.tutor=ent({kind:'cut',x:TIPX,y:290,vx:0,base:20,r:15,ph:0,z:1,face:1});G.ents.push(G.tutor);}
  $('nav').style.display='none';idleBtns(false);snd('cast');splash(TIPX);
}
// Presentes, Desafio e Ajustes só agem parados (G.phase==='idle'); na pescaria só tapavam o topo, de onde vêm os perigos,
// e engoliam o toque. visibility (e não display) para não mexer no layout do HUD. O botão de moedas fica: é o destino delas.
function idleBtns(on){for(const k of ['gift','desafio','cfgbtn','nextsea'])$(k).style.visibility=on?'':'hidden';}
function goUp(){
  if(G.phase!=='down')return;
  if(G.tutPause){G.upPend=true;return;}
  G.upPend=false;G.phase='up';snd('reel');
  if(G.caught.length>=downCap()){
    G.pop={text:'2/2 · PUXANDO!',life:1.25,col:'#ffd23f',pull:true};
  }
}
function endCast(total){
  // seca de chefão (Lote 5): conta descidas que podiam ter chefão e não tiveram duelo; a Pesca do Dia não entra
  if(G.mode!=='daily'&&depthMax()>=SCENES[S.scene].leg.min+5&&!G.hadDuel)S.legDry=Math.min(99,(S.legDry||0)+1);
  if(G.mode==='daily'){ensureDaily();S.daily.tries++;if((total||0)>S.daily.best){S.daily.best=total||0;S.daily.scene=S.scene;}}
  AUDIO.setIntensity(0);G.mode=null;G.phase='idle';G.hy=0;G.hx=TIPX;G.stun=0;G.tutPause=false;G.rev=0;G.duel=null;genEnts();
  $('nav').style.display='flex';idleBtns(true);S.casts++;if(S.casts===2)S.rule2=true;IN().c++;G.boost={};checkAch();updateHud();save();
  if(S.casts>=12&&!S.starter&&!S.starterSeen){S.starterSeen=true;S.coinDot=true;$('cdot').style.display='block';save();}
}
let legCard=null;
function finish(){
  let total=0;const news=[];let leg=null;
  for(const c of G.caught){total+=c.val;const a=S.album[c.def.id]||(S.album[c.def.id]={n:0,g:0});if(!a.n)news.push(c.def.name);a.n++;if(c.gold)a.g++;if(c.legend){leg=c;S.best.legend++;}}
  S.coins+=total;S.earned=(S.earned||0)+total;const nf=G.caught.filter(c=>!c.def.junk).length;S.best.fish+=nf;S.piggy=Math.min(piggyCap(),(S.piggy||0)+total*.2);
  ensurePass();if(leg)S.pass.xp+=PASS_XP.chefe;ensureWeek();
  const dm=Math.floor(G.reached/PPM);let rec=false;
  const good=total>0&&S.casts>3&&S.casts-(S.lastDbl==null?-9:S.lastDbl)>=3&&total>=S.best.cast*.4;
  if(total>S.best.cast){if(S.best.cast>0&&S.casts>5)rec=true;S.best.cast=total;}
  if(dm>S.best.depth)S.best.depth=dm;if(G.maxCombo>S.best.combo)S.best.combo=G.maxCombo;
  const msgs=missionProgress(G.caught,G.reached/PPM,G.caught.length>=cap(),G.maxCombo).concat(checkPass());
  if(!S.week.got&&S.week.p>=WEEK_GOAL){S.week.got=true;const wv=weekAmt();S.coins+=wv;ITEMS.forEach(it=>S.items[it.k]+=2);msgs.push('Meta da semana! +'+fmt(wv)+' e 2 de cada item');}
  const nr=rankOf(S.best.fish);if(nr>(S.rank||0)){S.rank=nr;const rw=Math.round(ru()*3);S.coins+=rw;msgs.push('Novo título: '+RANKS[nr][0]+'! +'+fmt(rw));}
  ensureDaily();const dRec=G.mode==='daily'&&total>S.daily.best;
  const n=G.caught.length,wasDaily=G.mode==='daily',dTry=S.daily.tries+1;
  splash(G.hx);S.tut2=true;
  G.caught.forEach((f,i)=>FL.push({def:f.def,gold:f.gold,x0:G.hx,t:-i*.07,d:.5}));
  if(n>=cap())S.stats.full++;if(n&&!(G.hits>0))S.stats.clean++;
  const res={total,list:G.caught.slice(),combo:G.maxCombo,depth:dm,rec,news,msgs,daily:wasDaily?(dRec?'Pesca do Dia: novo melhor resultado!':'Pesca do Dia: tentativa '+dTry+' de 3'):'',leg,dbl:good&&!wasDaily&&!leg,share:rec||!!leg||(wasDaily&&dRec)};
  if(leg)legCard={id:leg.def.id,val:leg.val};
  if(n)G.cheerUntil=G.rt+1.4;
  endCast(total);
  if(n){setTimeout(()=>coinFly(Math.min(14,4+n*2)),350+n*70);showResult(res);}
  else banner('Nada dessa vez… tente de novo!'+(res.daily?'<br>'+res.daily:'')+(msgs.length?'<br>'+msgs.join('<br>'):''),msgs.length?3800:2200);
}
/* ---- Tela de resultado: peixes pescados, contagem de moedas, recordes e botões ---- */
let resOn=false,resData=null,resTimer=0;
// V3: peixe ocupa o cartão (antes ficava miúdo no meio) e o canvas é 3x para não borrar no cartão maior
function fishCanvas(def,gold,sil){const cn=document.createElement('canvas');cn.width=252;cn.height=168;const x=cn.getContext('2d');x.setTransform(3,0,0,3,0,0);x.translate(def.junk?42:41,29);const k=Math.min(1.6,68/def.w,36/def.h);x.scale(k,k);drawFish(x,def,gold,0,sil);return cn;}
function resCount(from,to){clearInterval(resTimer);const t0=performance.now(),dur=window.__simMode?0:Math.min(1300,520+resData.list.length*70),el=$('resval'),box=el.parentNode;let k=0;box.classList.toggle('counting',dur>0);
  const stepf=()=>{const p=dur?Math.min(1,(performance.now()-t0)/dur):1,e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);
    if(p<1){if(k++%2===0)snd('count',Math.floor(e*22));}
    else{clearInterval(resTimer);resTimer=0;el.textContent=fmt(to);box.classList.remove('counting');el.classList.add('bump');setTimeout(()=>el.classList.remove('bump'),220);if(resData)snd(resData.rec||resData.leg?'record':'coin',3);}};
  resTimer=setInterval(stepf,33);stepf();}
function showResult(r){resData=r;resOn=true;const n=r.list.length;
  const T=$('restitle');T.textContent=r.leg?'CHEFÃO CAPTURADO!':r.rec?'NOVO RECORDE!':n>=cap()?'ANZOL CHEIO!':'BOA PESCARIA!';T.className=r.leg||r.rec?'gold':'';
  const fl=$('resfish');fl.innerHTML='';fl.className=n<=3?'n3':n<=6?'n6':''; // V3: poucos peixes = cartões grandes
  r.list.slice(0,12).forEach((f,i)=>{const d=document.createElement('div');d.className='rf'+(f.legend?' l':f.gold?' g':'');d.style.animationDelay=(120+i*55)+'ms';d.appendChild(fishCanvas(f.def,f.gold,false));fl.appendChild(d);});
  if(n>12){const d=document.createElement('div');d.className='rf more';d.textContent='+'+(n-12);fl.appendChild(d);}
  $('reschips').innerHTML=['<span class="chip">'+n+' captura'+(n>1?'s':'')+'</span>','<span class="chip">'+r.depth+' m</span>',r.combo>1?'<span class="chip c">combo x'+r.combo+'</span>':''].join('');
  const m=[];if(r.daily)m.push('<b>'+r.daily+'</b>');if(r.news.length)m.push('<b>Novo no álbum:</b> '+r.news.join(', '));r.msgs.forEach(x=>m.push(x));
  $('resmsgs').innerHTML=m.join('<br>');
  const db=$('resdbl');db.style.display=r.dbl?'':'none';db.textContent=(S.noads?'Dobrar\u00a0grátis':'▶\u00a0Vídeo:\u00a0dobrar')+' +'+fmt(r.total).replace(/ /g,'\u00a0');if(r.dbl)S.lastDbl=S.casts;
  $('resshare').style.display=r.share?'':'none';
  // funil do Sem Anúncios (sem janela): depois do 2º anúncio entre partidas, uma linha discreta que abre a loja
  const na=$('resnoads');na.style.display=noadsLine()?'':'none';na.textContent='Jogar sem anúncios – '+price('noads','R$ 12,90');
  $('result').classList.add('on');$('result').classList.toggle('gold',!!(r.rec||r.leg));confetti(r.rec||r.leg?26:16);resCount(0,r.total);
}
/* V3: confete leve. Só elementos com animação de transform/opacity (o compositor faz o trabalho), some sozinho em 2,8 s.
   Desligado com "tremer a tela" desligado ou movimento reduzido. Posições por hash: o print sai igual sempre. */
let confT=0;
function confetti(n){const box=$('resconf');clearTimeout(confT);box.innerHTML='';if(!shakeOn())return;
  const cols=['#ffd23f','#ff5a6e','#5ef0a0','#7fd6ff','#ffffff','#ff9f43','#c77dff'];let h='';
  for(let i=0;i<n;i++){const a=hash(i+1.3),b=hash(i+7.7),c=hash(i+19.1);h+='<i style="left:'+(3+a*92).toFixed(1)+'%;top:'+(28+b*66).toFixed(1)+'%;background:'+cols[i%cols.length]+';animation-delay:'+Math.round(c*380)+'ms;--x:'+Math.round((a-.5)*90)+'px;--r:'+Math.round(240+c*480)+'deg'+(i%3?'':';border-radius:50%;width:8px;height:8px')+'"></i>';}
  box.innerHTML=h;confT=setTimeout(()=>{box.innerHTML='';},2800);}
function closeResult(noInter){if(!resOn)return;
  if(resTimer&&!window.__simMode){clearInterval(resTimer);resTimer=0;$('resval').textContent=fmt(resData.total*(resData.doubled?2:1));snd('coin',3);return;}
  clearInterval(resTimer);resTimer=0;resOn=false;G.cheerUntil=G.rt+1.4;closedAt=performance.now();$('result').classList.remove('on');clearTimeout(confT);$('resconf').innerHTML='';const r=resData,leg=r&&r.leg;resData=null;
  if(noInter!==true)maybeInter(r);
  if(leg&&legCard)setTimeout(()=>{if(G.phase==='idle'&&!adOn&&!panel&&!resOn)openPanel('legend');},260);}
function lineCut(){
  const n=G.caught.length;G.shake=.5;G.flash=.25;snd('snap');buzz([60,40,120]);S.stats.cuts++;
  banner('<b style="color:#e53935">A linha arrebentou!</b>'+(n?'Você perdeu '+n+' captura'+(n>1?'s':'')+'.':'Três choques na mesma descida arrebentam a linha.'),2600);
  burst(G.hx,G.hy,18,'#ffffff',160);G.caught=[];endCast(0);
}
function shock(e){
  e.cool=1.6;G.shake=.3;G.flash=.22;buzz(90);snd(G.shields>0?'shield':'shock');
  if(G.shields>0){G.shields--;addFloat(e.x,e.y,'ESCUDO!','#9be7ff',18);burst(e.x,e.y,14,'#9be7ff',150);return;}
  G.hearts--;G.stun=1;G.combo=0;S.stats.shocks++;G.hits=(G.hits||0)+1;
  const n=G.caught.length?Math.max(1,Math.ceil(G.caught.length*.3)):0;
  for(let i=0;i<n;i++){const l=G.caught.pop();P.push(part({x:G.hx,y:G.hy+10,vx:(Math.random()-.5)*140,vy:70+Math.random()*60,life:1,k:1.1,r:5,col:l.gold?'#ffd23f':l.def.c1,type:'dot',g:0}));}
  if(G.phase==='down')G.time=Math.max(.5,G.time-2);
  addFloat(G.hx,G.hy-18,n?'CHOQUE! -'+n:'CHOQUE!','#fff176',18);burst(G.hx,G.hy,16,'#fff176',170,'star');
  if(G.hearts<=0){if(G.caught.length&&!G.revived){G.rev=5;$('revtxt').textContent='Você ainda tem '+G.caught.length+' captura'+(G.caught.length>1?'s':'')+' no anzol.';$('revyes').textContent=S.noads?'Salvar a pescaria (grátis)':'Ver vídeo e salvar a pescaria';$('rev').style.display='flex';revAt=performance.now();}else lineCut();}
}
function catchFish(e){
  const pull=G.pop?.pull?G.pop:null;
  e.dead=true;G.combo=G.comboT<2.5?G.combo+1:1;G.comboT=0;G.maxCombo=Math.max(G.maxCombo,G.combo);
  const v=Math.round(e.val*(1+(ev('combo')?.3:.15)*(G.combo-1))*(S.x2?2:1)*pm());
  G.caught.push({def:e.def,gold:e.gold,val:v});G.freeze=e.gold?.09:.05;G.punch=e.gold?1.6:1;
  addFloat(e.x,e.y-10,'+'+fmt(v),e.gold?'#ffe066':'#ffffff',e.gold?22:17);
  burst(e.x,e.y,10,e.gold?'#ffe066':'#d9f6ff',120);ring(e.x,e.y,e.gold?'#ffe066':'#ffffff');
  if(e.junk){G.pop={text:e.def.pop,life:1.3,col:'#ffffff'};snd('junk');buzz(30);S.stats.junk++;}
  else if(e.gold){G.pop={text:'DOURADO!',life:1,col:'#ffd23f'};G.slow=.3;G.flash=.2;burst(e.x,e.y,14,'#fff3a6',170,'star');snd('gold');buzz(60);S.stats.gold++;}
  else{if(G.combo>1)G.pop={text:'COMBO x'+G.combo,life:.9,col:'#7ef0ff'};snd('catch',G.combo);buzz(15);}
  if(G.phase==='down'&&G.caught.length>=downCap())goUp();
  else if(pull)G.pop=pull;
  else if(G.caught.length>=cap())addFloat(G.hx,G.hy-36,'ANZOL CHEIO!','#ffd23f',17);
}
const DUELS=['mash','timing','stopgo','sides'];
function newZone(d){d.z=.2+Math.random()*.6;}
function newSide(d){d.side=Math.random()<.5?-1:1;d.st=1.05;d.gap=.2;}
function startDuel(e){AUDIO.setIntensity(2);snd('boss');G.hadDuel=true;S.legDry=0;const k=DUELS[S.scene]||'mash';
  G.duel={e,k,t:k==='mash'?7:k==='timing'?10:k==='stopgo'?11:12,p:k==='mash'?.38:k==='stopgo'?.1:0,decay:.2+.05*S.scene,m:.5,dir:1,z:.5,hw:.085,ph:'go',pt:1.6,side:1,st:1.5,gap:.3,bad:0};
  if(k==='timing')newZone(G.duel);if(k==='sides')newSide(G.duel);
  G.pop=null;G.flash=.3;G.shake=.4;buzz(150);}
function duelGood(d,amt){d.p=Math.min(1.01,d.p+amt);burst(G.hx+(Math.random()-.5)*30,G.hy+12,5,'#ffffff',120);snd('tap',d.p);buzz(10);if(d.p>=1)duelWin();}
function duelBad(d,amt){d.p=Math.max(0,d.p-amt);d.bad=.35;G.shake=.2;snd('miss');buzz(40);}
function duelTap(x){const d=G.duel;if(!d)return;
  if(d.k==='mash')duelGood(d,.07);
  else if(d.k==='timing'){if(Math.abs(d.m-d.z)<=d.hw){ring(G.hx,G.hy,'#5ef0a0');duelGood(d,.2);if(G.duel)newZone(d);}else duelBad(d,.14);}
  else if(d.k==='stopgo'){if(d.ph==='go')duelGood(d,.046);else duelBad(d,.11);}
  else{if(d.gap>0)return;const sd=x==null?d.side:(x<W/2?-1:1);if(sd===d.side){duelGood(d,.112);if(G.duel)newSide(d);}else{duelBad(d,.12);newSide(d);}}}
function duelWin(){const e=G.duel.e;G.duel=null;AUDIO.setIntensity(1);S.stats.bosses++;snd('win');e.dead=true;const v=Math.round(e.val*(S.x2?2:1)*pm());G.caught.push({def:e.def,gold:false,legend:true,val:v});
  G.pop={text:'LENDÁRIO!',life:1.5,col:'#ffd23f'};G.slow=.6;G.flash=.4;burst(e.x,e.y,30,'#ffd23f',240,'star');ring(e.x,e.y,'#ffe066');addFloat(e.x,e.y-26,'+'+fmt(v),'#ffe066',26);jingle([523,659,784,1047,1319],70);buzz(250);
  if(G.phase==='down'&&G.caught.length>=downCap())goUp();} // Tribunal 2026-12-23 (QA-3): anzol cheio pelo chefão sobe na hora
function duelLose(){const e=G.duel.e;G.duel=null;AUDIO.setIntensity(1);S.stats.bossFail++;snd('lose');e.dead=true;G.pop={text:'ESCAPOU!',life:1.2,col:'#ff8a80'};burst(e.x,e.y,22,'#9be7ff',200);sfx(420,.5,'sawtooth',.06,-300);buzz(100);}
let adOn=false,hiddenDuringAd=false;
const AD={live:adsLive,show:showRewarded}; // camada trocável nos testes (stub do vídeo real)
// fim do vídeo: se o app foi para o fundo durante o vídeo, a pescaria fica pausada ao voltar (QA-8)
function adEnd(){adOn=false;lastT=0;holdGuard();if(hiddenDuringAd&&G.phase!=='idle')setPaused(true);hiddenDuringAd=false;}
function showAd(cb){S.stats.ads++;IN().rw=iNow();if(S.noads){cb();updateHud();save();return;}
  hiddenDuringAd=false;
  if(AD.live()){adOn=true;AUDIO.suspend();AD.show().then(ok=>ok,()=>false).then(ok=>{adEnd();AUDIO.resume();if(ok){cb();updateHud();save();}else{
    // vídeo falhou durante o "salvar a pescaria": a escolha volta para a tela, com o tempo cheio (ENG-6)
    if(G.rev>0){G.rev=5;$('revbar').style.width='100%';$('rev').style.display='flex';revAt=performance.now();}
    banner('<b>Vídeo indisponível</b>Tente de novo daqui a pouco.',3000);}});return;}
  adOn=true;let n=3;const el=$('ad'),nn=$('adn');el.style.display='flex';nn.textContent=n;
  const iv=setInterval(()=>{n--;if(n<=0){clearInterval(iv);el.style.display='none';adEnd();cb();updateHud();save();}else nn.textContent=n;},1000);}
/* ---- Anúncio entre partidas, modo Leve (Tribunal 2026-12-22; regra no CLAUDE.md) ----
   Só no app nativo com anúncios ligados: na web/PWA nunca aparece. Só ao fechar o resultado, parado no barco, sem painel.
   Precisa de ≥7 lançamentos E ≥5 min desde o último. Nada no dia da instalação, antes de 25 lançamentos nem nos 3 primeiros
   minutos de cada sessão; no máximo 2 por sessão e 4 por dia (com o relógio alterado o dia não vira).
   Adia para o próximo resultado, sem zerar a contagem: chefão, "dobrar" oferecido, Pesca do Dia, vídeo premiado há <3 min.
   Isentos: Sem Anúncios e 72 h depois de qualquer compra. Se o anúncio falhar, o jogo segue e não tenta de novo agora. */
const INTER={delayMs:600,every:7,gapMs:5*60e3,graceCasts:25,sessGraceMs:3*60e3,sessCap:2,dayCap:4,afterRewardMs:3*60e3,buyFreeMs:72*3600e3,newSessMs:30*60e3};
const INTER_AD={live:adsLive,show:showInterstitial}; // camada trocável nos testes e no robô
const iNow=()=>window.__interNow?window.__interNow():Date.now(); // o robô acelera o relógio só desta regra
const IN=()=>S.inter||(S.inter={d:'',n:0,c:0,t:0,rw:0,free:0});
let sessT0=iNow(),sessInter=0,interDue=-1;const interLog=[];
function interNewSession(){sessT0=iNow();sessInter=0;}
// tempo desde x; com o relógio voltado (e ainda não aceito) o resultado é negativo e nada libera
const ago=x=>{const d=iNow()-(x||0);return d<0&&timeOk()?Infinity:d;};
function interDay(){const I=IN(),k=dayKey(iNow());if(I.d!==k&&timeOk()){I.d=k;I.n=0;}return I;}
/* Motivo para NÃO mostrar agora ('' = pode). 'adiado' = já valeria, mas o momento é ruim: fica para o próximo resultado. */
function interWhy(r){
  if(!INTER_AD.live())return 'desligado';
  if(S.noads)return 'semanuncios';
  const I=interDay(),now=iNow();
  if(now<(I.free||0))return 'compra';
  if(dayKey(now)===S.d0)return 'instalacao';
  if(S.casts<INTER.graceCasts)return 'carencia';
  if(ago(sessT0)<INTER.sessGraceMs)return 'inicio';
  if(sessInter>=INTER.sessCap||I.n>=INTER.dayCap)return 'teto';
  if(I.c<INTER.every)return 'lancamentos';
  if(ago(I.t)<INTER.gapMs)return 'tempo';
  if(G.phase!=='idle'||adOn||panel||resOn||paused||G.rev>0)return 'tela';
  if(r&&(r.leg||r.dbl||r.daily)||ago(I.rw)<INTER.afterRewardMs)return 'adiado';
  return '';}
/* Tribunal 2026-12-23 (Lote N, jurídico-6): o anúncio só abre 600 ms depois do toque que fechou o resultado, para o toque seguinte
   não cair nele. Nesse meio-tempo não dá para lançar (tapCastOk); se algo abrir (painel, app no fundo), fica para o próximo resultado. */
let interWait=false;
function maybeInter(r){const why=interWhy(r);
  if(why==='adiado'){if(interDue<0)interDue=S.casts;return;}
  if(why)return;
  if(window.__simMode||!(INTER.delayMs>0)){showInter();return;}
  interWait=true;setTimeout(()=>{interWait=false;const w=interWhy(r);if(w==='tela'||document.hidden){if(interDue<0)interDue=S.casts;return;}if(!w)showInter();},INTER.delayMs);}
function showInter(){
  const I=IN(),late=interDue<0?0:S.casts-interDue;interDue=-1;
  adOn=true;hiddenDuringAd=false;AUDIO.suspend();
  INTER_AD.show().then(ok=>ok,()=>false).then(ok=>{adEnd();AUDIO.resume();
    I.t=iNow();I.c=0; // apareceu ou falhou: a contagem recomeça (sem nova tentativa logo em seguida)
    if(ok){I.n++;sessInter++;S.stats.inter=(S.stats.inter||0)+1;interLog.push({t:I.t,late,casts:S.casts});
      if(S.stats.inter===2&&!S.noads){S.coinDot=true;$('cdot').style.display='block';}}
    save();});}
const noadsLine=()=>!S.noads&&(S.stats.inter||0)>=2&&!storeOff();
let fading=false,closedAt=-1e9;
function fadeTo(cb){const f=$('fade');fading=true;f.classList.add('on');setTimeout(()=>{cb();holdGuard();AUDIO.setScene(S.scene);setTimeout(()=>{f.classList.remove('on');fading=false;},120);},210);}
// toque que chega durante a transição de mar ou logo depois de fechar um painel não lança a linha (ENG-5/QA-1/QA-3)
const tapCastOk=()=>!fading&&!interWait&&performance.now()-closedAt>=300;
function addFloat(x,y,text,color,size=16){const f={x:.5,y:.5,text,color,life:.5,size,scr:false};f.x=x;f.y=y;f.life=1;G.floats.push(f);return f;}
function doPrestige(){const g=pearlGain();if(g<1)return;G.mode=null;S.pearls=(S.pearls||0)+g;S.prestiges=(S.prestiges||0)+1;S.coins=0;S.scene=0;S.unlocked=[true,false,false,false];S.up=Object.assign({},UP0);S.piggy=0;S.earned=0;
  genEnts();closePanel();banner('<b>+'+g+' pérola'+(g>1?'s':'')+'!</b>Barco novo. Agora tudo rende +'+Math.round((pm()-1)*100)+'%.',4200);jingle([523,659,784,1047,1319]);G.flash=.4;}
function startDaily(){ensureDaily();if(S.daily.tries>=3)return;G.mode='daily';genEnts(mulberry(seedOf(dkey()+'|'+S.scene)));closePanel();banner('<b>Pesca do Dia</b>Mesmo mar para todos hoje. Toque para pescar!',2600);}

function eY(e){return e.kind==='cut'?e.y+Math.sin(G.t*2+e.ph)*8:e.kind==='fish'&&!e.legend?e.y+Math.sin(G.t*1.7+e.ph)*4:e.y;}
function update(rdt){
  if(!(rdt>0))rdt=0; // G.rt nunca anda para trás (raio negativo no arc com relógio simulado)
  const cast=G.phase==='down'||G.phase==='up';
  G.rt+=rdt;S.stats.sec+=rdt;if(G.punch>0)G.punch=Math.max(0,G.punch-rdt*7);if(G.shake>0)G.shake=shakeOn()?G.shake-rdt:0;if(G.flash>0)G.flash-=rdt;if(G.pop){G.pop.life-=rdt*1.1;if(G.pop.life<=0)G.pop=null;}
  if(G.rev>0)return;
  const r=rate();if(r>0){const gg=r*rdt;S.coins+=gg;S.earned=(S.earned||0)+gg;G.boatAcc+=gg;G.boatTick+=rdt;
    if(G.boatTick>2.2&&G.phase==='idle'){const i=Math.floor(Math.random()*S.up.boat);addFloat(AUXX[i],-30,'+'+fmt(Math.max(1,G.boatAcc)),'#ffe066',14);G.boatAcc=0;G.boatTick=0;}}
  if(G.duel){const d=G.duel;d.t-=rdt;if(d.bad>0)d.bad-=rdt;
    if(d.k==='mash')d.p-=d.decay*rdt;
    else if(d.k==='timing'){d.m+=d.dir*rdt*1.75;if(d.m>1){d.m=1;d.dir=-1;}else if(d.m<0){d.m=0;d.dir=1;}}
    else if(d.k==='stopgo'){d.pt-=rdt;if(d.pt<=0){d.ph=d.ph==='go'?'stop':'go';d.pt=d.ph==='go'?1+Math.random()*.7:.9+Math.random()*.6;if(d.ph==='stop'){snd('miss');G.shake=.15;}}}
    else{if(d.gap>0)d.gap-=rdt;else{d.st-=rdt;if(d.st<=0){duelBad(d,.09);newSide(d);}}}
    d.e.x=G.hx+Math.sin(G.rt*25)*3;d.e.y=G.hy+26+Math.sin(G.rt*31)*2;if(Math.random()<rdt*4)G.shake=.08;
    if(G.duel&&((d.k==='mash'&&d.p<=0)||d.t<=0))duelLose();}
  if(cast&&!G.duel){if(G.stun<=0){if(keys.l)G.hx-=230*rdt;if(keys.r)G.hx+=230*rdt;}G.hx=Math.max(26,Math.min(W-26,G.hx));}
  if(G.tutPause&&Math.abs(G.hx-TIPX)>55){G.tutPause=false;S.tut=true;if(G.upPend)goUp();if(G.tutor)G.tutor.vx=18;addFloat(G.hx,G.hy-26,'ISSO!','#7ef0ff',24);sfx(880,.12,'triangle');save();}
  let dt=rdt;
  if(G.tutPause)dt=0;else if(G.duel)dt=rdt*.15;else if(G.freeze>0){G.freeze-=rdt;dt=0;}else if(G.slow>0){G.slow-=rdt;dt*=.3;}
  G.t+=dt;
  const full=!canBite();
  for(const e of G.ents){
    if(e.dead||(G.duel&&e===G.duel.e))continue;
    if(cast){const dx=e.x-G.hx,dy=e.y-G.hy;
      if(G.boost.ima&&e.kind==='fish'&&!e.legend&&!full&&Math.abs(dy)<90&&Math.abs(dx)<125&&Math.abs(dx)>4){e.x-=(dx>0?1:-1)*70*dt;}
      else if(e.shy){if(!full&&Math.abs(dy)<64&&Math.abs(dx)<78){e.vx=(dx>=0?1:-1)*e.base*1.7;e.scare=.5;}else if(e.scare>0){e.scare-=dt;if(e.scare<=0)e.vx=(e.vx>=0?1:-1)*e.base;}}
      else if(e.kind==='steal'&&!e.fed&&robbable()&&Math.abs(dy)<56&&Math.abs(dx)<140&&Math.abs(dx)>6)e.vx=(dx>0?-1:1)*e.base*1.25;}
    if(e.cool>0)e.cool-=dt;
    e.x+=e.vx*dt;if(e.x<30){e.x=30;e.vx=Math.abs(e.vx);}else if(e.x>W-30){e.x=W-30;e.vx=-Math.abs(e.vx);}
    const tf=e.vx>=0?1:-1;e.face=(e.face==null?tf:e.face)+(tf-(e.face==null?tf:e.face))*Math.min(1,dt*7);
  }
  if(cast&&!G.duel){
    G.castT+=dt;G.comboT+=dt;
    if(G.stun>0)G.stun-=dt;
    else if(G.phase==='down'){
      if(!S.tut&&G.tutor&&!G.tutor.dead){if(G.hy>G.tutor.y+40)S.tut=true;else if(G.hy>=G.tutor.y-120&&Math.abs(G.hx-TIPX)<=55)G.tutPause=true;}
      if(!G.tutPause){
        G.hy+=vDown()*dt;G.time-=dt;G.reached=Math.max(G.reached,G.hy);const mm=Math.floor(G.hy/PPM/50);if(mm>G.mile){G.mile=mm;addFloat(W/2,G.hy+70,(mm*50)+' m!','#bff3ff',20);snd('near');}
        if(!G.recD&&S.best.depth>=20&&G.hy/PPM>S.best.depth+1){G.recD=true;G.pop={text:'RECORDE DE FUNDURA!',life:1.2,col:'#7ef0ff'};snd('shield');buzz(30);}
        if(G.hy>=G.maxPx||G.time<=0)goUp();}
    }else{G.hy-=vUp()*dt;if(G.hy<=0){finish();return;}}
    for(const e of G.ents){
      if(e.dead)continue;const dyA=Math.abs(e.y-G.hy);
      if(e.near===1&&dyA>46){e.near=2;if(G.phase==='down')G.time=Math.min(timeMax(),G.time+.5);addFloat(G.hx,G.hy-22,'POR POUCO!','#7ef0ff',15);snd('near');}
      if(dyA>80)continue;
      const dx=e.x-G.hx,dy=eY(e)-G.hy,d2=dx*dx+dy*dy,r0=e.r*(e.z||1)+9;
      if(e.kind!=='fish'&&!e.near&&!(e.cool>0)&&d2<(r0+15)*(r0+15)&&(e.kind==='cut'||(robbable()&&!e.fed)))e.near=1;
      if(d2>r0*r0)continue;
      if(e.kind==='fish'){
        if(e.legend){startDuel(e);break;}
        if(canBite()){
          const down=G.phase==='down';
          catchFish(e);
          if(down&&G.phase==='up')break; // a subida só coleta a partir do próximo quadro
        }
      }else if(e.kind==='cut'){
        if(e.cool>0)continue;e.near=3;shock(e);if(G.phase==='idle'||G.rev>0)return;
      }else if(e.kind==='steal'&&!e.fed&&robbable()){
        e.fed=true;e.near=3;const lost=G.caught.pop();G.shake=.25;G.combo=0;addFloat(e.x,e.y-12,'Roubou '+lost.def.name+'!','#ff8a80',15);burst(e.x,e.y,8,'#ff8a80',120);snd('steal');buzz(60);S.stats.stolen++;G.hits=(G.hits||0)+1;
      }
    }
  }
  // subida: a câmera mostra mais água acima do anzol (onde estão os peixes a pegar), com transição suave (~0,35 s)
  G.camK+=((G.phase==='up'?1:0)-G.camK)*Math.min(1,rdt*8.5);
  const target=G.phase==='idle'?-SKY:Math.max(-SKY,G.hy-H*(.42+.24*G.camK));
  G.camY+=(target-G.camY)*Math.min(1,rdt*8);
  for(const f of G.floats){f.life-=rdt*.8;f.y-=34*rdt;}
  {const F=G.floats;let j=0;for(let i=0;i<F.length;i++)if(F[i].life>0)F[j++]=F[i];F.length=j;}
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.life-=rdt*p.k;if(p.life<=0){P.splice(i,1);continue;}p.vy+=p.g*rdt;p.x+=p.vx*rdt;p.y+=p.vy*rdt;if(!p.g){p.vx*=.94;p.vy*=.94;}}
  for(let i=CO.length-1;i>=0;i--){const c=CO[i];c.t+=rdt;if(c.t>=c.d){CO.splice(i,1);snd('coin',i);const b=$('coinbtn');b.classList.add('bump');setTimeout(()=>b.classList.remove('bump'),110);}}
  for(let i=FL.length-1;i>=0;i--){const f=FL[i];f.t+=rdt;if(f.t>=f.d){FL.splice(i,1);sfx(640+Math.random()*240,.05,'triangle',.04);burst(BOATX-6,-26,5,'#ffffff',70);}}
}

/* ================= DESENHO: utilidades ================= */
const _sh={};
function hex(c){return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];}
function shade(c,a){const k=c+a;if(_sh[k])return _sh[k];const v=hex(c).map(x=>Math.round(a<0?x*(1+a):x+(255-x)*a));return _sh[k]='rgb('+v.join(',')+')';}
function wmixH(sc,d){const A=hex(sc.water[0]),B=hex(sc.water[1]),k=Math.pow(Math.max(0,Math.min(1,d/170)),.6);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('');}
function mix(a,b,t){const A=hex(a),B=hex(b);t=Math.max(0,Math.min(1,t));return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')';}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function txt(c,s,x,y,size,fill='#fff',stroke='#0b3a4a'){c.font=size+'px '+FONT;c.lineJoin='round';if(stroke){c.lineWidth=Math.max(3,size/4.5);c.strokeStyle=stroke;c.strokeText(s,x,y);}c.fillStyle=fill;c.fillText(s,x,y);}
function star4(c,x,y,r){c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.fill();}
/* Lote 4 (desempenho): gradientes guardados. Um CanvasGradient vale no sistema de coordenadas do momento do fill,
   então o mesmo objeto, criado na origem, desenha igual depois de translate. Alfa animado vai no globalAlpha. */
const GLOWC=new Map();
function glow(c,x,y,r0,r1,col,a){let m=GLOWC.get(col);if(!m)GLOWC.set(col,m=new Map());let n=m.get(r0);if(!n)m.set(r0,n=new Map());let g=n.get(r1);
  if(!g){g=c.createRadialGradient(0,0,r0,0,0,r1);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,255,255,0)');n.set(r1,g);}
  c.save();c.translate(x,y);if(a!==undefined)c.globalAlpha*=a;c.fillStyle=g;c.beginPath();c.arc(0,0,r1,0,7);c.fill();c.restore();}
const q4=v=>Math.round(v*4)/4;// raio animado: passo de 0,25 unidade (≈0,5 px) para o cache não crescer sem limite
const EYEC=new Map();
function eyeGrad(c,r,ic){let m=EYEC.get(ic);if(!m)EYEC.set(ic,m=new Map());let e=m.get(r);if(e)return e;
  const ix=r*.22,iy=r*.05,ir=r*.64;
  const so=c.createRadialGradient(0,0,r*.6,0,0,r*1.5);so.addColorStop(0,'rgba(0,0,0,.28)');so.addColorStop(1,'rgba(0,0,0,0)');
  const sg=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);sg.addColorStop(0,'#ffffff');sg.addColorStop(1,'#c9d8e2');
  const ig=c.createRadialGradient(ix,iy+ir*.35,ir*.1,ix,iy,ir);ig.addColorStop(0,shade(ic,.45));ig.addColorStop(1,ic);
  m.set(r,e={so,sg,ig});return e;}
function eye3d(c,x,y,r,angry,iris){
  const ic=iris||'#2c5470',E=eyeGrad(c,r,ic);
  c.save();c.translate(x,y);
  c.fillStyle=E.so;c.beginPath();c.arc(0,0,r*1.5,0,7);c.fill();
  c.fillStyle=E.sg;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.5)';c.stroke();
  const ix=r*.22,iy=r*.05,ir=r*.64;c.fillStyle=E.ig;c.beginPath();c.arc(ix,iy,ir,0,7);c.fill();
  c.fillStyle='#070d12';c.beginPath();c.arc(ix,iy,ir*.56,0,7);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(ix+ir*.38,iy-ir*.42,ir*.34,0,7);c.fill();c.globalAlpha*=.7;c.beginPath();c.arc(ix-ir*.35,iy+ir*.38,ir*.16,0,7);c.fill();
  c.restore();
  if(angry){c.strokeStyle='#16212b';c.lineWidth=Math.max(1.8,r*.55);c.lineCap='round';c.beginPath();c.moveTo(x-r*1.25,y-r*1.55);c.lineTo(x+r*1.15,y-r*.7);c.stroke();}
}

/* ================= DESENHO: peixes (com volume) ================= */
const hhOf=def=>def.h*(def.feat.includes('flat')?.34:.5);
function fishPath(c,w,hh){c.beginPath();c.moveTo(w*.5,0);c.bezierCurveTo(w*.38,-hh*1.25,-w*.15,-hh*1.2,-w*.42,-hh*.22);c.lineTo(-w*.42,hh*.22);c.bezierCurveTo(-w*.15,hh*1.2,w*.38,hh*1.25,w*.5,0);c.closePath();}
const COLSC=new WeakMap();
function cols(def,gold,sil){let a=COLSC.get(def);if(!a)COLSC.set(def,a=[]);const i=(gold?1:0)+(sil?2:0);return a[i]||(a[i]=cols0(def,gold,sil));}
// Visual V1 (B4): cores dos peixes ~30% mais saturadas (a paleta dos comuns puxava para cinza/bege); a variante esmaecida não.
function vivid(h,k){const v=hex(h),l=(v[0]+v[1]+v[2])/3;return'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(l+(x-l)*k))).toString(16).padStart(2,'0')).join('');}
function cols0(def,gold,sil){if(!sil&&!gold&&!def.dim&&!def.junk&&!def.viv)def=Object.assign({},def,{c1:vivid(def.c1,1.3),c2:vivid(def.c2,1.3),c3:def.c3?vivid(def.c3,1.3):def.c3,viv:true});
  const b=sil?'#a9bcc5':gold?'#ffc93c':def.c1,f=sil?'#93a9b3':gold?'#ff9f1c':def.c2,belly=sil?'#b9cad2':gold?'#fff3b0':(def.c3||shade(def.c1,.55));return{b,f,belly,dark:sil?'#7f96a1':shade(b,-.6)};}
const VOLC=[new Map(),new Map()];
function volume(c,w,hh,sil){
  const M=VOLC[sil?1:0];let m=M.get(w);if(!m)M.set(w,m=new Map());let v=m.get(hh);
  if(!v){const R=Math.max(w*.62,hh*1.5),rg=c.createRadialGradient(w*.12,-hh*.5,1,w*.02,-hh*.1,R);
    rg.addColorStop(0,'rgba(255,255,255,'+(sil?.18:.48)+')');rg.addColorStop(.35,'rgba(255,255,255,.07)');rg.addColorStop(.72,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(0,10,30,'+(sil?.12:.36)+')');
    const ao=c.createLinearGradient(0,0,0,hh);ao.addColorStop(.25,'rgba(0,10,30,0)');ao.addColorStop(1,'rgba(0,10,30,'+(sil?.08:.24)+')');m.set(hh,v={rg,ao});}
  c.fillStyle=v.rg;c.fillRect(-w*1.1,-hh*2.4,w*2.4,hh*4.8);
  c.fillStyle=v.ao;c.fillRect(-w*1.1,0,w*2.4,hh*1.3);
}
function fishBody(c,def,gold,sil){
  const w=def.w,h=def.h,ft=def.feat,hh=hhOf(def),{b,f,belly,dark}=cols(def,gold,sil);
  c.lineJoin='round';c.lineCap='round';
  const fg=c.createLinearGradient(0,-hh*1.8,0,hh*1.4);fg.addColorStop(0,sil?f:shade(f,.3));fg.addColorStop(1,f);const fs=sil?dark:shade(f,-.5);
  c.fillStyle=fg;c.strokeStyle=fs;c.lineWidth=1.5;
  c.beginPath();c.moveTo(-w*.2,-hh*.78);c.quadraticCurveTo(-w*.06,-hh*1.8,w*.12,-hh*1.45);c.quadraticCurveTo(w*.13,-hh,w*.22,-hh*.78);c.closePath();c.fill();c.stroke();
  if(!sil){c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1;for(let i=1;i<4;i++){const bx=-w*.2+i*w*.1;c.beginPath();c.moveTo(bx,-hh*.85);c.lineTo(bx+i*w*.015,-hh*(1.1+.1*i));c.stroke();}}
  c.fillStyle=fg;c.strokeStyle=fs;c.lineWidth=1.5;c.beginPath();c.moveTo(-w*.04,hh*.8);c.quadraticCurveTo(-w*.08,hh*1.45,-w*.22,hh*1.3);c.quadraticCurveTo(-w*.13,hh,-w*.17,hh*.74);c.closePath();c.fill();c.stroke();
  const g=c.createLinearGradient(0,-hh,0,hh);g.addColorStop(0,sil?b:shade(b,-.25));g.addColorStop(.45,b);g.addColorStop(.78,belly);g.addColorStop(1,belly);
  fishPath(c,w,hh);c.fillStyle=g;c.fill();
  c.save();fishPath(c,w,hh);c.clip();
  if(!sil){
    if(ft.includes('stripes')){c.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<4;i++)c.fillRect(-w*.26+i*w*.15,-hh,w*.055,hh*1.35);}
    if(ft.includes('spots')){c.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<9;i++){c.beginPath();c.arc(-w*.32+hash(i+w)*w*.62,-hh*.75+hash(i*3+h)*hh*.9,1.1+hash(i*7)*1.7,0,7);c.fill();}}
    c.lineWidth=.8;for(let row=0,y=-hh;y<hh;y+=4.2,row++)for(let x=-w*.32+(row&1?2.3:0);x<w*.26;x+=4.6){c.strokeStyle='rgba(255,255,255,.17)';c.beginPath();c.arc(x,y,2.6,Math.PI*.55,Math.PI*1.45);c.stroke();c.strokeStyle='rgba(0,0,0,.07)';c.beginPath();c.arc(x+.6,y+.6,2.6,Math.PI*.55,Math.PI*1.45);c.stroke();}
    c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1.1;c.beginPath();c.moveTo(-w*.4,hh*.02);c.quadraticCurveTo(0,-hh*.28,w*.3,-hh*.12);c.stroke();
  }
  volume(c,w,hh,sil);
  if(gold&&!sil){const sg=c.createLinearGradient(-w*.5,-hh,w*.5,hh);[[0,0],[.18,0],[.26,.5],[.34,0],[.6,0],[.68,.38],[.76,0],[1,0]].forEach(s=>sg.addColorStop(s[0],'rgba(255,255,255,'+s[1]+')'));c.fillStyle=sg;c.fillRect(-w,-hh*2,w*2,hh*4);}
  c.save();c.translate(0,2.2);fishPath(c,w,hh);c.strokeStyle='rgba(255,255,255,'+(sil?.25:.55)+')';c.lineWidth=2.4;c.stroke();c.restore();
  c.restore();
  c.save();c.globalAlpha=.8;c.strokeStyle=dark;c.lineWidth=1.6;fishPath(c,w,hh);c.stroke();c.restore();
  if(!sil){c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=1.6;c.beginPath();c.arc(w*.1,0,hh*.62,-1,1);c.stroke();c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1;c.beginPath();c.arc(w*.1+1.4,0,hh*.62,-.9,.9);c.stroke();
    glow(c,w*.16,-hh*.6,0,Math.max(3.5,hh*.38),'rgba(255,255,255,.7)');}
  if(ft.includes('bill')){const bg=c.createLinearGradient(0,-hh*.2,0,hh*.15);bg.addColorStop(0,sil?f:shade(f,.3));bg.addColorStop(1,f);c.fillStyle=bg;c.strokeStyle=dark;c.lineWidth=1.4;c.beginPath();c.moveTo(w*.44,-hh*.14);c.lineTo(w*.98,-1);c.lineTo(w*.46,hh*.1);c.closePath();c.fill();c.stroke();}
  if(ft.includes('horn')){const hg=c.createLinearGradient(0,-hh*.9,0,0);hg.addColorStop(0,'#ffffff');hg.addColorStop(1,sil?b:'#e9dfc4');c.fillStyle=hg;c.strokeStyle=dark;c.lineWidth=1.4;c.beginPath();c.moveTo(w*.44,-hh*.3);c.lineTo(w*1.05,-hh*.9);c.lineTo(w*.48,-hh*.02);c.closePath();c.fill();c.stroke();
    if(!sil){c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1;for(let i=1;i<6;i++){const p=i/6,x=w*(.46+.56*p),y=-hh*(.16+.72*p);c.beginPath();c.moveTo(x-2,y+3);c.lineTo(x+2,y-3);c.stroke();}}}
  if(ft.includes('whiskers')){c.strokeStyle=dark;c.lineWidth=2;c.beginPath();c.moveTo(w*.44,hh*.2);c.quadraticCurveTo(w*.6,hh*.5,w*.52,hh*1.05);c.moveTo(w*.46,hh*.05);c.quadraticCurveTo(w*.7,hh*.1,w*.72,hh*.6);c.stroke();}
  if(ft.includes('lantern')){c.strokeStyle=dark;c.lineWidth=2;c.beginPath();c.moveTo(w*.2,-hh*.9);c.quadraticCurveTo(w*.42,-hh*2,w*.66,-hh*1.1);c.stroke();
    if(!sil){c.fillStyle='#fff';c.beginPath();c.moveTo(w*.3,hh*.3);c.lineTo(w*.33,hh*.55);c.lineTo(w*.37,hh*.28);c.lineTo(w*.4,hh*.5);c.lineTo(w*.44,hh*.2);c.fill();}}
  if(!sil){eye3d(c,w*.28,-hh*.2,Math.max(3.4,Math.min(8,hh*.36)),false,gold?'#b86a00':undefined);c.strokeStyle=dark;c.lineWidth=1.6;c.beginPath();c.moveTo(w*.475,hh*.1);c.quadraticCurveTo(w*.42,hh*.3,w*.35,hh*.2);c.stroke();}
}
function squidBody(c,def,gold,sil){
  const w=def.w,hh=def.h*.5,{b,f,belly,dark}=cols(def,gold,sil);c.lineJoin='round';
  const fg=c.createLinearGradient(w*.28,0,w*.58,0);fg.addColorStop(0,f);fg.addColorStop(1,sil?f:shade(f,.3));
  c.fillStyle=fg;c.strokeStyle=dark;c.lineWidth=1.6;c.beginPath();c.moveTo(w*.28,-hh*.5);c.quadraticCurveTo(w*.5,-hh*1.1,w*.6,-hh*.9);c.quadraticCurveTo(w*.54,0,w*.6,hh*.9);c.quadraticCurveTo(w*.5,hh*1.1,w*.28,hh*.5);c.closePath();c.fill();c.stroke();
  const path=()=>{c.beginPath();c.ellipse(w*.08,0,w*.4,hh*.85,0,0,7);};
  const g=c.createLinearGradient(0,-hh,0,hh);g.addColorStop(0,sil?b:shade(b,-.2));g.addColorStop(.6,b);g.addColorStop(1,belly);path();c.fillStyle=g;c.fill();
  c.save();path();c.clip();
  if(!sil){for(let i=0;i<14;i++){c.fillStyle=i%2?'rgba(0,0,0,.14)':'rgba(255,255,255,.14)';c.beginPath();c.arc(-w*.25+hash(i+3)*w*.62,-hh*.7+hash(i+40)*hh*1.3,1+hash(i+7)*2,0,7);c.fill();}}
  c.translate(w*.08,0);volume(c,w*.8,hh,sil);c.translate(-w*.08,0);
  c.save();c.translate(0,2.2);path();c.strokeStyle='rgba(255,255,255,'+(sil?.25:.5)+')';c.lineWidth=2.4;c.stroke();c.restore();
  c.restore();
  c.save();c.globalAlpha=.8;path();c.strokeStyle=dark;c.lineWidth=1.6;c.stroke();c.restore();
  if(!sil){glow(c,w*.2,-hh*.5,0,Math.max(4,hh*.4),'rgba(255,255,255,.6)');eye3d(c,-w*.12,-hh*.08,Math.max(4,hh*.36),false,'#7a1010');}
}
const SPR={};let RES=3; // RES: resolução dos sprites de peixe (tools/icons.mjs sobe para desenhar nítido em tamanho grande)
function sprite(def,gold,sil){
  const k=def.id+(gold?'g':'')+(sil?'s':'');if(SPR[k])return SPR[k];
  const w=def.w,hh=hhOf(def),x0=-.62*w-6,x1=1.12*w+6,y0=-2.15*hh-8,y1=1.65*hh+8;
  const cvs=document.createElement('canvas');cvs.width=Math.ceil((x1-x0)*RES);cvs.height=Math.ceil((y1-y0)*RES);
  const c=cvs.getContext('2d');c.scale(RES,RES);c.translate(-x0,-y0);
  // Visual V1 (B4): luz de borda. Halo frio vindo de cima atrás do corpo (vermelho nos perigos, como a piranha) e cores
  // um pouco mais vivas. A variante esmaecida (def.dim) não tem halo: sai dessaturada e com um contorno claro. Custo só na criação.
  const sq=def.feat.includes('squid'),body=()=>{c.beginPath();if(sq)c.ellipse(w*.08,0,w*.4,hh*.85,0,0,7);else fishPath(c,w,hh);};
  // (traços largos e translúcidos em vez de shadowBlur/filter: criar o sprite custava 15x mais, ~25 ms cada, sem GPU)
  if(!sil&&!def.dim){const rc=def===PIRANHA?'255,70,70':'215,250,255';c.save();c.translate(0,-1.4);c.lineJoin='round';body();
    c.strokeStyle='rgba('+rc+',.16)';c.lineWidth=9;c.stroke();c.strokeStyle='rgba('+rc+',.28)';c.lineWidth=5.5;c.stroke();c.strokeStyle='rgba('+rc+',.5)';c.lineWidth=3;c.stroke();c.restore();}
  if(sq)squidBody(c,def,gold,sil);else fishBody(c,def,gold,sil);
  if(def.dim){c.strokeStyle='rgba(200,230,245,.4)';c.lineWidth=1.2;body();c.stroke();}
  return SPR[k]={cv:cvs,x0,y0,w:x1-x0,h:y1-y0};
}
// Visual V1 (B4): peixe que não pode ser pego agora sai dessaturado (cópia do def com cores frias e acinzentadas), sem alfa.
// Perigos nunca passam por aqui.
function desat(h){const v=hex(h),l=.3*v[0]+.59*v[1]+.11*v[2],t=[l*.5+22,l*.58+38,l*.66+56];return'#'+v.map((x,i)=>Math.max(0,Math.min(255,Math.round(x+(t[i]-x)*.82))).toString(16).padStart(2,'0')).join('');}
const DIMD=new WeakMap();
function dimDef(d){let x=DIMD.get(d);if(!x){x=Object.assign({},d,{id:d.id+'~d',c1:desat(d.c1),c2:desat(d.c2),c3:d.c3?desat(d.c3):d.c3,dim:true});DIMD.set(d,x);}return x;}
const TAILC=new WeakMap(),FINC=new WeakMap(),JUNKC=new WeakMap(),DARKC=new WeakMap(),SQDC=new WeakMap(),SQLC=new WeakMap();
function defGrad(M,def,gold,sil,mk){let a=M.get(def);if(!a)M.set(def,a=[]);const i=(gold?1:0)+(sil?2:0);return a[i]||(a[i]=mk());}
function drawTail(c,def,gold,sil,wag){
  const w=def.w,hh=hhOf(def),{f,dark}=cols(def,gold,sil);
  c.save();c.translate(-w*.4,0);c.rotate(wag*.28);
  const path=()=>{c.beginPath();c.moveTo(5,0);c.quadraticCurveTo(-w*.1,-hh*.5,-w*.3,-hh*1.1);c.quadraticCurveTo(-w*.18,0,-w*.3,hh*1.1);c.quadraticCurveTo(-w*.1,hh*.5,5,0);c.closePath();};
  const tg=defGrad(TAILC,def,gold,sil,()=>{const g=c.createLinearGradient(5,0,-w*.3,0);g.addColorStop(0,sil?f:shade(f,-.15));g.addColorStop(1,sil?f:shade(f,.35));return g;});
  path();c.fillStyle=tg;c.fill();
  if(!sil){c.save();path();c.clip();c.strokeStyle='rgba(0,0,0,.16)';c.lineWidth=1;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(4,0);c.lineTo(-w*.3,i*hh*.45);c.stroke();}c.restore();}
  path();c.strokeStyle=sil?dark:defGrad(DARKC,def,gold,sil,()=>shade(f,-.5));c.lineWidth=1.5;c.lineJoin='round';c.stroke();
  c.restore();
}
function drawFish(c,def,gold,t,sil){
  if(def.junk)return drawJunk(c,def,t,sil);
  const wag=Math.sin(t*9),sq=def.feat.includes('squid'),w=def.w,hh=hhOf(def),{f,dark}=cols(def,gold,sil);
  if(sq){c.lineCap='round';for(let i=0;i<6;i++){const oy=-hh*.7+i*hh*.28;c.beginPath();c.moveTo(-w*.18,oy*.6);c.bezierCurveTo(-w*.38,oy+wag*4,-w*.5,oy*1.4-wag*4,-w*.72,oy*1.5+Math.sin(t*6+i)*4);
      c.strokeStyle=sil?dark:defGrad(SQDC,def,gold,sil,()=>shade(f,-.35));c.lineWidth=5;c.stroke();c.strokeStyle=sil?f:defGrad(SQLC,def,gold,sil,()=>shade(f,.15));c.lineWidth=2.6;c.stroke();}}
  else drawTail(c,def,gold,sil,wag);
  const s=sprite(def,gold,sil);c.drawImage(s.cv,s.x0,s.y0,s.w,s.h);
  if(!sq){c.save();c.translate(w*.06,hh*.22);c.rotate(.55+wag*.22);c.globalAlpha*=.88;const pg=defGrad(FINC,def,gold,sil,()=>{const g=c.createLinearGradient(-w*.19,0,w*.03,0);g.addColorStop(0,sil?f:shade(f,.35));g.addColorStop(1,f);return g;});c.fillStyle=pg;c.strokeStyle=sil?dark:defGrad(DARKC,def,gold,sil,()=>shade(f,-.5));c.lineWidth=1.4;c.beginPath();c.ellipse(-w*.08,0,w*.11,hh*.2,0,0,7);c.fill();c.stroke();c.restore();}
  if(!sil&&def.feat.includes('lantern')){const lx=w*.66,ly=-hh*1.1,p=.75+Math.sin(t*3)*.25;glow(c,lx,ly,1,q4(16*p+4),'rgba(255,245,150,.9)',p);c.fillStyle='#fffbd0';c.beginPath();c.arc(lx,ly,3.5,0,7);c.fill();}
  if(gold&&!sil){c.fillStyle='#fff';for(let i=0;i<3;i++){const a=t*2.5+i*2.1;star4(c,Math.cos(a)*w*.55,Math.sin(a)*hh*1.3,3+Math.sin(t*6+i)*1.5);}}
}
function drawJunk(c,d,t,sil){
  const id=d.id,ol=sil?'#7f96a1':'#16303c',K=(col)=>sil?'#a9bcc5':col;
  c.save();c.rotate(Math.sin(t*1.3)*.15);c.lineJoin='round';c.lineCap='round';c.lineWidth=2;c.strokeStyle=ol;
  const shine=(x,y,r)=>{if(!sil)glow(c,x,y,0,r,'rgba(255,255,255,.6)');};
  if(id==='chinelo'){const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(0,-6,0,5);g.addColorStop(0,K('#64b5f6'));g.addColorStop(1,K('#1565c0'));return g;});rr(c,-16,-4,32,9,4.5);c.fillStyle=g;c.fill();c.stroke();rr(c,-16,-6,32,4,2);c.fillStyle=K('#bbdefb');c.fill();c.stroke();
    c.strokeStyle=ol;c.lineWidth=4.5;c.beginPath();c.moveTo(-4,-6);c.lineTo(3,-13);c.lineTo(10,-6);c.stroke();c.strokeStyle=K('#ffffff');c.lineWidth=2.5;c.stroke();shine(-8,-1,6);}
  else if(id==='pneu'){c.beginPath();c.arc(0,0,14,0,7);c.arc(0,0,6,0,7,true);const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createRadialGradient(-4,-5,2,0,0,15);g.addColorStop(0,K('#607d8b'));g.addColorStop(1,K('#263238'));return g;});c.fillStyle=g;c.fill('evenodd');c.stroke();c.beginPath();c.arc(0,0,6,0,7);c.stroke();
    c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;for(let i=0;i<12;i++){const a=i/12*6.283;c.beginPath();c.moveTo(Math.cos(a)*10,Math.sin(a)*10);c.lineTo(Math.cos(a)*13.5,Math.sin(a)*13.5);c.stroke();}shine(-6,-8,6);}
  else if(id==='celular'){rr(c,-8,-14,16,28,4);c.fillStyle=K('#263238');c.fill();c.stroke();const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(0,-11,0,10);g.addColorStop(0,K('#4fc3f7'));g.addColorStop(1,K('#283593'));return g;});rr(c,-6,-11,12,20,2);c.fillStyle=g;c.fill();
    if(!sil){glow(c,0,0,2,20,'rgba(79,195,247,1)',.25+Math.sin(t*4)*.15);c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(-6,-11);c.lineTo(2,-11);c.lineTo(-6,0);c.fill();}}
  else if(id==='bota'){const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(-6,-14,10,14);g.addColorStop(0,K('#a1887f'));g.addColorStop(1,K('#5d4037'));return g;});c.beginPath();c.moveTo(-7,-14);c.lineTo(5,-14);c.lineTo(5,3);c.lineTo(13,5);c.quadraticCurveTo(16,12,10,13);c.lineTo(-7,13);c.closePath();c.fillStyle=g;c.fill();c.stroke();
    c.fillStyle=K('#3e2723');c.fillRect(-7,10,19,3);c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.arc(-1,-2,2.5,0,7);c.fill();shine(-3,-9,6);}
  else if(id==='garrafa'){c.save();c.globalAlpha*=.92;const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(0,-6,0,6);g.addColorStop(0,K('#a5d6a7'));g.addColorStop(1,K('#2e7d32'));return g;});rr(c,-15,-6,22,12,5);c.fillStyle=g;c.fill();c.stroke();rr(c,7,-3,8,6,2);c.fill();c.stroke();c.restore();
    rr(c,14,-2.5,4,5,1.5);c.fillStyle=K('#a1887f');c.fill();c.stroke();rr(c,-11,-3,13,6,2);c.fillStyle=K('#fff3c4');c.fill();c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;c.beginPath();c.moveTo(-9,-1);c.lineTo(0,-1);c.moveTo(-9,1);c.lineTo(-2,1);c.stroke();shine(-6,-4,6);}
  else if(id==='patinho'){const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createRadialGradient(-3,-4,1,0,2,14);g.addColorStop(0,K('#fff59d'));g.addColorStop(1,K('#fbc02d'));return g;});c.fillStyle=g;c.beginPath();c.ellipse(-1,5,13,8,0,0,7);c.fill();c.stroke();c.beginPath();c.arc(7,-6,7,0,7);c.fill();c.stroke();
    c.fillStyle=K('#ff7043');c.beginPath();c.moveTo(13,-6);c.lineTo(20,-4);c.lineTo(13,-2);c.closePath();c.fill();c.stroke();if(!sil)eye3d(c,9,-8,2.4);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1.6;c.beginPath();c.arc(-3,5,6,.3,2.4);c.stroke();shine(-5,1,6);}
  else if(id==='lata'){const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(0,-8,0,8);g.addColorStop(0,K('#eceff1'));g.addColorStop(1,K('#90a4ae'));return g;});rr(c,-13,-8,26,16,4);c.fillStyle=g;c.fill();c.stroke();c.fillStyle=K('#e53935');c.fillRect(-12,-3,24,7);
    c.fillStyle=K('#ffffff');c.beginPath();c.ellipse(1,.5,6,2.4,0,0,7);c.moveTo(-4,.5);c.lineTo(-8,-2);c.lineTo(-8,3);c.fill();c.strokeStyle=ol;c.lineWidth=1.5;c.beginPath();c.arc(9,-5,2,0,7);c.stroke();shine(-7,-6,5);}
  else if(id==='bau'){if(!sil)glow(c,0,0,4,26,'rgba(255,214,70,1)',.35+Math.sin(t*4)*.15);const g=defGrad(JUNKC,d,false,sil,()=>{const g=c.createLinearGradient(0,-12,0,12);g.addColorStop(0,K('#b9794f'));g.addColorStop(1,K('#6d4028'));return g;});
    rr(c,-14,-3,28,15,3);c.fillStyle=g;c.fill();c.stroke();c.beginPath();c.moveTo(-14,-3);c.quadraticCurveTo(-14,-14,0,-14);c.quadraticCurveTo(14,-14,14,-3);c.closePath();c.fill();c.stroke();
    c.fillStyle=K('#ffc21f');c.fillRect(-14,-4,28,3.5);c.strokeRect(-14,-4,28,3.5);rr(c,-3,-5,6,8,1.5);c.fill();c.stroke();if(!sil){c.fillStyle='#fff';star4(c,8,-12,3+Math.sin(t*6)*1.2);star4(c,-9,-9,2.2);}shine(-7,-9,5);}
  else{c.fillStyle=K('#f48fb1');c.beginPath();c.ellipse(0,-4,14,6,0,Math.PI,0);c.fill();c.stroke();c.beginPath();c.ellipse(0,5,14,6,0,0,Math.PI);c.fill();c.stroke();
    c.fillStyle=K('#ffffff');for(let i=-3;i<=3;i++){rr(c,i*3.8-1.7,-5,3.4,4.5,1.2);c.fill();c.stroke();rr(c,i*3.8-1.7,1,3.4,4.5,1.2);c.fill();c.stroke();}shine(-6,-7,5);}
  c.restore();
}
const JELLY={jelly:['#ff9fd3','#d13b93','#8f1f63','255,122,192'],jellyice:['#b5f0ff','#3aa8e0','#1f6fa3','143,227,255'],jellydeep:['#e0b8ff','#8a3ffc','#3c0f80','190,120,255']};
for(const k in JELLY){const C=JELLY[k];C[4]='rgba('+C[3]+',.45)';}
const JELLYG={};
function drawJelly(c,t,v){
  const C=JELLY[v]||[];
  glow(c,0,0,4,34,C[4]);
  c.lineCap='round';c.lineWidth=3;
  for(let i=-2;i<=2;i++){c.strokeStyle=i%2?C[0]:C[1];c.beginPath();c.moveTo(i*5.5,3);c.bezierCurveTo(i*5.5+Math.sin(t*4+i)*6,12,i*5.5-Math.sin(t*4+i)*6,20,i*5.5+Math.sin(t*4+i+1)*5,28);c.stroke();}
  const pul=1+Math.sin(t*4)*.06;c.save();c.scale(pul,1/pul);c.globalAlpha*=.94;
  let g=JELLYG[v];if(!g){g=JELLYG[v]=c.createRadialGradient(-5,-12,1,0,-2,20);g.addColorStop(0,'#ffffff');g.addColorStop(.25,C[0]);g.addColorStop(1,C[1]);}c.fillStyle=g;
  c.beginPath();c.moveTo(-17,4);c.bezierCurveTo(-18,-22,18,-22,17,4);for(let i=3;i>=-3;i--)c.quadraticCurveTo(i*5.6+2.8,9,i*5.6,4);c.closePath();c.fill();c.lineWidth=2;c.strokeStyle=C[2];c.stroke();
  c.fillStyle=C[4];c.beginPath();c.ellipse(0,-3,8,4.5,0,0,7);c.fill();
  c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-6,-10,6,3.2,-.5,0,7);c.fill();
  c.restore();eye3d(c,-6,-2,3,true,C[2]);c.save();c.scale(-1,1);eye3d(c,-6,-2,3,true,C[2]);c.restore();
}
const EELP=Array.from({length:10},()=>[0,0]);
function drawEel(c,t){
  const pts=EELP;for(let i=0;i<=9;i++){pts[i][0]=-24+i*5.4;pts[i][1]=Math.sin(t*6+i*.85)*4.5;}
  const path=(oy=0)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]+oy):c.moveTo(p[0],p[1]+oy));};
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#1b3d0f';c.lineWidth=15;path();c.stroke();c.strokeStyle='#7cb342';c.lineWidth=11;path();c.stroke();
  c.strokeStyle='#c5e1a5';c.lineWidth=4;path(-2.5);c.stroke();c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.6;path(-3.5);c.stroke();
  c.strokeStyle='#33691e';c.lineWidth=3;path(3.5);c.stroke();
  eye3d(c,21,pts[8][1]-2,3.2,true,'#9a6a00');
  if(Math.sin(t*14)>-.2){c.strokeStyle='#fff59d';c.lineWidth=2.2;for(let k=0;k<3;k++){const a=t*3+k*2.1,r0=14,r1=25;c.beginPath();c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0*.6);c.lineTo(Math.cos(a+.25)*(r0+5),Math.sin(a+.25)*(r0+5)*.6);c.lineTo(Math.cos(a-.1)*r1,Math.sin(a-.1)*r1*.6);c.stroke();}glow(c,0,0,4,26,'rgba(255,245,150,.25)');}
}
const SHARK=[{top:'#4f6a78',mid:'#7a93a0',bel:'#eef2f4',fin:'#5b7887',ol:'#2c3e48'},{top:'#2b2640',mid:'#4b4468',bel:'#857da8',fin:'#3a3456',ol:'#ff4646'}]; // tubarão escuro (Abismo): contorno no vermelho de perigo (~6:1 contra o fundo; antes ~1,1:1)
function drawShark(c,t,dark){
  const k=SHARK[dark?1:0];
  const wag=Math.sin(t*8);c.lineJoin='round';c.lineWidth=2;c.strokeStyle=k.ol;c.fillStyle=k.fin;
  c.save();c.translate(-20,0);c.rotate(wag*.25);c.beginPath();c.moveTo(4,0);c.lineTo(-16,-15);c.quadraticCurveTo(-10,0,-14,12);c.closePath();c.fill();c.stroke();c.restore();
  c.beginPath();c.moveTo(-8,-9);c.quadraticCurveTo(-4,-26,6,-24);c.quadraticCurveTo(4,-14,10,-9);c.closePath();c.fill();c.stroke();
  let g=k.g;if(!g){g=k.g=c.createLinearGradient(0,-12,0,12);g.addColorStop(0,k.top);g.addColorStop(.48,k.mid);g.addColorStop(.6,k.bel);g.addColorStop(1,k.bel);}
  const body=()=>{c.beginPath();c.moveTo(28,1);c.bezierCurveTo(18,-15,-10,-14,-24,-3);c.lineTo(-24,3);c.bezierCurveTo(-10,13,16,13,28,1);c.closePath();};
  body();c.fillStyle=g;c.fill();c.save();body();c.clip();volume(c,48,11,false);c.restore();body();c.stroke();
  c.fillStyle=k.fin;c.beginPath();c.moveTo(2,6);c.lineTo(-6,17);c.lineTo(8,8);c.closePath();c.fill();c.stroke();
  c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1.3;for(let i=0;i<3;i++){c.beginPath();c.moveTo(6+i*3,-5);c.lineTo(5+i*3,3);c.stroke();}
  c.fillStyle='#fff';c.beginPath();c.moveTo(14,5);c.lineTo(16,9);c.lineTo(18,5);c.lineTo(20,9);c.lineTo(22,4);c.lineTo(24,7);c.lineTo(25,3);c.fill();
  eye3d(c,18,-4,2.9,true,dark?'#ff4081':'#3b2a1a');
}
let SEALG=null;
function drawSeal(c,t){
  const wag=Math.sin(t*7);c.lineJoin='round';c.lineWidth=2;c.strokeStyle='#3c4a55';c.fillStyle='#7d8f9c';
  c.save();c.translate(-20,0);c.rotate(wag*.3);c.beginPath();c.moveTo(4,0);c.lineTo(-14,-9);c.lineTo(-10,0);c.lineTo(-14,9);c.closePath();c.fill();c.stroke();c.restore();
  let g=SEALG;if(!g){g=SEALG=c.createLinearGradient(0,-12,0,12);g.addColorStop(0,'#6a7d8a');g.addColorStop(.55,'#9fb0bb');g.addColorStop(1,'#e2e9ee');}
  c.fillStyle=g;c.beginPath();c.ellipse(-2,0,23,12,0,0,7);c.fill();c.stroke();c.beginPath();c.arc(17,-3,10.5,0,7);c.fill();c.stroke();
  glow(c,-4,-6,0,12,'rgba(255,255,255,.35)');glow(c,14,-8,0,6,'rgba(255,255,255,.45)');
  c.fillStyle='#7d8f9c';c.beginPath();c.ellipse(2,9,8,4,.5,0,7);c.fill();c.stroke();
  c.fillStyle='#22303a';c.beginPath();c.arc(26.5,-2,2.2,0,7);c.fill();
  c.strokeStyle='#fff';c.lineWidth=1;c.beginPath();c.moveTo(24,1);c.lineTo(32,3);c.moveTo(24,2);c.lineTo(31,7);c.stroke();
  eye3d(c,19,-6,2.9,true);
}
const PIRANHA=F('pir','Piranha',0,0,32,24,'#566f7c','#b71c1c','#e8463c');
function drawHazard(c,e,t){
  const sc=SCENES[S.scene];
  if(e.kind==='cut'){if(sc.cut==='eel')drawEel(c,t+e.ph);else drawJelly(c,t+e.ph,sc.cut);}
  else{c.save();if(e.fed)c.globalAlpha=.45;
    if(sc.steal==='piranha'){drawFish(c,PIRANHA,false,t,false);c.fillStyle='#fff';c.beginPath();c.moveTo(7,3);c.lineTo(9,8);c.lineTo(11,3);c.lineTo(13,8);c.lineTo(15,2);c.fill();
      c.strokeStyle='#16212b';c.lineWidth=2;c.beginPath();c.moveTo(3,-10);c.lineTo(13,-6);c.stroke();}
    else if(sc.steal==='seal')drawSeal(c,t);else drawShark(c,t,sc.steal==='shark2');
    c.restore();}
}

/* ================= DESENHO: barcos ================= */
const bob=(x,t)=>Math.sin(t*2+x)*2.5;
/* Lote 4 (desempenho): o barco e os barcos auxiliares ficam desenhados em canvas fora da tela, na resolução da tela,
   como os peixes em sprite(). A chave muda sozinha com o skin, o tier e a vara; o balanço é só translate/rotate.
   Bandeira, luz piscando e brilhos continuam vetoriais (são animados). */
let BRES=0;const BSPR=new Map(),BOATP=new Map();
function offSprite(x0,y0,x1,y1,paint){const R=BRES,cvs=document.createElement('canvas');cvs.width=Math.ceil((x1-x0)*R);cvs.height=Math.ceil((y1-y0)*R);
  const c=cvs.getContext('2d');c.scale(R,R);c.translate(-x0,-y0);c.lineJoin='round';c.lineCap='round';paint(c);return{cv:cvs,x0,y0,w:cvs.width/R,h:cvs.height/R};}
function sprRes(){const r=Math.max(1,DPR*SCALE);if(r!==BRES){BRES=r;BSPR.clear();poses.length=0;}}
function boatPal(sk){let p=BOATP.get(sk);if(!p){const fc=sk.flag||sk.hull;p={ol:shade(sk.hull,-.62),fl:null,fc,fc2:shade(fc,.25)};BOATP.set(sk,p);}return p;}
function boatSprite(sk,tier){sprRes();let a=BSPR.get(sk);if(!a)BSPR.set(sk,a=[]);const i=tier;
  return a[i]||(a[i]=offSprite(-64,-88,70,18,c=>boatFront(c,sk,tier,boatPal(sk).ol)));}
function auxSprite(col){sprRes();let s=BSPR.get(col);if(!s){s=offSprite(-24,-40,26,9,c=>auxBody(c,col));BSPR.set(col,s);}return s;}
// Bento, visto de lado. Coordenadas a partir do banco, com a mão direita na vara.
// Os cinco desenhos só são refeitos quando muda a densidade da tela.
const poses=[];
function anglerPose(t){
  if(G.stun>0)return 4;
  if(G.phase==='up')return 1+(Math.floor(t*7)&1);
  if(G.phase==='idle')return G.rt<G.cheerUntil?3:1;
  return 0;
}
function paintFisher(c,k){
  const cheer=k===3,shock=k===4,ink='#192b38',skin='#ed995e',light='#ffbf7d',sea='#007477';
  const path=(d,f,s=ink,w=1.65)=>{
    const p=new Path2D(d);
    if(f){c.fillStyle=f;c.fill(p);}
    if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p);}
  };
  const oval=(x,y,w,h,f,s=ink,l=1.4)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=f;c.fill();
    if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke();}
  };
  const line=(d,s,w=1.6)=>path(d,null,s,w);
  // Mão de apoio, camisa de linho e colete com bolso.
  path('M3 -20Q10 -21 16 -14L19 -18L23 -14Q19 -4 9 -6Z',skin);
  path('M-13 0Q-12 -23 -5 -24L5 -25Q13 -21 13 0Z','#9f3727');
  path('M-10 0L-10 -19L-6 -23L3 -21L7 0Z','#f86b30');
  path('M-6 0L-7 -18L-4 -21L-2 -19L0 0Z',ink,null);
  path('M3 -12L11 -13L12 -5L4 -4Z','#ffad39');
  line('M5 -10L10 -11','#fff6bf');
  // Cabeça, barba e gorro canelado.
  c.save();c.translate(shock?-4:cheer?-2:k===0?3:0,-32);
  c.rotate(shock?-.32:cheer?-.19:k===0?.15:k===2?.05:0);
  path('M-12 -5Q-14 -18 1 -17Q13 -18 12 -5L13 0Q19 3 12 5L12 9Q8 16 -4 10L-11 5Z',skin);
  path('M0 -8Q11 -12 11 -4L11 1L14 3L3 5Z',light,null);
  path('M-13 -6L-4 -6L-4 0Q-2 6 3 3Q6 1 9 4L13 5Q15 16 5 15Q-6 16 -10 7L-13 6Z',ink);
  path('M-9 7Q-5 11 2 12L-1 13L1 14Q-7 13 -9 7','#405161',null);
  oval(-8,1,3.6,4,skin);line('M-9 1Q-8 -1 -7 1','#a74734',1.2);
  oval(3,2,2.5,1.25,'#db684a',null);
  if(cheer)line('M4 -1Q6 -5 8 -1',ink,2);
  else {if(shock)oval(6,-1,3.6,4.2,'#fff');oval(7,-1,1.55,2.25,ink,null);oval(7.5,-2,.55,.65,'#fff',null);}
  line(shock?'M2 -6Q4 -9 8 -8':k===2?'M3 -6L9 -4':'M3 -5Q6 -7 9 -5',ink,2.3);
  if(shock)oval(8,9,2.7,3,'#ef7961',null);
  else path(cheer?'M2 6Q6 8 12 6Q8 16 2 6':'M4 6Q7 8 11 6Q8 11 4 6','#fffae7',null);
  path('M-13 -9Q-15 -20 -4 -21Q8 -24 11 -10Z',sea);
  line('M-10 -12Q-10 -18 -4 -19M-5 -12Q-5 -17 -2 -19','#39b8aa',1.8);
  path('M-14 -4Q-18 -9 -13 -12Q0 -16 12 -12L14 -7Q3 -10 -14 -4Z','#109b95');
  line('M-13 -10L-4 -12','#7fe1be');
  path('M-2 -13L4 -13L5 -9L-1 -8Z','#ffbd3e',ink,1);
  c.restore();
  const x=k===2?15:21,y=k===2?-10:-16;
  if(cheer||shock){
    path('M-8 -18L-17 -23L-21 -34L-15 -36L-10 -29L-5 -26Z',skin);
    oval(-19,-36,5,5,light);
    line('M-16 -35L-19 -36','#a44825');
    path('M-6 -13Q-14 -14 -18 -24L-10 -30L-4 -23Z','#fff5d9');
  }else{
    path('M-6 -16Q-10 -5 -1 -4L'+x+' '+(y+3)+'L'+x+' '+(y-4)+'L0 -12Z',skin);
    path('M-3 -21Q-13 -22 -13 -10L-10 -6L-1 -8L2 -15Z','#fff6da');
    line('M-12 -10L-2 -13','#92b6b8',3);
    oval(x,y,4.3,4.2,light);
  }
}
function drawFisher(c,t,cast,rodc){
  const k=anglerPose(t),ty=cast?-76:-80;
  const f=poses[k]||(poses[k]=offSprite(-26,-57,28,2,d=>paintFisher(d,k)));
  c.save();c.translate(21,-23);if(!cast)c.scale(1,1+Math.sin(3*t)*.016);
  c.drawImage(f.cv,f.x0,f.y0,f.w,f.h);c.restore();
  c.beginPath();c.moveTo(34,-30);c.quadraticCurveTo(54,-58+(k===0?-6:0),62,ty);
  c.strokeStyle='#172b3b';c.lineWidth=3.4;c.stroke();c.strokeStyle=rodc;c.lineWidth=1.8;c.stroke();
  c.beginPath();c.arc(62,ty,2,0,7);c.fillStyle='#ffdf78';c.fill();
  c.beginPath();c.arc(39,-32,4.2,0,7);c.fillStyle='#2e515d';c.fill();c.strokeStyle='#e2f0e4';c.lineWidth=1.3;c.stroke();
  c.beginPath();c.moveTo(39,-32);c.lineTo(k===2?36:42,k===2?-28:-36);c.strokeStyle='#ffb832';c.lineWidth=2;c.stroke();
}
function drawBoat(c,x,y,t,sk,cast,rodc,tier,reflected=false){
  c.save();c.translate(x,y+bob(x,t));c.rotate(Math.sin(t*1.6+x)*.035);
  const P=boatPal(sk),ol=P.ol;c.lineJoin='round';c.lineCap='round';
  c.strokeStyle='#5d4037';c.lineWidth=3.2;c.beginPath();c.moveTo(-30,-54);c.lineTo(-30,-87);c.stroke();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.beginPath();c.moveTo(-31,-56);c.lineTo(-31,-85);c.stroke();
  if(!P.fl){P.fl=c.createLinearGradient(-30,0,-6,0);P.fl.addColorStop(0,P.fc);P.fl.addColorStop(1,P.fc2);}
  c.fillStyle=P.fl;c.strokeStyle=ol;c.lineWidth=1.5;c.beginPath();c.moveTo(-30,-87);c.quadraticCurveTo(-18,-91+Math.sin(t*5)*2,-6,-82+Math.sin(t*5+1)*2.5);c.lineTo(-30,-74);c.closePath();c.fill();c.stroke();
  if(sk.flag){c.fillStyle='#fff';c.beginPath();c.arc(-21,-81,2.6,0,7);c.fill();}
  if(tier>=1){c.strokeStyle='#546e7a';c.lineWidth=2;c.beginPath();c.moveTo(-8,-57);c.lineTo(-8,-74);c.stroke();c.fillStyle=Math.sin(t*6)>0?'#ff5252':'#8a1c1c';c.beginPath();c.arc(-8,-76,3,0,7);c.fill();if(Math.sin(t*6)>0)glow(c,-8,-76,1,9,'rgba(255,82,82,.6)');}
  const s=boatSprite(sk,tier);if(!reflected)drawFisher(c,t,cast,rodc);c.drawImage(s.cv,s.x0,s.y0,s.w,s.h);
  if(sk.shine){c.fillStyle='#fff';for(let i=0;i<3;i++)star4(c,-40+i*42,-8+Math.sin(t*3+i)*5,3+Math.sin(t*5+i*2)*2);}
  c.restore();
}
function boatFront(c,sk,tier,ol){
  if(tier>=2){c.strokeStyle=ol;c.lineWidth=2.5;const ug=c.createLinearGradient(0,-72,0,-56);ug.addColorStop(0,'#ffffff');ug.addColorStop(1,'#d5e1e8');c.fillStyle=ug;rr(c,-40,-72,24,16,4);c.fill();c.stroke();c.fillStyle='#7fd6ff';rr(c,-36,-68,16,7,2);c.fill();c.fillStyle=sk.hull;rr(c,-43,-78,30,7,3);c.fill();c.stroke();}
  const cg=c.createLinearGradient(-38,0,0,0);cg.addColorStop(0,'#ffffff');cg.addColorStop(1,'#d3dfe6');
  c.lineWidth=2.5;c.strokeStyle=ol;c.fillStyle=cg;rr(c,-38,-50,38,30,6);c.fill();
  c.save();c.clip();c.fillStyle='rgba(20,40,80,.22)';c.fillRect(-12,-52,14,34);c.fillStyle='rgba(255,255,255,.75)';c.fillRect(-38,-50,3.5,30);c.restore();c.stroke(); // V2: luz da esquerda, sombra à direita
  c.fillStyle='rgba(0,0,0,.12)';c.fillRect(-36,-48,34,4);
  const rg=c.createLinearGradient(0,-57,0,-48);rg.addColorStop(0,shade(sk.hull,.2));rg.addColorStop(1,shade(sk.hull,-.15));c.fillStyle=rg;rr(c,-42,-57,46,9,4);c.fill();c.stroke();
  c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.5;c.beginPath();c.moveTo(-38,-55);c.lineTo(0,-55);c.stroke();
  const wg=c.createRadialGradient(-22,-38,1,-19,-35,9);wg.addColorStop(0,'#e1f8ff');wg.addColorStop(1,'#2e8ccc');c.fillStyle=wg;c.beginPath();c.arc(-19,-35,8,0,7);c.fill();c.strokeStyle='#b0bec5';c.lineWidth=3;c.stroke();c.strokeStyle=ol;c.lineWidth=1.2;c.beginPath();c.arc(-19,-35,9.5,0,7);c.stroke();
  c.fillStyle='rgba(255,255,255,.8)';c.beginPath();c.ellipse(-22,-38,2.8,1.6,-.7,0,7);c.fill();
  if(tier>=2)glow(c,-19,-35,2,22,'rgba(255,240,170,.45)');
  const hull=()=>{c.beginPath();c.moveTo(-55,-18);c.lineTo(61,-18);c.quadraticCurveTo(55,8,37,11);c.lineTo(-39,11);c.quadraticCurveTo(-53,6,-55,-18);c.closePath();};
  const hgr=c.createLinearGradient(0,-18,0,12);hgr.addColorStop(0,shade(sk.hull,.12));hgr.addColorStop(.5,sk.hull);hgr.addColorStop(1,shade(sk.hull,-.38));
  hull();c.fillStyle=hgr;c.fill();
  c.save();hull();c.clip();c.strokeStyle='rgba(0,0,0,.15)';c.lineWidth=1.5;c.beginPath();c.moveTo(-51,-7);c.lineTo(57,-7);c.moveTo(-46,2);c.lineTo(50,2);c.stroke();
  c.fillStyle='rgba(0,10,30,.24)';c.fillRect(-60,-18,124,5);c.fillStyle='rgba(0,10,30,.26)';c.fillRect(-60,3,124,10); // V2: sombra do friso e da linha d'água
  const sh=c.createLinearGradient(-55,0,61,0);sh.addColorStop(0,'rgba(0,0,0,.18)');sh.addColorStop(.35,'rgba(255,255,255,.12)');sh.addColorStop(.55,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(0,0,0,.2)');c.fillStyle=sh;c.fillRect(-60,-20,124,34);c.restore();
  hull();c.strokeStyle=ol;c.lineWidth=2.5;c.stroke();
  c.strokeStyle='rgba(255,250,225,.7)';c.lineWidth=1.6;c.beginPath();c.moveTo(-51.5,-15);c.quadraticCurveTo(-49.5,3,-38,7.5);c.stroke(); // V2: luz de borda na proa
  c.strokeStyle=ol;c.lineWidth=2;for(const px of[-22,0]){const pg=c.createRadialGradient(px-1.5,-6.5,.5,px,-5,4.5);pg.addColorStop(0,'#ffffff');pg.addColorStop(1,'#7cc6ee');c.fillStyle=pg;c.beginPath();c.arc(px,-5,4.2,0,7);c.fill();c.stroke();}
  const tg=c.createLinearGradient(0,-23,0,-15);tg.addColorStop(0,shade(sk.trim,.3));tg.addColorStop(1,shade(sk.trim,-.18));c.fillStyle=tg;rr(c,-58,-23,122,8,4);c.fill();c.stroke();
  c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.3;c.beginPath();c.moveTo(-54,-21.5);c.lineTo(60,-21.5);c.stroke();
  if(tier>=1){c.strokeStyle='#e64a19';c.lineWidth=4;c.beginPath();c.arc(32,-4,5,0,7);c.stroke();c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(32,-4,5,0,.7);c.stroke();c.beginPath();c.arc(32,-4,5,3.14,3.84);c.stroke();}
}
function drawAux(c,x,y,t,col){const s=auxSprite(col);c.save();c.translate(x,y+bob(x,t));c.rotate(Math.sin(t*1.7+x)*.05);c.drawImage(s.cv,s.x0,s.y0,s.w,s.h);c.restore();}
function auxBody(c,col){
  c.save();c.scale(.5,.5);c.lineJoin='round';c.lineCap='butt';c.lineWidth=3;
  c.strokeStyle='#5d4037';c.beginPath();c.moveTo(0,-18);c.lineTo(0,-74);c.stroke();
  const sg=c.createLinearGradient(3,0,32,0);sg.addColorStop(0,'#ffffff');sg.addColorStop(1,'#d5e1e8');
  c.strokeStyle=shade(col,-.55);c.fillStyle=sg;c.beginPath();c.moveTo(3,-72);c.quadraticCurveTo(34,-44,30,-24);c.lineTo(3,-24);c.closePath();c.fill();c.stroke();
  const s2=c.createLinearGradient(-24,0,-3,0);s2.addColorStop(0,shade(col,-.2));s2.addColorStop(1,shade(col,.2));c.fillStyle=s2;c.beginPath();c.moveTo(-3,-66);c.lineTo(-24,-24);c.lineTo(-3,-24);c.closePath();c.fill();c.stroke();
  const g=c.createLinearGradient(0,-18,0,10);g.addColorStop(0,shade(col,.15));g.addColorStop(1,shade(col,-.4));c.fillStyle=g;c.beginPath();c.moveTo(-40,-18);c.lineTo(44,-18);c.quadraticCurveTo(38,8,24,10);c.lineTo(-26,10);c.quadraticCurveTo(-38,4,-40,-18);c.closePath();c.fill();c.stroke();
  c.fillStyle='#fff';rr(c,-42,-22,88,7,3);c.fill();c.stroke();
  c.restore();
}

/* ================= DESENHO: cenário ================= */
function cloud(c,x,y,s,col,shd){if(shd){c.fillStyle=shd;c.beginPath();c.arc(x,y+5*s,13*s,0,7);c.arc(x+16*s,y-3*s,18*s,0,7);c.arc(x+36*s,y+5*s,14*s,0,7);c.arc(x+18*s,y+9*s,17*s,0,7);c.fill();}
  c.fillStyle=col;c.beginPath();c.arc(x,y,13*s,0,7);c.arc(x+16*s,y-8*s,18*s,0,7);c.arc(x+36*s,y,14*s,0,7);c.arc(x+18*s,y+4*s,17*s,0,7);c.fill();}
function birds(c,sy,t,col){c.strokeStyle=col;c.lineWidth=2;c.lineCap='round';for(let i=0;i<3;i++){const x=(t*16+i*140)%(W+80)-40,y=sy-168+i*17+Math.sin(t+i)*4,f=Math.sin(t*7+i)*4;c.beginPath();c.moveTo(x-7,y-f);c.quadraticCurveTo(x-3,y-4,x,y);c.quadraticCurveTo(x+3,y-4,x+7,y-f);c.stroke();}}
const SKYG={},HAZEG={},HILLG=[],AURG=[],TREES=[[232,-34,1],[262,-40,1.25],[330,-42,1.1],[300,-38,.85],[14,-40,1]];
function drawSky(c,sy,t){
  const id=SCENES[S.scene].id,top=sy-SKY-80;
  c.save();c.beginPath();c.rect(0,top,W,sy-top+2);c.clip();
  let g=SKYG[id];if(!g){g=SKYG[id]=c.createLinearGradient(0,-SKY,0,0);
  if(id==='rio'){g.addColorStop(0,'#2f9cf0');g.addColorStop(.6,'#95d9ff');g.addColorStop(1,'#ecfbff');}
  else if(id==='mar'){g.addColorStop(0,'#2a2870');g.addColorStop(.42,'#b94c8c');g.addColorStop(.8,'#ff955a');g.addColorStop(1,'#ffdc8f');}
  else if(id==='gelo'){g.addColorStop(0,'#050d26');g.addColorStop(.55,'#123a66');g.addColorStop(1,'#4f9bbd');}
  else{g.addColorStop(0,'#07030f');g.addColorStop(.55,'#1d0f33');g.addColorStop(1,'#43275e');}}
  c.save();c.translate(0,sy);c.fillStyle=g;c.fillRect(0,top-sy,W,sy-top+2);c.restore();
  if(id==='rio'){
    glow(c,62,sy-158,10,90,'rgba(255,246,170,.8)');c.fillStyle='#fff3a0';c.beginPath();c.arc(62,sy-158,21,0,7);c.fill();
    for(let i=0;i<3;i++)cloud(c,(i*150+t*5)%(W+140)-90,sy-175+i*26,.8+i*.15,'rgba(255,255,255,.95)','rgba(170,205,230,.9)');
    birds(c,sy,t,'#35556b');
    c.fillStyle='#b4e3b3';c.beginPath();c.ellipse(250,sy+8,190,70,0,Math.PI,0);c.fill();
    if(!HILLG[0]){const h1=HILLG[0]=c.createLinearGradient(0,-50,0,0);h1.addColorStop(0,'#7fd07f');h1.addColorStop(1,'#4caf50');const h2=HILLG[1]=c.createLinearGradient(0,-44,0,0);h2.addColorStop(0,'#5cb85f');h2.addColorStop(1,'#2e7d32');}
    c.save();c.translate(0,sy);c.fillStyle=HILLG[0];c.beginPath();c.ellipse(40,8,150,50,0,Math.PI,0);c.fill();
    c.fillStyle=HILLG[1];c.beginPath();c.ellipse(310,8,130,44,0,Math.PI,0);c.fill();c.restore();
    for(const T of TREES){const tx=T[0],ty=sy+T[1],s=T[2];c.fillStyle='#6d4c41';c.fillRect(tx-2*s,ty,4*s,18*s);c.fillStyle='#2e7d32';c.beginPath();c.arc(tx,ty-6*s,12*s,0,7);c.fill();c.fillStyle='#4caf50';c.beginPath();c.arc(tx-3*s,ty-9*s,8*s,0,7);c.fill();c.fillStyle='rgba(255,255,255,.25)';c.beginPath();c.arc(tx-5*s,ty-12*s,3.5*s,0,7);c.fill();}
  }else if(id==='mar'){
    glow(c,236,sy-14,20,150,'rgba(255,224,150,.8)');c.fillStyle='#fff0b8';c.beginPath();c.arc(236,sy-14,34,0,7);c.fill();
    for(let i=0;i<3;i++)cloud(c,(i*160+t*4)%(W+140)-90,sy-150+i*30,.75+i*.2,i%2?'rgba(255,196,170,.9)':'rgba(140,90,160,.7)',i%2?'rgba(200,110,130,.7)':'rgba(80,50,110,.6)');
    birds(c,sy,t,'#2a1f4a');
    c.fillStyle='#3a2458';c.beginPath();c.ellipse(322,sy+6,74,26,0,Math.PI,0);c.fill();
    c.strokeStyle='#2a1a42';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(318,sy-18);c.quadraticCurveTo(312,sy-46,324,sy-66);c.stroke();
    c.lineWidth=4;for(let i=0;i<5;i++){const a=-2.6+i*.55+Math.sin(t+i)*.05;c.beginPath();c.moveTo(324,sy-66);c.quadraticCurveTo(324+Math.cos(a)*16,sy-66+Math.sin(a)*16-6,324+Math.cos(a)*28,sy-66+Math.sin(a)*22+4);c.stroke();}
    c.fillStyle='rgba(255,225,160,.35)';for(let i=0;i<6;i++){c.fillRect(200+Math.sin(t*2+i)*8,sy-6+i*1.2,72-i*10,1.2);}
  }else if(id==='gelo'){
    for(let i=0;i<34;i++){c.save();c.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+i*1.7));c.fillStyle='#fff';c.beginPath();c.arc(hash(i)*W,sy-SKY+hash(i+50)*SKY*.75,.8+hash(i+9)*1.2,0,7);c.fill();c.restore();}
    if(!AURG[0]){const ac=['rgba(93,255,176,','rgba(87,200,255,','rgba(179,136,255,'];for(let b=0;b<3;b++){const ag=AURG[b]=c.createLinearGradient(0,-200+b*20,0,-90+b*20);ag.addColorStop(0,ac[b]+'0)');ag.addColorStop(.35,ac[b]+'.5)');ag.addColorStop(1,ac[b]+'0)');}}
    c.save();c.translate(0,sy);
    for(let b=0;b<3;b++){c.fillStyle=AURG[b];
      c.beginPath();c.moveTo(0,-80+b*20);for(let x=0;x<=W;x+=12)c.lineTo(x,-188+b*22+Math.sin(x*.02+t*.5+b*1.7)*16);c.lineTo(W,-80+b*20);c.closePath();c.fill();}
    c.restore();
    glow(c,300,sy-170,8,56,'rgba(255,255,240,.55)');c.fillStyle='#fffde9';c.beginPath();c.arc(300,sy-170,15,0,7);c.fill();c.fillStyle='#16345a';c.beginPath();c.arc(307,sy-174,13,0,7);c.fill();
    const ice=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],sy-p[1]):c.moveTo(p[0],sy-p[1]));c.closePath();c.fill();};
    ice([[196,0],[232,62],[262,40],[292,98],[348,0]],'#dff3fb');ice([[262,40],[292,98],[300,0],[262,0]],'#a9d2e6');ice([[232,62],[262,40],[262,0],[240,0]],'#f6fdff');
    ice([[-6,0],[14,48],[44,22],[66,0]],'#eef9fd');ice([[14,48],[44,22],[40,0],[20,0]],'#bcdfee');
    c.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<22;i++){c.beginPath();c.arc((i*53+t*14+Math.sin(t+i)*10)%W,sy-SKY+((i*37+t*30)%SKY),1.7,0,7);c.fill();}
  }else{
    const lt=(t%7.3)<.16||((t+2.1)%11.7)<.1;
    if(lt){c.fillStyle='rgba(220,200,255,.35)';c.fillRect(0,top,W,sy-top);c.strokeStyle='#f3e9ff';c.lineWidth=2.5;const bx=60+((Math.floor(t/7.3)*137)%240);c.beginPath();c.moveTo(bx,sy-SKY);let yy=sy-SKY,xx=bx;while(yy<sy-50){yy+=18;xx+=(hash(yy+bx)-.5)*30;c.lineTo(xx,yy);}c.stroke();}
    for(let i=0;i<4;i++)cloud(c,(i*120+t*9)%(W+160)-100,sy-172+i*16,1+i*.15,'rgba(48,32,74,.96)','rgba(16,8,30,.95)');
    c.strokeStyle='rgba(200,190,255,.28)';c.lineWidth=1;for(let i=0;i<40;i++){const x=(hash(i)*W+t*60)%W,y=sy-SKY+((hash(i+9)*SKY+t*420)%SKY);c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+12);c.stroke();}
    c.fillStyle='#140b24';c.beginPath();c.moveTo(220,sy);c.lineTo(240,sy-52);c.lineTo(252,sy-30);c.lineTo(268,sy-78);c.lineTo(286,sy-26);c.lineTo(300,sy-46);c.lineTo(340,sy);c.fill();
    c.beginPath();c.moveTo(-5,sy);c.lineTo(10,sy-40);c.lineTo(26,sy-18);c.lineTo(40,sy-34);c.lineTo(62,sy);c.fill();
  }
  // névoa no horizonte: o que está longe perde contraste (perspectiva aérea). 1 gradiente guardado por mar.
  let hz=HAZEG[id];if(!hz){hz=HAZEG[id]=c.createLinearGradient(0,-56,0,0);const hc={rio:'236,251,255',mar:'255,220,160',gelo:'110,170,200',abismo:'90,60,120'}[id];hz.addColorStop(0,'rgba('+hc+',0)');hz.addColorStop(1,'rgba('+hc+',.5)');}
  c.save();c.translate(0,sy);c.fillStyle=hz;c.fillRect(0,-56,W,58);c.restore();
  c.restore();
}
function wallX(wy,side,amp,base){const n=Math.sin(wy*.013+side*40)*.5+Math.sin(wy*.031+2+side*9)*.3+Math.sin(wy*.0071+5)*.2;return(base+amp*n)*Math.max(0,Math.min(1,(wy-30)/120));}
function wallPath(c,side,ys,cam,f,base,amp,off){const e=side?W+2:-2;c.beginPath();c.moveTo(e,ys);for(let y=ys;y<=H+16;y+=14){const wx=wallX(y+cam*f+off,side,amp,base);c.lineTo(side?W-wx:wx,y);}c.lineTo(e,H+16);c.closePath();}
/* ================= DESENHO: flora das paredes (Tribunal 2026-12-23, Lote 2) =================
   Antes: um molde só por mar, a cada 110 u e alternando o lado (k&1): "posicionado por código". Agora cada mar tem o seu
   vocabulário (Rio: alga, junco, fita; Mar: coral-leque, coral ramificado, anêmona, esponja; Gelo: cristais, kelp,
   anêmona-branca; Abismo: vermes-tubo, lírios-do-mar, corais de luz), 2 tons por molde e escala, inclinação, espessura e
   transparência por hash. Os moldes são desenhados uma vez numa folha (atlas) só do mar atual; por quadro é só drawImage com
   transformação (recorte justo de cada célula), em cachos de 2–4 plantas, 70–370 u entre cachos e lado sorteado (às vezes os
   dois, às vezes nenhum). Rodada 2 do revisor cego: toda planta nasce da borda da rocha, para fora/para cima (±14°), nunca solta. Tudo por hash (o mesmo lugar em toda partida) e nada alocado por quadro. Cores mais baixas que as dos
   seres e ~12 plantas por tela: a flora é fundo (e o leve 4x não sente). */
const FCW=86,FCH=108,FX0=-22,FY0=-98,FCELL=220; // célula do atlas em u: base em (0,0), cresce para cima (-y) e para dentro (+x)
// traço com contorno (como os peixes): contorno escuro mais largo e a cor por cima do caminho atual
function st2(c,w,o,col){c.lineWidth=w+2;c.strokeStyle=o;c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke();}
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
// galhos por recursão (só na montagem do atlas): segmentos x0,y0,x1,y1,largura
function ramos(r,S,x,y,a,L,w,d,k,spr){const x1=x+Math.sin(a)*L,y1=y-Math.cos(a)*L;S.push(x,y,x1,y1,w);if(d<=0)return;
  const n=r(k)<.3?3:2;for(let i=0;i<n;i++)ramos(r,S,x1,y1,a+(i-(n-1)/2)*spr*(.7+r(k+i*3+1)*.6)+(r(k+i*5+2)-.5)*.3,L*(.6+r(k+i*7+3)*.3),w*.7,d-1,k*4+i+1,spr);}
// contorno de todos os segmentos e depois a cor (as juntas ficam limpas)
function segs(c,S,o,col,dw){for(let p=0;p<2;p++){c.strokeStyle=p?col:o;for(let i=0;i<S.length;i+=5){c.lineWidth=S[i+4]+(p?0:dw);c.beginPath();c.moveTo(S[i],S[i+1]);c.lineTo(S[i+2],S[i+3]);c.stroke();}}}
// encolhe (em volta da base) o que sairia da célula: galhos por recursão variam muito de tamanho
function fit(c,S,T,dw){let k=1;for(let i=2;i<S.length;i+=5)k=Math.min(k,(FX0+FCW-6)/Math.max(1,S[i]),(-FX0-6)/Math.max(1,-S[i]),(-FY0-6)/Math.max(1,-S[i+1])); // basta a ponta de cada galho
  c.scale(k,k);segs(c,S,T[0],T[1],dw);}
// moldes: f(c, T = [contorno, cor, luz, mais luz, destaque, luz do destaque], r = sorteio do molde)
// alga: fios que saem da parede para fora e sobem (a mesma ideia das algas antigas do Rio, agora com contorno e sorteio)
function fl_alga(c,T,r){for(let i=0,n=3+r(0)*3|0;i<n;i++){const L=40+r(i+1)*50,bx=(r(i+7)-.5)*6;
    c.beginPath();c.moveTo(bx,1);c.quadraticCurveTo(bx+8+r(i+3)*16,-L*.2,bx+10+r(i+5)*16,-L);st2(c,2.6+r(i+9)*1.8,T[0],T[1+(i&1)]);}}
function fl_junco(c,T,r){for(let i=0,n=4+r(0)*4|0;i<n;i++){const a=-.12+r(i+1)*.4,L=34+r(i+9)*44,w=2.4+r(i+17)*2.2,bx=(r(i+25)-.5)*10,ca=a*(.3+r(i+33)*.5),cx=bx+Math.sin(ca)*L*.55,cy=-Math.cos(ca)*L*.55;
    c.beginPath();c.moveTo(bx-w,1);c.quadraticCurveTo(cx-w/2,cy,bx+Math.sin(a)*L,-Math.cos(a)*L);c.quadraticCurveTo(cx+w/2,cy,bx+w,1);c.fillStyle=T[1+(r(i+41)<.5)];c.fill();c.lineWidth=1.1;c.strokeStyle=T[0];c.stroke();}}
function fl_leque(c,T,r){const S=[];ramos(r,S,0,0,.3+r(1)*.3,14+r(2)*5,3,3,5,.65);fit(c,S,T,1.6); // gorgônia: leque de galhos finos
  for(let i=0;i<S.length;i+=5)if(S[i+4]<1.2)dot(c,S[i+2],S[i+3],1.1,T[2]);}
function fl_ramificado(c,T,r){const S=[];ramos(r,S,0,0,.15+r(1)*.3,13+r(3)*6,6,2,10,.95);if(r(4)<.6)ramos(r,S,5,1,.8+r(2)*.3,9+r(5)*5,4.6,1,50,.9);fit(c,S,T,2.4);
    for(let i=0;i<S.length;i+=5)if(S[i+4]<3.3)dot(c,S[i+2],S[i+3],S[i+4]*.55,T[2]);}
// tufo: n hastes curvas saindo de (x,y), em leque de a0 a a0+da; ponta com bolinha (e brilho, se g). O caminho já vem aberto
function tufo(c,T,r,x,y,n,a0,da,L0,Lr,bw,w,rd,col,g){const P=[];for(let i=0;i<n;i++){const q=i/(n-1),a=a0+q*da+(r(i+10)-.5)*.3,L=L0+r(i+30)*Lr,cu=a+(r(i+50)-.5)*1.2,bx=x+(q-.5)*bw,ex=bx+Math.sin(a)*L,ey=y-Math.cos(a)*L*.9;
    c.moveTo(bx,y);c.quadraticCurveTo(bx+Math.sin(cu)*L*.6,y-Math.cos(cu)*L*.6,ex,ey);P.push(ex,ey);}
  st2(c,w,T[0],T[1]);for(let i=0;i<P.length;i+=2){dot(c,P[i],P[i+1],rd,col);if(g)glow(c,P[i],P[i+1],0,g,T[4],.6);}}
function fl_anemona(c,T,r){const h=8+r(1)*8,tx=(r(2)-.3)*4,ty=-h;
    c.beginPath();c.moveTo(-6,1);c.quadraticCurveTo(-5,-h/2,tx-5,ty);c.lineTo(tx+5,ty);c.quadraticCurveTo(5,-h/2,6,1);c.fillStyle=T[4];c.fill();c.lineWidth=1.3;c.strokeStyle=T[0];c.stroke();
    c.beginPath();tufo(c,T,r,tx,ty+1,10+r(3)*6|0,-1.2,2.4,9,7,8,2.6,1.6,T[3]);}
function fl_esponja(c,T,r){const hs=[];for(let i=0,n=2+r(0)*3|0;i<n;i++)hs.push([12+r(i+5)*16,i]);hs.sort((a,b)=>b[0]-a[0]); // vasos: as mais altas atrás
    for(const [h,i] of hs){const bx=-2+i*8+(r(i+1)-.5)*4,w=4+r(i+9)*3,tx=bx+(r(i+13)-.4)*6,ty=-h,f=w*(1.1+r(i+17)*.3);
      c.beginPath();c.moveTo(bx-w,1);c.bezierCurveTo(bx-w*1.7,-h*.35,tx-f*1.2,-h*.7,tx-f,ty);c.lineTo(tx+f,ty);c.bezierCurveTo(tx+f*1.2,-h*.7,bx+w*1.7,-h*.35,bx+w,1);c.fillStyle=T[1];c.fill();c.lineWidth=1.3;c.strokeStyle=T[0];c.stroke();
      c.beginPath();c.ellipse(tx,ty,f,f*.38,0,0,7);c.fillStyle=T[2];c.fill();c.stroke();c.beginPath();c.ellipse(tx,ty+.4,f*.7,f*.22,0,0,7);c.fillStyle=T[0];c.fill();}} // borda clara e boca escura
function fl_cristais(c,T,r){for(let j=0,n=3+r(0)*4|0;j<n;j++){const k=n-1-j,a=-.3+r(k+1)*1.2,L=16+r(k+5)*(k?22:28),w=3.5+r(k+9)*4,bx=r(k+13)*12,ux=Math.sin(a),uy=-Math.cos(a),m=.62+r(k+17)*.15,
      X=(t,s)=>bx+ux*L*t-uy*w*s,Y=(t,s)=>uy*L*t+ux*w*s; // maiores atrás; face clara e face escura
    for(let s=-1;s<2;s+=2){c.beginPath();c.moveTo(X(0,s*.8),Y(0,s*.8));c.lineTo(X(m,s),Y(m,s));c.lineTo(X(1,0),Y(1,0));c.lineTo(X(0,0),Y(0,0));c.fillStyle=T[s<0?2:1];c.fill();c.lineWidth=1.2;c.strokeStyle=T[0];c.stroke();}}}
function fl_kelp(c,T,r,k=1.35){for(let i=0,n=1+r(0)*3|0;i<n;i++){const L=50+r(i+1)*36,a=Math.sin(r(i+3)*.25)*L,b=(r(i+5)*.5-.25)*L*.3,ph=r(i+7)*6,X=(q,s)=>(i-(n-1)/2)*5+a*q+b*q*q+s*k*(1.2+4.6*Math.sin(Math.PI*Math.min(1,q*1.12)))*(1+.25*Math.sin(q*17+ph));
      c.beginPath();for(let k=0;k<33;k++){const q=Math.abs(16-k)/16;c.lineTo(X(q,k<16?-1:1),-L*q);}c.fillStyle=T[1];c.fill();c.lineWidth=1.2;c.strokeStyle=T[0];c.stroke(); // fita ondulada
      c.beginPath();for(let k=1;k<16;k++)c.lineTo(X(k/16,0),-L*k/16);c.lineWidth=.9;c.strokeStyle=T[2];c.stroke();}} // sem a bolinha (vesícula): em tamanho pequeno parecia um olho
function fl_tubos(c,T,r){const hs=[];for(let i=0,n=3+r(0)*4|0;i<n;i++)hs.push([16+r(i+5)*40,i]);hs.sort((a,b)=>b[0]-a[0]);
    for(const [h,i] of hs){const bx=(r(i+1)-.3)*14,w=3.2+r(i+9)*2,a=(r(i+17)-.3)*.35,tx=bx+Math.sin(a)*h,ty=-Math.cos(a)*h;
      c.beginPath();c.moveTo(bx,1);c.quadraticCurveTo(bx+Math.sin(a)*h*.3+(r(i+13)-.5)*6,-h/2,tx,ty);st2(c,w,T[0],T[1]);
      c.save();c.translate(tx,ty-w*1.2);c.rotate(a);c.beginPath();c.ellipse(0,0,w*.95,w*1.7,0,0,7);c.fillStyle=T[4];c.fill();c.lineWidth=1;c.strokeStyle=T[0];c.stroke();c.restore();}}
function fl_lirios(c,T,r){const L=26+r(1)*26,a=.05+r(2)*.35,b=(r(3)-.5)*.6,tx=Math.sin(a)*L+b*8,ty=-L;c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(Math.sin(a)*L*.3+b*10,-L/2,tx,ty);
    tufo(c,T,r,tx,ty,5+r(4)*4|0,-1.4,2.8,9,9,0,1.7,1.4,T[5],6);glow(c,tx,ty,0,11,T[4],.27);}
function fl_luz(c,T,r){c.beginPath();tufo(c,T,r,0,1,3+r(0)*4|0,-.25,1,14,26,8,2.6,2.2,T[5],7.5);}
// por mar: [molde, balanço, inclinação, escala, 2 tons "cor/destaque" (#rgb), brilho que pulsa]
const FLORA={
  rio:{sd:84,m:[[fl_alga,.07,0,1.25,'383 5a4'],[fl_junco,.06,.2,1.05,'483 6a3'],[(c,T,r)=>fl_kelp(c,T,r,.6),.07,.1,1.15,'4a5 7a4']]}, // alga, junco e fita (valisnéria)
  mar:{sd:19,m:[[fl_leque,0,.3,1.15,'859 a53'],[fl_ramificado,0,.3,1,'c75 a68'],[fl_anemona,.05,.3,1,'5a8/366 d74/842'],[fl_esponja,0,.15,1.1,'c94 759']]},
  gelo:{sd:50,m:[[fl_cristais,0,.3,1,'9ce cef'],[fl_kelp,.07,.1,1.05,'785 674'],[fl_anemona,.04,.3,1,'cdd/89a da8/a65']]},
  abismo:{sd:53,m:[[fl_tubos,0,.2,1,'dcc/c32 eee/b38'],[fl_lirios,.05,.25,1.05,'75a/6fe 958/f8e',1],[fl_luz,.04,.3,1,'36a/cf6 948/fb5',1]]},
};
let FLA=null; // atlas do mar atual (um só: trocar de mar solta o anterior)
function floraAtlas(id){sprRes();const R=Math.min(2,BRES)*1.1,A=FLA;if(A&&A.id===id&&A.R===R){const i=A.k,{cw,ch}=A;if(i<A.n){A.k++;
    // recorte justo de uma célula por quadro (o desenho ocupa ~1/3 dela): sem GPU, o custo do quadro é a área composta
    const ox=(i&1)*cw,oy=(i>>1)*ch,D=A.x.getImageData(ox,oy,cw,ch).data;let a=cw,b=ch,e=0,f=0;
    for(let v=0;v<ch;v+=2)for(let u=0;u<cw;u+=2)if(D[(v*cw+u)*4+3]>6){if(b>v)b=v;f=v;if(a>u)a=u;if(e<u)e=u;}
    a=Math.max(0,a-2);b=Math.max(0,b-2);e=Math.min(cw,e+3)-a;f=Math.min(ch,f+3)-b;A.B.splice(i*8,8,ox+a,oy+b,e,f,FX0+a/R,FY0+b/R,e/R,f/R);}
    return A;}
  const M=FLORA[id],n=M.m.length*2,cw=Math.ceil(FCW*R),ch=Math.ceil(FCH*R),cv=mkCv(2*cw,n/2*ch),x=cv.getContext('2d',{willReadFrequently:true}),B=[];x.lineJoin=x.lineCap='round';
  for(let i=0;i<n;i++){const mo=M.m[i>>1],[b,a=b]=mo[4].split(' ')[i&1].split('/').map(h=>'#'+h.replace(/./g,'$&$&')),s=M.sd*31+i*7.7;
    x.save();x.translate((i&1)*cw,(i>>1)*ch);x.beginPath();x.rect(0,0,cw,ch);x.clip();x.scale(cw/FCW,ch/FCH);x.translate(-FX0,-FY0);
    mo[0](x,[shade(b,-.62),b,shade(b,.42),shade(b,.75),a,shade(a,.45)],k=>hash(s+k*1.37));x.restore();B.push((i&1)*cw,(i>>1)*ch,cw,ch,FX0,FY0,FCW,FCH);} // célula inteira até o recorte ficar pronto
  return FLA={id,R,cv,x,B,n,k:0,cw,ch};}
function drawFlora(c,sc,cam,ys,t){if(t<.6)return; // a folha só é montada depois dos primeiros quadros (abertura, atrás da tela JOGAR)
  const M=FLORA[sc.id],A=floraAtlas(sc.id),sd=M.sd,nm=M.m.length;
  for(let k=Math.floor((cam+ys-200)/FCELL);k<=(cam+H+175)/FCELL;k++){const L=hash(k*2.71+sd); // um cacho por faixa de 220 u, deslocado 0–150: 70–370 u entre cachos
    if(L>.08)for(let side=0;side<2;side++){if(L<.86&&(L<.47)===!!side)continue; // só esquerda, só direita, os dois ou (L<.08) nenhum
      const ks=k*2+side+sd*3,n=2+(hash(ks*3.3)*3|0),dm=hash(ks*4.1)*nm|0,dt=hash(ks*5.9)*2|0,hero=hash(ks*6.3)*n|0;
      for(let j=0,wy=k*FCELL+hash(k*1.37+sd)*150+(L>=.86&&side?18+hash(ks*6.7)*70:0);j<n;j++){const hj=ks*11.3+j*2.9;if(j)wy+=8+hash(hj)*28;const y=wy-cam;if(wy<60||y<ys-10||y>H+175)continue;
        let mi=hash(hj+.1)<.55?dm:hash(hj+.2)*nm|0,mo=M.m[mi],ci=mi*2+(hash(hj+.3)<.65?dt:hash(hj+.4)*2|0),hr=j===hero,
          s=Math.min(mo[3]*(hr?1+hash(hj+.5)*.25:.65+hash(hj+.6)*.3),(wy-28)/80),mk=Math.floor((wy+16)/200)*200,hh=-A.B[ci*8+5]; // perto da superfície, menores: nada passa da linha d'água
        if(!side&&mk>=200){if(wy<mk+8+hh*.35)continue;s=Math.min(s,(wy-mk-8)/hh);} // à esquerda, abaixo da marca "10 m" (a cada 200 u): mais baixa, sem cobrir
        c.save();c.globalAlpha=(hr?1:.86+hash(hj+1.1)*.14)*(mo[5]?.78+Math.sin(t*2.2+hj)*.22:1);
        const wx=wallX(wy+side*300,side,11,13)-2;c.translate(side?W-wx:wx,y);if(side)c.scale(-1,1);
        c.rotate(mo[2]+(hash(hj+.8)-.5)*.5+Math.sin(t*1.3+hj)*mo[1]); // enraizada: para fora/para cima, ±14° por planta
        c.scale(s*(.78+hash(hj+.7)*.4),s);
        const B=A.B,o=ci*8;c.drawImage(A.cv,B[o],B[o+1],B[o+2],B[o+3],B[o+4],B[o+5],B[o+6],B[o+7]);c.restore();}}}}
/* ================= DESENHO: profundidade em camadas (Revisão visual, nível A) =================
   Maciços de longe e blocos da frente são caminhos (Path2D) montados uma vez por mar numa faixa de TILE u que se repete
   na vertical; por quadro só há fill de cor sólida, o que custa bem menos que compor imagens desfocadas sem GPU
   (medido: camadas de imagem custavam ~30% do quadro no Chromium sem GPU; Tribunal 2026-12-22).
   longe (parallax .3, cor perto da água, borda de cima iluminada) -> paredes -> peixes -> perto (parallax 1.35, escura,
   só nas faixas de NEARW u das bordas). Só o mar atual fica em cache. */
const TILE=720,NEARW=30,DEPL=new Map(); // NEARW: a camada da frente nunca passa de 30 u (os seres circulam a partir de 30)
const DEPC={rio:{far:'#0b3f3c',near:'#021712',ray:.55},mar:{far:'#0b2456',near:'#0a0622',ray:.5},gelo:{far:'#c4ecfa',near:'#06263d',ray:.3},abismo:{far:'#120a2c',near:'#010008',ray:.1}};
function mkCv(w,h){const k=document.createElement('canvas');k.width=Math.max(1,Math.ceil(w));k.height=Math.max(1,Math.ceil(h));return k;}
function depthLayers(sc){const key=sc.id+(lowfxOn()?'l':'');let L=DEPL.get(key);if(L)return L;
  DEPL.clear(); // só o mar atual fica em cache: trocar de mar solta o anterior (camadas e sprites dessaturados)
  for(const k in SPR)if(k.includes('~d'))delete SPR[k];
  const id=sc.id,C=DEPC[id]||DEPC.rio,far=[],near=[];
  // longe: maciços de rocha/coral/gelo saindo das laterais (até ~38% da largura); rim = só o contorno de cima, mais claro
  // ritmo irregular (Tribunal 2026-12-23): distância e lado por hash, com sequências do mesmo lado e às vezes um par quase na mesma altura
  const sd=id.length*13+id.charCodeAt(0);
  for(let i=0,y0=hash(sd)*50,side=hash(sd+1)<.5?0:1;y0<TILE-30&&i<12;i++){const hs=hash(sd+i*3.7+2);side=hs<.4?side:1-side;
    const hgt=110+hash(i+7)*140,reach=55+hash(i+11)*75,ex=side?W+4:-4,p=new Path2D(),rim=new Path2D();p.moveTo(ex,y0-hgt*.2);
    for(let k=0;k<=8;k++){const q=k/8,jag=(id==='gelo'||id==='abismo'?26:10)*(hash(i*9+k+3)-.5),xx=Math.sin(q*Math.PI)*reach+jag+(id==='gelo'?(k%2)*14:0),x=side?W-xx:xx,y=y0+q*hgt;
      p.lineTo(x,y);if(k<=4){k?rim.lineTo(x,y+1.5):rim.moveTo(x,y+1.5);}}
    p.lineTo(ex,y0+hgt*1.2);p.closePath();far.push({p,rim,y0:y0-hgt*.2-4,y1:y0+hgt*1.2+4});y0+=hs>.86?14+hash(sd+i+5)*20:50+hash(sd+i*2.9+6)*150;}
  // algas (Rio) e ramos de coral (Mar)
  // algas (Rio) e ramos de coral (Mar): lado, curva e galhos por hash
  const alg=new Path2D();if(id==='rio'||id==='mar')for(let i=0;i<8;i++){const side=hash(sd+i*2.9)<.5,x0=side?W-18-hash(i+20)*70:18+hash(i+20)*70,y0=hash(i+30)*(TILE-200)+190,hgt=70+hash(i+40)*110,sw=(hash(sd+i+48)-.5)*30;
    alg.moveTo(x0,y0);if(id==='rio')alg.bezierCurveTo(x0+sw,y0-hgt*.3,x0-sw,y0-hgt*.6,x0+sw/2,y0-hgt);
    else{alg.lineTo(x0,y0-hgt*.5);for(let k=0;k<3;k++){alg.moveTo(x0,y0-hgt*(.3+k*.18));alg.lineTo(x0+(hash(sd+i*3+k)<.5?-1:1)*(14+k*6),y0-hgt*(.55+k*.15));}}}
  // perto: blocos escuros e lâminas nas bordas
  for(let i=0,y0=hash(sd+90)*60,side=hash(sd+89)<.5?1:0;y0<TILE-20&&i<10;i++){const hs=hash(sd+i*4.3+93);side=hs<.4?side:1-side;
    const hgt=160+hash(i+91)*120,reach=(NEARW-12)*(.6+hash(i+92)*.4),ex=side?W+6:-6,p=new Path2D(),st=new Path2D();p.moveTo(ex,y0);
    for(let k=0;k<=6;k++){const q=k/6,x=Math.sin(q*Math.PI)*reach+(hash(i*7+k)-.5)*6;p.lineTo(side?W-x:x,y0+q*hgt);}p.lineTo(ex,y0+hgt);p.closePath();
    if(id!=='gelo')for(let k=0;k<2;k++){const bx=side?W-6-k*7:6+k*7,by=y0+hgt*(.35+k*.3),dx=(side?-1:1)*(NEARW-16);st.moveTo(bx,by);st.quadraticCurveTo(bx+dx,by-40,bx+dx*.55,by-90);}
    near.push({p,st,y0:y0-100,y1:y0+hgt+4});y0+=50+hash(sd+i*3.1+99)*140;}
  // Visual V1 (B2): cardumes de ambiente em 2 planos (longe: silhuetas escuras bem desfocadas; meio: prateados, pouco
  // desfocados). Pequenos sprites pré-desenhados, translúcidos e sem interação: enchem o meio da tela de vida e de profundidade.
  const sch=[[],[]],SC=SCH[id]||SCH.rio,R=lowfxOn()?.5:1;
  for(let pl=0;pl<2;pl++)for(let i=0;i<2;i++){const sd=id.length*7+pl*31+i*13,n=(pl?12:16)+Math.floor(hash(sd)*7),len=pl?13:9,bw=pl?150:170,bh=pl?56:64,res=R*(pl?1.5:1),
      raw=mkCv(bw*res,bh*res),x=raw.getContext('2d');x.scale(res,res);
    for(let k=0;k<n;k++){const u=hash(sd+k*3.1),v=hash(sd+k*5.7),l=len*(.8+hash(sd+k)*.4),fx=8+u*(bw-22),fy=bh/2+(v-.5)*(bh-14)*Math.sin(.4+u*2.4);
      x.save();x.translate(fx,fy);x.rotate((hash(sd+k*2)-.5)*.25);x.fillStyle=pl?SC.mid:SC.far;x.beginPath();x.ellipse(0,0,l*.5,l*.19,0,0,7);x.moveTo(-l*.38,0);x.lineTo(-l*.72,-l*.2);x.lineTo(-l*.72,l*.2);x.closePath();x.fill();
      if(pl){x.fillStyle=SC.belly;x.beginPath();x.ellipse(l*.04,l*.06,l*.38,l*.08,0,0,7);x.fill();}x.restore();}
    // desfoque aplicado uma vez na imagem pronta (filter por traço custava um blur por peixe)
    const cv=mkCv(raw.width,raw.height),cx2=cv.getContext('2d');try{cx2.filter='blur('+((pl?.7:1.5)*res)+'px)';}catch(e){}cx2.drawImage(raw,0,0);
    const fl=mkCv(cv.width,cv.height),fx2=fl.getContext('2d');fx2.translate(cv.width,0);fx2.scale(-1,1);fx2.drawImage(cv,0,0);
    sch[pl].push({cv,fl,w:bw,h:bh,y:TILE*(i+.25+hash(sd+1)*.4)/2,dir:hash(sd+2)<.5?-1:1,spd:(pl?11:6)+hash(sd+3)*6,x0:hash(sd+4)*(W+bw)});}
  DEPL.set(key,L={far,alg,near,sch,ray:null,C,rimC:mix(C.far,'#ffffff',id==='gelo'?.6:.35)});return L;}
const SCH={rio:{far:'#06302b',mid:'#b9e4dc',belly:'#ecfff9'},mar:{far:'#04173a',mid:'#a9cbe8',belly:'#f0f8ff'},gelo:{far:'#08324d',mid:'#d6f1ff',belly:'#ffffff'},abismo:{far:'#07041a',mid:'#6fd8cf',belly:'#c9fff7'}};
// plano do meio (atrás das paredes e dos peixes do jogo): cardumes e bokeh
function drawMid(c,sc,cam,ys,t){const L=depthLayers(sc),al=sc.id==='abismo'?[.45,.7]:[.38,.72];
  c.save();c.beginPath();c.rect(0,ys+20,W,H);c.clip();
  for(let pl=0;pl<2;pl++){const f=pl?.7:.45;c.globalAlpha=al[pl];for(const s of L.sch[pl]){const span=W+s.w*2,x=((s.x0+t*s.spd*s.dir)%span+span)%span-s.w;
    for(let k=Math.floor((cam*f-TILE)/TILE);k<=Math.floor((cam*f+H)/TILE);k++){const y=s.y+k*TILE-cam*f+Math.sin(t*.7+s.x0)*4;if(y>H||y+s.h<ys)continue;
      c.drawImage(s.dir>0?s.cv:s.fl,x,y,s.w,s.h);}}}
  c.globalAlpha=1;for(let i=0;i<5;i++){const x=hash(i+200)*W+Math.sin(t*.4+i)*12,y=((hash(i+210)*1400-cam*.8-t*6)%(H+120)+H+120)%(H+120)-60;if(y<ys+30)continue;
    glow(c,x,y,0,10+(i%3)*5,sc.id==='abismo'?'rgba(120,255,235,.35)':'rgba(220,245,255,.3)',.6);}
  c.restore();}
// raios de sol do modo 2D (o shader tem os seus): feixes desfocados presos à superfície, em meia resolução, criados só se usados
function rayLayer(L){if(L.ray)return L.ray;const R=.5,k=mkCv(W*R,560*R),r=k.getContext('2d');r.scale(R,R);try{r.filter='blur('+(7*R)+'px)';}catch(e){}
  for(let i=0;i<6;i++){const x=20+i*64+hash(i+120)*30,w0=10+hash(i+121)*16,w1=w0*3.2,sk=-70-hash(i+122)*30,g=r.createLinearGradient(0,0,0,540);
    g.addColorStop(0,'rgba(255,255,240,'+(.5+hash(i+123)*.25)+')');g.addColorStop(.55,'rgba(255,255,240,.12)');g.addColorStop(1,'rgba(255,255,240,0)');
    r.fillStyle=g;r.beginPath();r.moveTo(x,0);r.lineTo(x+w0,0);r.lineTo(x+w0+sk+w1,540);r.lineTo(x+sk,540);r.closePath();r.fill();}
  return L.ray=k;}
// repete uma lista de caminhos a cada TILE u com parallax f; fn(item) desenha o item já transladado
function tiles(c,list,cam,f,ys,fn){const off=cam*f;for(let k=Math.floor((off+ys-TILE*1.5)/TILE);k<=Math.floor((off+H)/TILE);k++){const oy=k*TILE-off;let moved=false;
  for(const q of list){if(q.y0+oy>H||q.y1+oy<ys)continue;if(!moved){c.save();c.translate(0,oy);moved=true;}fn(q);}if(moved)c.restore();}}
// camada de fundo + raios (dentro do drawUnder, antes das paredes)
function drawFar(c,sc,cam,ys,d0,t,sy){const L=depthLayers(sc),a=(sc.id==='gelo'?.3:.6)*Math.min(1,.35+d0/25);
  c.save();c.beginPath();c.rect(0,ys,W,H-ys+16);c.clip();
  c.globalAlpha=a;c.fillStyle=L.C.far;c.strokeStyle=L.rimC;c.lineWidth=3;c.lineJoin='round';c.lineCap='round';
  tiles(c,L.far,cam,.3,ys,q=>{c.fill(q.p);c.stroke(q.rim);});
  if(sc.id==='rio'||sc.id==='mar'){c.strokeStyle=L.C.far;c.lineWidth=sc.id==='rio'?4:6;const off=cam*.3;for(let k=Math.floor((off+ys-TILE)/TILE);k<=Math.floor((off+H)/TILE);k++){c.save();c.translate(0,k*TILE-off);c.stroke(L.alg);c.restore();}}
  if(!WATER.ok&&d0<80){const ra=L.C.ray*Math.max(0,1-d0/80);if(ra>.01){c.globalCompositeOperation='lighter';c.globalAlpha=ra*(.75+Math.sin(t*.7)*.25);c.drawImage(rayLayer(L),Math.sin(t*.23)*14,sy+8,W,560);c.globalCompositeOperation='source-over';}}
  c.restore();c.globalAlpha=1;}
// camada da frente (depois dos peixes)
function drawNear(c,sc,cam,ys,t){const L=depthLayers(sc);
  c.save();c.beginPath();c.rect(0,ys+30,NEARW,H);c.rect(W-NEARW,ys+30,NEARW,H);c.clip();c.globalAlpha=.85;c.fillStyle=L.C.near;c.strokeStyle=L.C.near;c.lineWidth=5;c.lineCap='round';
  tiles(c,L.near,cam,1.35,ys+30,q=>{c.fill(q.p);c.stroke(q.st);});c.restore();
}

const WALLG=new Map(),BUBG=[];let SURFG=null;
function drawUnder(c,sc,cam,sy,t){
  const y0=Math.max(sy,0),d0=Math.max(0,cam)/PPM;
  drawFar(c,sc,cam,Math.max(sy+26,-16),d0,t,sy);drawMid(c,sc,cam,Math.max(sy+26,-16),t);
  if(!WATER.ok&&d0<42){const a=1-d0/42;c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(170,235,255,'+(.06*a)+')';c.lineWidth=7;c.lineCap='round';
    for(let i=0;i<7;i++){const by=y0+14+i*26-((cam>0?cam:0)%26);c.beginPath();for(let x=-10;x<=W+10;x+=12){const y=by+Math.sin(x*.05+t*1.3+i*1.7)*6+Math.sin(x*.11-t*.9+i)*3;x<0?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();}c.restore();}
  const ys=Math.max(sy+26,-16);
  c.save();c.globalAlpha=sc.id==='gelo'?.35:.5;c.fillStyle=sceneC(sc).wallMix;wallPath(c,0,ys,cam,.65,32,20,900);c.fill();wallPath(c,1,ys,cam,.65,32,20,1300);c.fill();c.restore();
  c.save();c.globalAlpha=sc.id==='gelo'?.6:.92;
  let WG=WALLG.get(sc.wall);if(!WG){WG=[0,1].map(side=>{const gx=side?c.createLinearGradient(W,0,W-40,0):c.createLinearGradient(0,0,40,0);gx.addColorStop(0,shade(sc.wall,-.45));gx.addColorStop(1,sc.wall);return gx;});WALLG.set(sc.wall,WG);}
  for(let side=0;side<2;side++){c.fillStyle=WG[side];wallPath(c,side,ys,cam,1,13,11,side*300);c.fill();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=2;c.stroke();}
  c.restore();
  drawFlora(c,sc,cam,ys,t);
  c.fillStyle=sc.id==='abismo'?'rgba(120,255,235,.55)':'rgba(255,255,255,.28)';for(let i=0;i<22;i++){const x=(hash(i+70)*W+Math.sin(t*.6+i)*10),y=((hash(i+90)*900-cam*.85)%(H+40)+H+40)%(H+40)-20;if(y>y0+8){c.beginPath();c.arc(x,y,.8+hash(i)*1.4,0,7);c.fill();}}
  for(let i=0;i<12;i++){const x=hash(i+11)*W+Math.sin(t*1.3+i)*6,y=((hash(i+31)*900-cam-t*(22+i*3))%(H+40)+H+40)%(H+40)-20,r=1.8+hash(i+5)*3.4;if(y>y0+10){let bg=BUBG[i];if(!bg){bg=BUBG[i]=c.createRadialGradient(-r*.35,-r*.35,0,0,0,r);bg.addColorStop(0,'rgba(255,255,255,.55)');bg.addColorStop(.6,'rgba(255,255,255,.08)');bg.addColorStop(1,'rgba(255,255,255,.35)');}c.save();c.translate(x,y);c.fillStyle=bg;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.restore();}}
  if(sy>-40){if(!SURFG){SURFG=c.createLinearGradient(0,0,0,80);SURFG.addColorStop(0,'rgba(255,255,255,.3)');SURFG.addColorStop(1,'rgba(255,255,255,0)');}c.save();c.translate(0,sy);c.fillStyle=SURFG;c.fillRect(0,0,W,80);c.restore();}
}
function drawParticles(c,cam){
  for(const p of P){const a=Math.max(0,Math.min(1,p.life*1.4));c.globalAlpha=a;const y=p.y-cam;
    if(p.type==='ring'){c.strokeStyle=p.col;c.lineWidth=3*p.life;c.beginPath();c.arc(p.x,y,p.r+(1-p.life)*34,0,7);c.stroke();}
    else if(p.type==='star'){c.fillStyle=p.col;star4(c,p.x,y,p.r*1.8);}
    else if(p.type==='drop'){c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.ellipse(p.x,y,p.r*.7,p.r*1.2,Math.atan2(p.vy,p.vx)+1.57,0,7);c.fill();}
    else{c.fillStyle=p.col;c.beginPath();c.arc(p.x,y,p.r*(.4+p.life*.6),0,7);c.fill();}}
  c.globalAlpha=1;
}
function drawCoin(c,x,y,r){c.fillStyle='#b86a00';c.beginPath();c.arc(x,y+1.5,r,0,7);c.fill();const g=c.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);g.addColorStop(0,'#fff7c2');g.addColorStop(.6,'#ffc21f');g.addColorStop(1,'#e08a00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle='#b86a00';c.lineWidth=1.3;c.stroke();}
function heart(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y+s*.9);c.bezierCurveTo(x-s*1.5,y-s*.2,x-s*.7,y-s*1.2,x,y-s*.35);c.bezierCurveTo(x+s*.7,y-s*1.2,x+s*1.5,y-s*.2,x,y+s*.9);c.fill();}
function hand(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.3);c.lineJoin='round';c.fillStyle='#fff';c.strokeStyle='#0b3a4a';c.lineWidth=2.5;
  rr(c,-5,-24,10,26,5);c.fill();c.stroke();rr(c,-11,-5,24,22,8);c.fill();c.stroke();c.fillRect(-3.7,-8,7.4,9);c.restore();}
function drawLegendCard(x,f){
  x.setTransform(2,0,0,2,0,0);const g=x.createRadialGradient(160,105,10,160,105,220);g.addColorStop(0,'#1f78b4');g.addColorStop(1,'#04142a');x.fillStyle=g;x.fillRect(0,0,320,220);
  x.save();x.translate(160,105);x.fillStyle='rgba(255,214,70,.1)';for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.beginPath();x.moveTo(0,0);x.lineTo(-26,-260);x.lineTo(26,-260);x.closePath();x.fill();}
  glow(x,0,0,20,130,'rgba(255,214,70,.5)');const k=Math.min(165/f.w,95/f.h);x.translate(f.feat.includes('horn')||f.feat.includes('bill')?-22:0,0);x.scale(k,k);drawFish(x,f,false,.4,false);x.restore();
  x.fillStyle='#fff';for(let i=0;i<14;i++)star4(x,20+hash(i+3)*280,20+hash(i+40)*180,2+hash(i+8)*4);
  x.textAlign='center';txt(x,'DESCE ANZOL',160,26,15,'#fff','#04142a');txt(x,'LENDÁRIO!',160,204,30,'#ffd23f','#04142a');
}
const bestFish=()=>Object.keys(S.album).map(id=>FISH[id]).filter(f=>f&&!f.junk).sort((a,b)=>b.val-a.val)[0]||SCENES[0].fish[0];
/* Lote 8 (pedido do Lote 9): o peixe do cartão é desenhado com o sprite na resolução final (como o tools/icons.mjs faz com
   fishRes), sem ampliar o bitmap de RES=3. O sprite grande é só deste desenho: o do jogo volta para o cache logo depois. */
function hiResFish(c,def,r){const k=def.id,old=SPR[k],r0=RES;RES=Math.min(16,Math.max(r0,Math.ceil(r)));delete SPR[k];
  try{drawFish(c,def,false,.4,false);}finally{RES=r0;if(old)SPR[k]=old;else delete SPR[k];}}
function buildCard(kind){const sc=SCENES[kind==='daily'?dailyScene():S.scene];let def,title,big,bigLabel,text,gold=false;
  if(kind==='legend'&&legCard){def=FISH[legCard.id];title='CHEFÃO CAPTURADO!';big=def.name;bigLabel='+'+fmt(legCard.val)+' moedas de uma vez';gold=true;text='Pesquei o chefão '+def.name+' no Desce Anzol e ganhei '+fmt(legCard.val)+' moedas! Duvido você conseguir.';}
  else if(kind==='daily'){ensureDaily();const d=new Date();def=bestFish();title='PESCA DO DIA '+d.getDate()+'/'+(d.getMonth()+1);big=fmt(S.daily.best);bigLabel='moedas no '+sc.name+' · mesmo mar para todos hoje';text=dailyText();}
  else{def=bestFish();title='MEUS RECORDES';big=fmt(S.best.cast);bigLabel='moedas na melhor pescaria';text=shareText();}
  const cvs=drawCard({title,big,bigLabel,gold,footer:'Consegue me passar?',url:GAME_URL,sky:sc.sky,water:[mix(sc.water[0],'#ffffff',.12),sc.water[1]],
    stats:[[S.best.depth+' m','mais fundo'],['x'+S.best.combo,'maior combo'],[fmt(S.best.fish),'peixes'],[String(S.best.legend),'chefões']],
    hero:c=>{const k=Math.min(500/(def.w*1.5),250/(def.h*1.1));c.translate(def.feat.includes('horn')||def.feat.includes('bill')?-def.w*k*.2:0,0);c.scale(k,k);hiResFish(c,def,k*1.25);}});
  return{cvs,text:text+(GAME_URL?'\n'+GAME_URL:'')};}
function shareCard(kind){const k=buildCard(kind);snd('ui');shareCanvas(k.cvs,k.text,'desce-anzol-'+kind+'.png',GAME_URL).then(r=>{if(r==='cancelled'||r==='failed'){if(r==='failed')banner('<b>Não deu para compartilhar</b>Tente de novo.');return;}
  S.stats.shares++;checkAch();save();if(r==='saved')banner('<b>Imagem salva!</b>O texto foi copiado: cole na conversa ou onde quiser, junto com a imagem.',4200);});}
let LIMG=null,DARKG=null,BOBG=null,DUELG=null;
/* Visual V1: a vinheta saiu do canvas 2D. Com o shader ela é calculada na água (water.ts); no modo leve a base mais
   escura vai no próprio degradê do fundo e as laterais já ficam escuras com paredes e a camada da frente. */
const LINEC=['rgba(255,255,255,.92)','#ffe98a','#8fe9ff'],SCNC=new Map();
function sceneC(sc){let o=SCNC.get(sc);if(!o){o={foam:mix(sc.water[0],'#ffffff',.3),front:mix(sc.water[0],sc.water[1],.06),wallMix:mix(sc.wall,sc.water[1],.45)};SCNC.set(sc,o);}return o;}
/* Lote 8: textos flutuantes não sobem para trás do painel de profundidade (painel até y=118 e rótulos até ~158) */
const FLOAT_TOP=158;
let DEPF='',DEPF_K=0;
function depthFont(){if(DEPF_K!==F12){DEPF_K=F12;DEPF='700 '+fz(11).toFixed(1)+'px Fredoka,system-ui,sans-serif';}return DEPF;}
/* Lote 8 (QA-4): faixa do evento medida (measureText + 20), fonte de pelo menos 12 px; se a linha não couber em 340, quebra em nome e descrição */
let EVS=null,EVS_K='';
function evStrip(c){const E=evt(),wk=weekend(),k=E.id+'|'+wk+'|'+F12+'|'+(document.fonts?document.fonts.status:'');if(k===EVS_K)return EVS;EVS_K=k;EVS=null;
  const L=[];if(E.id)L.push([(E.n+' · '+E.d).toUpperCase(),'#ffd23f']);if(wk)L.push(['FIM DE SEMANA: 2x DOURADOS','#fff']);if(!L.length)return null;
  let z=fz(10.5);c.font=z+'px '+FONT;
  if(E.id&&c.measureText(L[0][0]).width>340)L.splice(0,1,[E.n.toUpperCase(),'#ffd23f'],[E.d.toUpperCase(),'#ffd23f']);
  const mw=()=>Math.max(...L.map(l=>c.measureText(l[0]).width));
  while(z>9&&mw()>340){z-=.5;c.font=z+'px '+FONT;}
  const lh=Math.round(z*1.5);EVS={lines:L,z,lh,w:Math.min(W-8,mw()+20),h:lh*(L.length-1)+z+12};return EVS;}
const boatTier=()=>{const t=Object.values(S.up).reduce((a,b)=>a+b,0);return t>=25?2:t>=10?1:0;};

function draw(){
  const c=ctx;c.setTransform(DPR*SCALE,0,0,DPR*SCALE,0,0);c.globalAlpha=1;
  const sc=SCENES[S.scene],cam=G.camY,t=G.t,cast=G.phase!=='idle';
  const wmix=d=>mix(sc.water[0],sc.water[1],Math.pow(Math.max(0,Math.min(1,d/170)),.6));
  c.save();if(G.shake>0){const am=Math.min(1,G.shake/.25)*10;SHK.x=(Math.random()-.5)*am;SHK.y=(Math.random()-.5)*am;c.translate(SHK.x,SHK.y);}else{SHK.x=0;SHK.y=0;}
  if(G.punch>0){const k=1+G.punch*.022;c.translate(W/2,H*.42);c.scale(k,k);c.translate(-W/2,-H*.42);}
  const sy=-cam,d0=Math.max(0,cam)/PPM,d1=(cam+H)/PPM;
  const R=r3dOn(); // 3D: água, cenário, seres, barco, anzol e linha saem do R3; o 2D fica só com o que vai por cima
  if(R){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.restore();R3.render();}
  else if(WATER.ok){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.restore();WATER.render({cam,H,W,t:G.rt,c0:sc.water[0],c1:sc.water[1],scene:S.scene,hx:G.hx,hy:cast?G.hy-cam:H*.5});}
  else{const g=c.createLinearGradient(0,Math.max(0,sy),0,H);g.addColorStop(0,wmix(d0));g.addColorStop(.6,wmix(d0+(d1-d0)*.6));g.addColorStop(1,mix(wmixH(sc,d1),'#000814',.3));c.fillStyle=g;c.fillRect(-12,Math.max(-12,sy),W+24,H+24);}
  if(!R)drawUnder(c,sc,cam,sy,t);
  c.textAlign='left';c.font=depthFont();
  for(let m=Math.max(10,Math.ceil(d0/10)*10);m<d1;m+=10){const y=m*PPM-cam;c.fillStyle='rgba(255,255,255,.22)';c.fillRect(34,y,18,1.5);c.fillStyle='rgba(255,255,255,.55)';c.fillText(m+' m',36,y-3);}
  {const y=G.maxPx-cam;if(y<H+20){if(!LIMG){LIMG=c.createLinearGradient(0,0,0,60);LIMG.addColorStop(0,'rgba(0,0,0,.15)');LIMG.addColorStop(1,'rgba(0,0,0,.6)');}c.save();c.translate(0,y);c.fillStyle=LIMG;c.fillRect(0,0,W,H);c.restore();c.textAlign='center';txt(c,'LIMITE DA VARA',W/2,y+22,14,'#ffd23f','rgba(0,0,0,.6)');}}
  if(G.phase==='down'&&G.biteY>0&&!G.tutPause&&!G.duel){
    const y=G.biteY-cam;
    if(y>174+TOPU&&y<H-8){
      c.save();c.strokeStyle='#bff3ff';c.lineWidth=2;c.setLineDash([6,5]);c.beginPath();
      c.moveTo(14,y);c.lineTo(W-22,y);c.stroke();c.textAlign='center';
      txt(c,'ELES MORDEM DAQUI ↓',W/2,y-7,15,'#fff','#073a55');c.restore();
    }
  }
  const dim=G.phase==='down'&&!canBite(); // peixes que não podem ser pegos agora passam esmaecidos
  // Lote 4a-1 (Tribunal 2026-12-23): 2 passadas. Peixes, depois a vinheta do fundo, depois os perigos por cima dela,
  // para o perigo nunca sumir no escuro (no Abismo o tubarão escuro ficava ~1,1:1 contra o fundo).
  const dm=(d0+d1)/2,da=Math.min(sc.id==='abismo'?.72:.62,Math.max(0,(dm-(sc.id==='abismo'?20:55))/260));
  if(R)for(const e of G.ents){if(e.dead)continue;const y=eY(e)-cam;if(y<-80||y>H+80||y<sy+24)continue; // por cima do 3D: anel do tutorial e brilhos do dourado
    if(e===G.tutor&&G.tutPause){c.strokeStyle='rgba(255,82,82,'+(.55+Math.sin(G.rt*8)*.4)+')';c.lineWidth=4;c.beginPath();c.arc(e.x,y+4,32+Math.sin(G.rt*8)*4,0,7);c.stroke();}
    if(e.gold&&e.kind==='fish'){const z=e.z||1,w=e.def.w*z,hh=hhOf(e.def)*z,tt=t*(e.scare>0?2.2:1)+e.ph;c.fillStyle='#fff';for(let i=0;i<3;i++){const a=tt*2.5+i*2.1;star4(c,e.x+Math.cos(a)*w*.55,y+Math.sin(a)*hh*1.3,3+Math.sin(tt*6+i)*1.5);}}}
  else for(let ps=0;ps<2;ps++){
  if(ps&&da>0.01){const cx=cast?G.hx:W/2,cy=cast?G.hy-cam:H/2,dg=DARKG||(DARKG=(()=>{const g=c.createRadialGradient(0,0,60,0,0,330);g.addColorStop(0,'rgba(0,4,18,0)');g.addColorStop(1,'rgba(0,4,18,1)');return g;})());c.save();c.translate(cx,cy);c.globalAlpha*=da;c.fillStyle=dg;c.fillRect(-12-cx,-12-cy,W+24,H+24);c.restore();}
  for(const e of G.ents){if(e.dead||(e.kind!=='fish')!==!!ps)continue;const y=eY(e)-cam;if(y<-80||y>H+80||y<sy+24)continue;
    c.save();c.translate(e.x,y);
    if(e.legend)glow(c,0,0,10,q4(72+Math.sin(t*5)*8),'rgba(255,214,70,.55)');else if(e.gold)glow(c,0,0,4,34,'rgba(255,226,110,.5)');
    if(e===G.tutor&&G.tutPause){c.strokeStyle='rgba(255,82,82,'+(.55+Math.sin(G.rt*8)*.4)+')';c.lineWidth=4;c.beginPath();c.arc(0,4,32+Math.sin(G.rt*8)*4,0,7);c.stroke();}
    const fz=e.face==null?(e.vx>=0?1:-1):e.face,fs=Math.abs(fz)<.18?(fz<0?-.18:.18):fz,z=e.z||1;
    c.scale(fs*z,z);
    if(e.kind==='fish'){c.rotate(Math.cos(t*1.7+e.ph)*.07);const dd=dim&&!e.legend;drawFish(c,dd&&!e.def.junk?dimDef(e.def):e.def,e.gold,t*(e.scare>0?2.2:1)+e.ph,dd&&e.def.junk);}
    else{if(e.cool>0)c.globalAlpha=.45;drawHazard(c,e,t);}
    c.restore();}}
  if(!R)drawNear(c,sc,cam,Math.max(sy+26,-16),t);
  if(sy>-110){
    if(!R){drawSky(c,sy,t);
    c.fillStyle=sceneC(sc).foam;c.beginPath();c.moveTo(0,sy+14);for(let x=0;x<=W;x+=10)c.lineTo(x,sy-4+Math.sin(t*1.6+x*.045)*3);c.lineTo(W,sy+14);c.closePath();c.fill();}
    c.fillStyle='rgba(0,20,40,.22)';c.beginPath();c.ellipse(BOATX+4,sy+34,70,10,0,0,7);c.fill();
    const rodc=S.up.rod>=12?'#263238':S.up.rod>=5?'#c62828':'#7a4b2a',tier=boatTier(),sk=SKINS[S.skin]||SKINS[0];
    if(!R){for(let i=0;i<S.up.boat;i++)drawAux(c,AUXX[i],sy-3,t,AUXC[i]);
    drawBoat(c,BOATX,sy,t,sk,cast,rodc,tier);
    c.save();c.beginPath();c.rect(0,sy+3,W,90);c.clip();c.globalAlpha=.2;c.translate(0,sy);c.scale(1,-.55);c.translate(0,-sy);drawBoat(c,BOATX,sy,t,sk,cast,rodc,tier,true);for(let i=0;i<S.up.boat;i++)drawAux(c,AUXX[i],sy-3,t,AUXC[i]);c.restore();}
    if(!R){c.fillStyle=sceneC(sc).front;c.beginPath();c.moveTo(0,sy+26);for(let x=0;x<=W;x+=10)c.lineTo(x,sy+5+Math.sin(t*2.2+x*.06+1)*2.5);c.lineTo(W,sy+26);c.closePath();c.globalAlpha=.8;c.fill();c.globalAlpha=1;
    c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=2;c.beginPath();for(let x=0;x<=W;x+=10){const y=sy+5+Math.sin(t*2.2+x*.06+1)*2.5;x?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
    c.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<8;i++){const x=(i*53+t*12)%W;c.fillRect(x,sy+8+Math.sin(t+i)*1.5,10+hash(i)*14,1.5);}}
  }
  const tipY=sy-(cast?76:80)+bob(BOATX,t),hy=cast?G.hy-cam:sy+34+Math.sin(t*2)*3;
  const lt=S.up.line>=7?2:S.up.line>=3?1:0,ht=S.up.hook>=6?2:S.up.hook>=3?1:0;
  if(!R){c.strokeStyle=G.duel?(Math.sin(G.rt*30)>0?'#ff8a80':'#fff'):LINEC[lt];c.lineWidth=1.6+lt*.5;c.beginPath();c.moveTo(TIPX,tipY);c.quadraticCurveTo((TIPX+G.hx)/2+(cast?(G.hx-TIPX)*.2:0),(tipY+hy)/2+(G.duel?0:10),G.hx,hy-9);c.stroke();
  if(cast)G.caught.forEach((f,i)=>{c.save();c.translate(G.hx+(i%2?6:-6),hy+12+i*5);c.rotate(-Math.PI/2+Math.sin(t*10+i)*.18);const k=Math.min(.8,34/f.def.w);c.scale(k,k);drawFish(c,f.def,f.gold,t,false);c.restore();});
  if(ht===2)glow(c,G.hx,hy,2,22,'rgba(143,243,255,.6)');
  c.save();c.translate(G.hx,hy);{const bn=(1+ht*.15)*(1+(cast?Math.max(0,.2-G.comboT)*2.2:0));c.scale(bn,bn);}c.lineCap='round';
  c.strokeStyle='#263238';c.lineWidth=5.4;c.beginPath();c.moveTo(0,-9);c.lineTo(0,3);c.arc(-5,3,5,0,Math.PI*.95);c.stroke();
  c.strokeStyle=['#eef3f6','#ffd23f','#8ff3ff'][ht];c.lineWidth=2.8;c.beginPath();c.moveTo(0,-9);c.lineTo(0,3);c.arc(-5,3,5,0,Math.PI*.95);c.stroke();
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1;c.beginPath();c.moveTo(-.6,-8);c.lineTo(-.6,2);c.stroke();
  if(!BOBG){BOBG=c.createRadialGradient(-1,-11,.5,0,-10,3.4);BOBG.addColorStop(0,'#ffb3ad');BOBG.addColorStop(1,'#e53935');}c.fillStyle=BOBG;c.beginPath();c.arc(0,-10,3.4,0,7);c.fill();c.restore();}
  if(cast&&G.shields>0){c.strokeStyle='rgba(129,222,255,.85)';c.lineWidth=2.5;c.beginPath();c.arc(G.hx,hy,16+Math.sin(t*6)*1.5,0,7);c.stroke();if(G.shields>1){c.beginPath();c.arc(G.hx,hy,21+Math.sin(t*6)*1.5,0,7);c.stroke();}}
  if(cast&&G.stun>0){c.strokeStyle='#fff176';c.lineWidth=2.5;c.lineJoin='round';for(let k=0;k<5;k++){const a=G.rt*9+k*1.3;c.beginPath();c.moveTo(G.hx+Math.cos(a)*10,hy+Math.sin(a)*10);c.lineTo(G.hx+Math.cos(a+.35)*18,hy+Math.sin(a+.35)*18);c.lineTo(G.hx+Math.cos(a-.1)*27,hy+Math.sin(a-.1)*27);c.stroke();}}
  if(!R)for(const f of FL){if(f.t<0)continue;const p=f.t/f.d,x=f.x0+(BOATX-8-f.x0)*p,y=sy+8-34*p-74*Math.sin(p*Math.PI);c.save();c.translate(x,y);c.rotate(p*7);const k=Math.min(.9,36/f.def.w);c.scale(k,k);drawFish(c,f.def,f.gold,t,false);c.restore();}
  if(G.phase==='up'&&!G.duel&&G.stun<=0){c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2;c.lineCap='round';for(let i=0;i<9;i++){const x=hash(i+3)*W,y=((hash(i+17)*H+G.rt*(520+i*40))%(H+80))-40;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+26+hash(i)*30);c.stroke();}}
  drawParticles(c,cam);
  c.textAlign='center';
  for(const f of G.floats){if(f.scr&&G.duel)continue;c.globalAlpha=Math.max(0,Math.min(1,f.life*1.6));let y=f.scr?f.y+TOPU:f.y-cam;if(cast)y=Math.max(y,FLOAT_TOP+TOPU+f.size);txt(c,f.text,f.x,y,fz(f.size),f.color,'rgba(0,20,35,.75)');}
  c.globalAlpha=1;c.restore();
  if(G.flash>0){c.fillStyle='rgba(255,255,255,'+Math.min(.5,G.flash)+')';c.fillRect(0,0,W,H);}
  for(const k of CO){if(k.t<0)continue;const p=k.t/k.d,e=p*p,x=k.x+(34-k.x)*e+k.ox*Math.sin(p*Math.PI)*.5,y=k.y+(27-k.y)*e-70*Math.sin(p*Math.PI);drawCoin(c,x,y,8);}
  if(G.tutPause){c.fillStyle='rgba(0,12,24,.42)';c.fillRect(0,0,W,H);const hy2=G.hy-cam,p=(G.rt%1.3)/1.3;c.textAlign='center';
    txt(c,'PERIGO À FRENTE!',W/2,H*.2,27,'#ff8a80','#3a0b0b');txt(c,'ARRASTE O DEDO PARA O LADO',W/2,H*.2+30,17,'#fff','#0b3a4a');
    c.strokeStyle='#fff';c.lineWidth=4;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(G.hx+20,hy2+46);c.lineTo(G.hx+104,hy2+46);c.moveTo(G.hx+93,hy2+37);c.lineTo(G.hx+104,hy2+46);c.lineTo(G.hx+93,hy2+55);c.stroke();
    hand(c,G.hx+16+p*88,hy2+84,1.5);}
  if(G.duel){const d=G.duel;c.fillStyle='rgba(0,10,20,.32)';c.fillRect(0,0,W,H);c.textAlign='center';
    const stop=d.k==='stopgo'&&d.ph==='stop',ttl=d.k==='mash'?'CHEFÃO! TOQUE RÁPIDO!':d.k==='timing'?'CHEFÃO! TOQUE NO VERDE!':d.k==='stopgo'?(stop?'ELE PUXOU! NÃO TOQUE!':'AGORA! TOQUE RÁPIDO!'):'TOQUE DO LADO DA SETA!';
    txt(c,ttl,W/2,158+TOPU,d.k==='sides'?22:24,stop?'#ff8a80':'#ffd23f','#3a0b0b');
    const bw=230,bx=W/2-bw/2,by=172+TOPU,pp=Math.max(0,Math.min(1,d.p));c.fillStyle='rgba(0,0,0,.5)';rr(c,bx-3,by-3,bw+6,22,11);c.fill();if(!DUELG){DUELG=c.createLinearGradient(bx,0,bx+bw,0);DUELG.addColorStop(0,'#ff5252');DUELG.addColorStop(.5,'#ffd23f');DUELG.addColorStop(1,'#5ef0a0');}const gr=DUELG;c.fillStyle=d.bad>0?'#ff5252':gr;rr(c,bx,by,Math.max(16,bw*pp),16,8);c.fill();
    c.fillStyle='rgba(255,255,255,.35)';rr(c,bx+3,by+2,Math.max(10,bw*pp-6),5,2.5);c.fill();
    txt(c,Math.max(0,Math.ceil(d.t))+'s',W/2,by+46,19,'#fff','#0b3a4a');
    const hyS=G.hy-cam;
    if(d.k==='timing'){const ty=by+62;c.fillStyle='rgba(0,0,0,.55)';rr(c,bx-3,ty-3,bw+6,30,12);c.fill();c.fillStyle='rgba(255,255,255,.18)';rr(c,bx,ty,bw,24,9);c.fill();
      c.fillStyle='#5ef0a0';rr(c,bx+bw*Math.max(0,d.z-d.hw),ty,bw*d.hw*2,24,7);c.fill();c.fillStyle='rgba(255,255,255,.4)';rr(c,bx+bw*Math.max(0,d.z-d.hw)+2,ty+2,bw*d.hw*2-4,7,3);c.fill();
      const mx=bx+bw*d.m;c.fillStyle='#fff';c.strokeStyle='#0b3a4a';c.lineWidth=2.5;rr(c,mx-4,ty-6,8,36,4);c.fill();c.stroke();}
    else if(d.k==='stopgo'){c.fillStyle=stop?'rgba(255,60,60,'+(.16+Math.sin(G.rt*20)*.06)+')':'rgba(94,240,160,.1)';c.fillRect(0,0,W,H);if(stop){c.strokeStyle='#ff5252';c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(W/2,hyS+118,26,0,7);c.moveTo(W/2-18,hyS+136);c.lineTo(W/2+18,hyS+100);c.stroke();}else hand(c,W/2+70,hyS+120-Math.abs(Math.sin(G.rt*12))*14,1.6);}
    else if(d.k==='sides'){if(d.gap<=0){const sx=d.side<0?W*.22:W*.78,sc2=1+Math.sin(G.rt*14)*.08;c.fillStyle='rgba(255,210,63,.18)';c.fillRect(d.side<0?0:W/2,0,W/2,H);c.save();c.translate(sx,H*.55);c.scale(d.side*sc2,sc2);c.fillStyle='#ffd23f';c.strokeStyle='#3a0b0b';c.lineWidth=5;c.lineJoin='round';c.beginPath();c.moveTo(46,0);c.lineTo(2,-44);c.lineTo(2,-18);c.lineTo(-44,-18);c.lineTo(-44,18);c.lineTo(2,18);c.lineTo(2,44);c.closePath();c.fill();c.stroke();c.restore();
        c.fillStyle='rgba(255,255,255,.25)';rr(c,sx-40,H*.55+58,80,7,3.5);c.fill();c.fillStyle='#fff';rr(c,sx-40,H*.55+58,80*Math.max(0,d.st/1.05),7,3.5);c.fill();}}
    else hand(c,W/2+70,hyS+120-Math.abs(Math.sin(G.rt*12))*14,1.6);}
  c.textAlign='center';
  if(!cast&&SPLASH.style.display!=='none'){/* splash na frente: sem dica do tutorial por trás (Lote 9) */}
  else if(!cast){
    c.globalAlpha=.85+Math.sin(G.rt*4)*.15;txt(c,G.mode==='daily'?'PESCA DO DIA: TOQUE!':'TOQUE PARA PESCAR',W/2,sy+112,26,G.mode==='daily'?'#ffd23f':'#fff','#0b3a4a');c.globalAlpha=1;
    const pr=(G.rt%1.1)/1.1;c.strokeStyle='rgba(255,255,255,'+(1-pr)+')';c.lineWidth=3;c.beginPath();c.arc(W/2,sy+152,8+pr*22,0,7);c.stroke();hand(c,W/2+6,sy+174-Math.abs(Math.sin(G.rt*5.7))*8,1.4);
    {const st=depthMax()>=200?evStrip(c):null;if(st){const y0=64+TOPU;c.fillStyle='rgba(4,26,40,.55)';rr(c,W/2-st.w/2,y0,st.w,st.h,11);c.fill();st.lines.forEach((l,i)=>txt(c,l[0],W/2,y0+15+i*st.lh,st.z,l[1],'#0b3a4a'));}
    const ar=ITEMS.filter(it=>G.arm[it.k]&&S.items[it.k]>0).map(it=>it.n);if(ar.length&&G.mode!=='daily')txt(c,'ATIVO: '+ar.join(' + ').toUpperCase(),W/2,sy+212,fz(12),'#7ef0ff','#0b3a4a');}
  }else{
    c.save();c.translate(0,TOPU);
    c.fillStyle='rgba(4,34,47,.92)';rr(c,W/2-122,54,244,64,6);c.fill();
    c.strokeStyle='#6baaa7';c.lineWidth=1.4;c.stroke();
    c.fillStyle='#ffbb59';for(let i=0;i<=28;i++)c.fillRect(W/2-112+i*8,54,1.6,i%4?3:6);
    c.textAlign='left';txt(c,(G.phase==='down'?'▼ ':'▲ ')+Math.max(0,Math.round(G.hy/PPM))+' m',W/2-110,84,25,'#fff','#06222f');
    const n=cap();for(let i=0;i<n;i++){const x=W/2+110-(n-1-i)*(n>9?10:12.5),on=i<G.caught.length;c.fillStyle=on?'#ffd23f':'rgba(255,255,255,.22)';c.beginPath();c.arc(x,76,n>9?4:5,0,7);c.fill();if(on){c.strokeStyle='#b86a00';c.lineWidth=1.2;c.stroke();}}
    const p=Math.max(0,G.time/timeMax()),bw=158;c.fillStyle='rgba(255,255,255,.2)';rr(c,W/2-110,96,bw,11,2);c.fill();
    if(p>0){const low=G.time<3&&G.phase==='down';c.fillStyle=low?(Math.sin(G.rt*16)>0?'#ff5252':'#ff8a80'):'#5ef0a0';rr(c,W/2-110,96,Math.max(11,bw*p),11,2);c.fill();}
    for(let i=0;i<3;i++)heart(c,W/2+68+i*19,101,6.5,i<G.hearts?'#ff5a6e':'rgba(255,255,255,.22)');
    c.fillStyle='rgba(255,255,255,.2)';rr(c,W-12,140,5,H-290-TOPU,2.5);c.fill();c.fillStyle='#ffd23f';c.beginPath();c.arc(W-9.5,140+(H-290-TOPU)*Math.min(1,G.hy/G.maxPx),6,0,7);c.fill();c.strokeStyle='#0b3a4a';c.lineWidth=2;c.stroke();
    c.textAlign='center';
    if(G.mode==='daily')txt(c,'PESCA DO DIA',W/2,136,14,'#ffd23f','#0b3a4a');
    if(G.phase==='down'&&!G.duel&&!G.tutPause)txt(c,'DESCIDA '+G.caught.length+'/'+downCap(),W/2,G.mode==='daily'?154:136,fz(13),'#bff3ff','#0b3a4a');
    c.restore();
    if(S.casts<4&&!G.tutPause&&!G.duel&&!G.pop&&performance.now()>=bannerTill&&(G.phase==='down'||G.caught.length<cap())){
      const s=G.phase==='down'?'DESVIE NA DESCIDA, PESQUE NO FUNDO!':'AGORA PESQUE NA SUBIDA!';
      let z=16;c.font=z+'px '+FONT;const mw=Math.min(W-20,320);while(z>fz(11)&&c.measureText(s).width>mw){z--;c.font=z+'px '+FONT;}z=Math.max(z,F12);txt(c,s,W/2,H*.8,z,'#fff','#0b3a4a');}
  }
  if(G.pop){const l=G.pop.life;if(G.pop.mx===undefined){let z=62;c.font=z+'px '+FONT;while(z>F12&&c.measureText(G.pop.text).width+z/4.5>W-20){z--;c.font=z+'px '+FONT;}G.pop.mx=z;}const s=Math.min(G.pop.mx,30+Math.max(0,l-.7)*40);c.globalAlpha=Math.min(1,l*2.5);c.textAlign='center';txt(c,G.pop.text,W/2,H*.3-(1-l)*18,s,G.pop.col,'#0b2a3a');c.globalAlpha=1;}
}

/* ================= INTERFACE ================= */
let lastMute=null;
function updateHud(){$('coins').textContent=fmt(S.coins);const r=rate();$('rate').innerHTML=(S.pearls?'⦿ +'+Math.round((pm()-1)*100)+'%<br>':'')+(S.x2?'x2 ':'')+(r?'+'+(r<10?dec(r):fmt(r))+'/s':'');
  ensureMissions();ensureDaily();$('mdot').style.display=S.missions.list.some(m=>!m.done)?'block':'none';$('gdot').style.display=chestReady()||dailyReady()?'block':'none';$('ddot').style.display=S.daily.tries<3?'block':'none';$('cdot').style.display=S.coinDot?'block':'none';nextSea();}
/* Tribunal 2026-12-23 (testador-5): meta à vista no barco parado. Barra "Próximo mar: x / preço" acima da barra de baixo;
   some quando todos os mares estão liberados e durante a pescaria (idleBtns). Só mexe no DOM quando o texto ou a barra mudam. */
let NS_K='';
function nextSea(){const i=S.unlocked.indexOf(false),el=$('nextsea');if(i<0){if(NS_K!=='-'){NS_K='-';el.style.display='none';}return;}
  const c=SCENES[i].cost,p=Math.min(100,Math.floor(S.coins/c*100)),t='Próximo mar: '+fmt(S.coins)+' / '+fmt(c),k=t+'|'+p;if(k===NS_K)return;NS_K=k;
  el.style.display='block';el.classList.toggle('ok',p>=100);$('nstxt').textContent=t;$('nsbar').style.width=p+'%';}
let panel=null,pend=null;
function openPanel(p){panel=p;if(p==='coins'&&S.coinDot){S.coinDot=false;$('cdot').style.display='none';}render();$('modal').classList.add('on');$('mbody').scrollTop=0;snd('ui');}
function closePanel(){if(panel)closedAt=performance.now();panel=null;$('modal').classList.remove('on');}
function hms(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+'h ':'')+String(m).padStart(2,'0')+'m '+String(x).padStart(2,'0')+'s';}
const scBadge=s=>'<div class="ic sc" style="background:linear-gradient('+s.sky+' 0 44%,'+s.water[0]+' 44%,'+s.water[1]+')"></div>';
/* ENG-4: o tique de 1 s não recria o painel (um toque segurado num botão recriado se perdia).
   refresh() monta o painel fora da tela e, se a estrutura for a mesma, só atualiza textos, classes e "disabled"
   dos nós que já existem. Se a estrutura mudou (ex.: o baú ficou pronto), monta de novo. */
let renderTo=null;
const KEYA=['data-act','data-k','data-i','data-id'];
function sameTree(a,b){if(a.nodeType!==b.nodeType)return false;if(a.nodeType!==1)return true;
  if(a.tagName!==b.tagName||a.childNodes.length!==b.childNodes.length)return false;
  for(const k of KEYA)if(a.getAttribute(k)!==b.getAttribute(k))return false;
  for(let i=0;i<a.childNodes.length;i++)if(!sameTree(a.childNodes[i],b.childNodes[i]))return false;return true;}
function patchTree(a,b){if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return;}if(a.nodeType!==1)return;
  for(const k of ['class','style'])if(a.getAttribute(k)!==b.getAttribute(k)){const v=b.getAttribute(k);if(v===null)a.removeAttribute(k);else a.setAttribute(k,v);}
  if(a.tagName==='BUTTON'&&a.disabled!==b.disabled)a.disabled=b.disabled;
  for(let i=0;i<a.childNodes.length;i++)patchTree(a.childNodes[i],b.childNodes[i]);}
function refresh(){if(!panel)return;const box=$('mbody'),tmp=document.createElement('div');renderTo=tmp;try{render();}finally{renderTo=null;}
  if(sameTree(box,tmp)){for(let i=0;i<box.childNodes.length;i++)patchTree(box.childNodes[i],tmp.childNodes[i]);}else render();}
function render(){
  const b=renderTo||$('mbody'),st=b.scrollTop,T=renderTo?{}:$('mtitle');
  if(panel==='rule2'){T.textContent='REGRA NOVA';
    b.innerHTML='<h3>Fisgou dois? A vara já sobe!</h3><div class="note">Os peixes começam a morder depois da linha pontilhada. Desvie dos pequenos para chegar aos mais valiosos no fundo. Se sobrar espaço, pesque também na subida.</div><button class="btn big" data-act="entendi">Entendi</button>';}
  else if(panel==='shop'){T.textContent='Loja';
    b.innerHTML='<h3>Melhorias</h3>'+UPS.map(u=>{const l=S.up[u.k],mx=l>=u.max,c=cost(u),lock=u.k==='motor'&&!S.up.boat;
      return'<div class="row">'+icon(u.ic)+'<div class="inf"><b>'+u.name+'</b><small>Nv '+l+'</small><div class="d">'+u.label+': '+u.val(l)+(mx?'':' → '+u.val(l+1))+'</div></div><button class="btn" data-act="buy" data-k="'+u.k+'" '+(mx||lock||S.coins<c?'disabled':'')+'>'+(mx?'MÁX':lock?'Precisa de barco':fmt(c))+'</button></div>';}).join('')
      +'<h3>Itens para a próxima pescaria</h3>'+ITEMS.map(it=>{const n=S.items[it.k],on=!!G.arm[it.k]&&n>0,c=itemCost(it);return'<div class="row'+(on?' gold':'')+'">'+icon(it.ic)+'<div class="inf"><b>'+it.n+'</b><small>x'+n+'</small><div class="d">'+it.d+'</div></div><div class="two"><button class="btn'+(on?' g':' gray')+'" data-act="arm" data-k="'+it.k+'" '+(n<1?'disabled':'')+'>'+(on?'Ativo ✓':'Usar')+'</button><button class="btn" data-act="buyitem" data-k="'+it.k+'" '+(S.coins<c?'disabled':'')+'>'+fmt(c)+'</button></div></div>';}).join('')
      +(adOk()?'<button class="btn p big" data-act="itemad">'+(S.noads?'Ganhar 1 item grátis':'▶ Vídeo: ganhar 1 item grátis')+' ('+adLeft()+' hoje)</button>':'<button class="btn big" disabled>'+(timeOk()?'Item grátis: volta amanhã':'Item grátis: aguarde o relógio voltar ao normal')+'</button>')
      +'<h3>Visual do barco</h3>'+SKINS.map((s,i)=>'<div class="row"><div class="sw" style="background:linear-gradient('+shade(s.hull,.15)+','+s.hull+' 60%,'+s.trim+' 60%)"></div><div class="inf"><b>'+s.n+'</b><div class="d">'+(S.skins[i]?'Você já tem':s.cost<0?'Prêmio do passe premium':'Só visual, para se exibir')+'</div></div>'+
        (S.skin===i?'<button class="btn g" disabled>Em uso</button>':S.skins[i]?'<button class="btn g" data-act="skin" data-i="'+i+'">Usar</button>':s.cost<0?'<button class="btn" disabled>Passe</button>':'<button class="btn" data-act="skin" data-i="'+i+'" '+(S.coins<s.cost?'disabled':'')+'>'+fmt(s.cost)+'</button>')+'</div>').join('')
      +'<div class="note">Barcos auxiliares pescam sozinhos, até com o jogo fechado (por até 4 h, rendendo 35% do normal). O barco, a vara, a linha e o anzol mudam de aparência conforme evoluem.</div>';}
  else if(panel==='album'){T.textContent='Álbum';
    let tot=0,got=0;const cardOf=(f,leg)=>{const a=S.album[f.id];tot++;if(a)got++;
      return'<div class="card'+(leg?' leg':'')+'"><canvas data-fish="'+f.id+'" width="168" height="112"></canvas>'+(a?f.name+(a.g?' ★':''):'???')+'<small>'+(a?a.n+'×'+(a.g?' · '+a.g+' dourado'+(a.g>1?'s':''):''):f.junk?'achado raro':(leg?'chefão · ':'')+'a partir de '+f.min+' m')+'</small></div>';};
    const h=SCENES.map(s=>'<h3>'+s.name+'</h3><div class="grid">'+s.fish.map(f=>cardOf(f,false)).join('')+cardOf(s.leg,true)+'</div>').join('')+'<h3>Achados do fundo</h3><div class="grid">'+JUNK.map(j=>cardOf(j,false)).join('')+'</div>';
    b.innerHTML='<div class="note">'+got+' de '+tot+' descobertos · ★ = já pescou a versão dourada</div>'+h;
    b.querySelectorAll('canvas[data-fish]').forEach(cn=>{const f=FISH[cn.dataset.fish],a=S.album[f.id],x=cn.getContext('2d');x.setTransform(2,0,0,2,0,0);x.translate(f.junk?42:40,30);const k=Math.min(1,56/f.w,25/f.h);x.scale(k,k);drawFish(x,f,!!(a&&a.g),0,!a);});}
  else if(panel==='missions'){T.textContent='Missões';ensureMissions();ensurePass();const p=S.pass,mo=MESES[new Date().getMonth()];
    b.innerHTML='<h3>Missões de hoje</h3>'+S.missions.list.map(m=>'<div class="row">'+icon(m.done?'check':'target')+'<div class="inf"><b>'+mText(m)+'</b><div class="d">'+m.p+' / '+m.n+' · prêmio '+fmt(m.r)+' moedas</div><div class="bar"><i style="width:'+Math.round(m.p/m.n*100)+'%"></i></div></div></div>').join('')
      +(()=>{ensureWeek();const E=evt(),w=S.week;return'<h3>Esta semana</h3>'+(E.id?'<div class="row gold">'+icon('star')+'<div class="inf"><b>'+E.n+'</b><div class="d">'+E.d+'. Muda toda segunda-feira.</div></div></div>':'')+'<div class="row">'+icon(w.got?'check':'chest')+'<div class="inf"><b>Meta da semana: '+WEEK_GOAL+' missões</b><div class="d">'+Math.min(w.p,WEEK_GOAL)+' / '+WEEK_GOAL+' · prêmio '+fmt(weekAmt())+' moedas e 2 de cada item</div><div class="bar"><i style="width:'+Math.min(100,Math.round(w.p/WEEK_GOAL*100))+'%"></i></div></div></div>';})()
      +'<h3>Passe de pesca · '+mo+'</h3><div class="row'+(p.prem?' gold':'')+'">'+icon('ticket')+'<div class="inf"><b>Nível '+p.got+' de 10</b><div class="d">'+(p.got<10?p.xp+' / '+passNeed(p.got+1)+' pontos para o próximo nível':'Passe completo!')+' · termina em '+passDaysLeft()+' dia'+(passDaysLeft()==1?'':'s')+'</div><div class="bar"><i style="width:'+Math.min(100,Math.round(p.xp/passNeed(Math.min(10,p.got+1))*100))+'%"></i></div></div>'+(p.prem?'':passDaysLeft()<PASS_MIN_DAYS?'<button class="btn p" disabled>Novo passe dia 1º</button>':'<button class="btn p" data-act="pack" data-id="pass">'+price('pass','R$ 12,90')+'</button>')+'</div>'
      +'<div class="tiers">'+[1,2,3,4,5,6,7,8,9,10].map(i=>'<div class="tier'+(i<=p.got?' ok':'')+'"><b>'+i+'</b>'+fmt(passFree(i))+'<div class="pr">'+(i<=p.pgot?'✓ ':'')+passPremTxt(i)+'</div></div>').join('')+'</div>'
      +'<div class="note">Cada missão concluída vale 3 pontos, o bônus diário vale 2 e cada chefão vale 1. A linha roxa é do passe premium'+(iapLive()?'':' (modo teste)')+', que reinicia todo mês.</div>';}
  else if(panel==='scenes'){T.textContent='Mares';const pg=pearlGain();
    b.innerHTML=SCENES.map((s,i)=>{const un=S.unlocked[i],cur=S.scene===i;
      return'<div class="row">'+scBadge(s)+'<div class="inf"><b>'+s.name+'</b><div class="d">Barcos rendem x'+s.mult+' · perigos: '+s.cutName+' e '+s.stealName+'<br>Chefão: '+(S.album[s.leg.id]?s.leg.name:'???')+' (200 m+)</div></div>'+
      (cur?'<button class="btn g" disabled>Aqui</button>':un?'<button class="btn g" data-act="go" data-i="'+i+'">Ir</button>':'<button class="btn" data-act="unlock" data-i="'+i+'" '+(S.coins<s.cost||!S.unlocked[i-1]?'disabled':'')+'>'+fmt(s.cost)+'</button>')+'</div>';}).join('')
      +'<h3>Aposentar o barco</h3><div class="row gold">'+icon('pearl')+'<div class="inf"><b>Pérolas: '+(S.pearls||0)+'</b><div class="d">Cada pérola dá +10% em tudo, para sempre. Você recomeça do Rio, mas mantém álbum, visuais, recordes e pérolas.<br>Agora: <b>+'+pg+' pérola'+(pg==1?'':'s')+'</b></div></div><button class="btn p" data-act="prest" '+(pg<1||!S.unlocked[2]?'disabled':'')+'>Aposentar</button></div>'
      +'<div class="note">'+(S.unlocked[2]?'Quanto mais moedas você junta antes de aposentar, mais pérolas ganha.':'Libere o Gelo para poder aposentar o barco.')+'</div>';}
  else if(panel==='prest'){T.textContent='Aposentar o barco';const pg=pearlGain();
    b.innerHTML='<div class="row gold">'+icon('pearl')+'<div class="inf"><b>+'+pg+' pérola'+(pg==1?'':'s')+'</b><div class="d">Total depois: '+((S.pearls||0)+pg)+' pérolas = +'+(((S.pearls||0)+pg)*10)+'% em tudo</div></div></div>'
      +(pg<5?'<div class="warn"><b>Ainda é cedo.</b> Com menos de 5 pérolas a nova volta demora quase o mesmo que a primeira. Junte mais moedas (o Abismo ajuda muito) antes de aposentar.</div>':'')
      +'<div class="warn">Você volta para o Rio com 0 moedas e sem melhorias. Mantém: álbum, visuais de barco, recordes, títulos, passe e pérolas. O cofrinho será esvaziado.</div>'
      +'<button class="btn p big" data-act="prestok">Aposentar e ganhar pérolas</button><button class="btn gray big" data-act="scenes">Voltar</button>';}
  else if(panel==='coins'){T.textContent='Loja de moedas';const pg=S.piggy||0;
    b.innerHTML=(iapLive()?'':storeOff()?'<div class="warn"><b>Loja indisponível no momento.</b> Tente de novo mais tarde.</div>':'<div class="warn"><b>Modo teste:</b> as compras ainda não cobram dinheiro de verdade. O pagamento será ligado quando o jogo for publicado como app.</div>')
      +(S.noads?'':'<div class="row gold" id="noadsrow">'+icon('noads')+'<div class="inf"><b>Sem anúncios</b><small class="tag">Recomendado</small><div class="d">'+NOADS_DESC+'</div></div><button class="btn g" data-act="pack" data-id="noads">'+price('noads','R$ 12,90')+'</button></div>')
      +(S.starter?'':'<div class="row gold">'+icon('flag')+'<div class="inf"><b>Oferta inicial</b><small>só uma vez</small><div class="d">Barco Pirata + '+fmt(starterAmt())+' moedas</div></div><button class="btn g" data-act="pack" data-id="starter">'+price('starter','R$ 4,90')+'</button></div>')
      +PACKS.map(p=>'<div class="row">'+icon(p.ic)+'<div class="inf"><b>'+p.n+'</b><div class="d">+'+fmt(packAmt(p))+' moedas</div></div><button class="btn g" data-act="pack" data-id="'+p.id+'">'+price(p.id,p.price)+'</button></div>').join('')
      +(S.noads?'<div class="row">'+icon('noads')+'<div class="inf"><b>Sem anúncios</b><div class="d">'+NOADS_DESC+'</div></div><button class="btn g" disabled>Ativo</button></div>':'')
      +'<div class="row">'+icon('x2')+'<div class="inf"><b>Peixes em dobro para sempre</b><div class="d">Dobra o valor de venda dos peixes</div></div>'+(S.x2?'<button class="btn g" disabled>Ativo</button>':'<button class="btn g" data-act="pack" data-id="x2">'+price('x2','R$ 19,90')+'</button>')+'</div>'
      +'<div class="row">'+icon('piggy')+'<div class="inf"><b>Cofrinho</b><div class="d">'+fmt(pg)+' de '+fmt(piggyCap())+' moedas guardadas. Junta 20% de cada pescaria'+(piggyOk()?'':'; libera com metade cheia')+'.</div><div class="bar"><i style="width:'+Math.round(pg/piggyCap()*100)+'%"></i></div></div><button class="btn g" data-act="pack" data-id="piggy" '+(!piggyOk()?'disabled':'')+'>'+price('piggy','R$ 9,90')+'</button></div>'
      +'<div class="note">A quantidade de moedas aparece antes da compra e cresce com o seu progresso.</div>';}
  else if(panel==='buy'){T.textContent='Confirmar compra';const p=pend;
    b.innerHTML='<div class="row">'+icon(p.ic)+'<div class="inf"><b>'+p.n+'</b><div class="d">'+p.desc+'</div></div><b style="color:#0b3a4a">'+p.price+'</b></div>'
      +'<div class="warn"><b>Compra de teste:</b> nada será cobrado. Você recebe o item para experimentar a economia do jogo.</div>'
      +'<button class="btn g big" data-act="confirm">Receber (teste, sem cobrança)</button><button class="btn gray big" data-act="back">Voltar</button>';}
  else if(panel==='gift'){T.textContent='Presentes';const cr=chestReady(),dr=dailyReady(),n=dr?dailyN():S.streak.n;
    b.innerHTML='<div class="row">'+icon('chest')+'<div class="inf"><b>Baú grátis</b><div class="d">'+(cr?'+'+fmt(chestAmt())+' moedas esperando por você':(timeOk()?'Volta em '+hms(S.chestAt-Date.now()):'Relógio do aparelho alterado: aguarde o horário voltar ao normal'))+'</div></div>'+(cr?'<button class="btn g" data-act="chest">Abrir</button>':(adOk()?'<button class="btn p" data-act="chestad">'+(S.noads?'Abrir já':'Vídeo: abrir já')+' ('+adLeft()+' hoje)</button>':'<button class="btn" disabled>'+(timeOk()?'Volta amanhã':'Aguarde')+'</button>'))+'</div>'
      +'<h3>Bônus diário</h3><div class="days">'+[1,2,3,4,5,6,7].map(d=>'<div class="'+(d<n||(!dr&&d===n)?'ok':'')+(dr&&d===n?' now':'')+'">Dia '+d+'<br>'+fmt(dailyAmt(d)).replace('\u00a0',' ')+'</div>').join('')+'</div>'
      +'<button class="btn g big" data-act="daily" '+(dr?'':'disabled')+'>'+(dr?'Pegar bônus do dia '+n+' (+'+fmt(dailyAmt(n))+')':'Volte amanhã para o próximo')+'</button>'
      +'<div class="note">Entre todos os dias seguidos: o dia 7 também dá 1 de cada item.'+(adsLive()?'':' Os vídeos estão em modo teste.')+'</div>';}
  else if(panel==='desafio'){T.textContent='Desafio e recordes';ensureDaily();const dd=S.daily,rk=S.rank||0,nx=RANKS[rk+1];
    b.innerHTML='<div class="row gold">'+icon('cal')+'<div class="inf"><b>Pesca do Dia</b><div class="d">O mar de hoje é igual para todo mundo. Faça a maior pescaria e desafie seus amigos.<br>Tentativas: '+(3-dd.tries)+' de 3 · melhor: <b>'+fmt(dd.best)+'</b></div></div></div>'
      +'<button class="btn g big" data-act="dailych" '+(dd.tries>=3?'disabled':'')+'>'+(dd.tries>=3?'Volte amanhã para um mar novo':'Jogar a Pesca do Dia')+'</button>'
      +(dd.best>0?'<button class="btn big" data-act="sharedailyimg">Desafiar amigos com o resultado de hoje</button>':'')
      +'<h3>Seu título</h3><div class="row">'+icon('star')+'<div class="inf"><b>'+RANKS[rk][0]+'</b><div class="d">'+(nx?'Próximo: '+nx[0]+' ('+fmt(S.best.fish)+' de '+nx[1]+' peixes)':'Título máximo alcançado!')+'</div>'+(nx?'<div class="bar"><i style="width:'+Math.min(100,Math.round(S.best.fish/nx[1]*100))+'%"></i></div>':'')+'</div></div>'
      +'<div class="stat"><div><b>'+fmt(S.best.cast)+'</b>melhor pescaria</div><div><b>'+S.best.depth+' m</b>mais fundo</div><div><b>x'+S.best.combo+'</b>maior combo</div><div><b>'+fmt(S.best.fish)+'</b>peixes pescados</div><div><b>'+S.best.legend+'</b>chefões</div><div><b>'+Object.keys(S.album).length+'/'+Object.keys(FISH).length+'</b>álbum</div></div>'
      +'<button class="btn g big" data-act="shareimg">Compartilhar meus recordes</button><button class="btn big" data-act="ach">Conquistas ('+achCount()+' de '+ACH.length+')</button><div id="shareout"></div>';}
  else if(panel==='conquistas'){T.textContent='Conquistas';b.innerHTML='<div class="note">'+achCount()+' de '+ACH.length+' conquistas · cada uma dá moedas na hora</div>'+ACH.slice().sort((x,y)=>(S.ach[y[0]]?1:0)-(S.ach[x[0]]?1:0)).map(a=>{const ok=!!S.ach[a[0]];return'<div class="row'+(ok?' gold':' off')+'">'+icon(ok?'trophy':'target')+'<div class="inf"><b>'+a[1]+'</b><div class="d">'+a[2]+'</div></div><b class="rw">'+(ok?'✓':'+'+fmt(achAmt(a)))+'</b></div>';}).join('');}
  else if(panel==='config'){T.textContent='Ajustes';const tg=(k,n,d,on)=>'<div class="row">'+'<div class="inf"><b>'+n+'</b><div class="d">'+d+'</div></div><button class="sw2'+(on?' on':'')+'" data-act="tg" data-k="'+k+'" role="switch" aria-checked="'+on+'" aria-label="'+n+'"><i></i></button></div>';
    b.innerHTML=tg('music','Música','Uma trilha diferente em cada mar',S.cfg.music&&!S.mute)+tg('sfx','Efeitos sonoros','Fisgadas, moedas e choques',S.cfg.sfx&&!S.mute)+tg('vib','Vibração','Treme o celular nas capturas e nos choques',S.cfg.vib)+tg('shake','Tremer a tela',reducedMotion()?'Desligado: o aparelho pede menos movimento':'Sacode a imagem nos choques e no chefão',shakeOn())+tg('r3d','Modo 3D',r3Error?'Toque para tentar de novo':'Água, barco e peixes em três dimensões',r3dOn()||loading3D&&wants3D())+tg('lowfx','Gráficos leves','Desliga o efeito de água e reduz a resolução. Use se o jogo estiver travando.',lowfxOn())
      +'<h3>Seu progresso</h3><div class="row"><div class="inf"><b>Cópia do progresso</b><div class="d">Gere um código para guardar ou levar o jogo para outro aparelho.</div></div><button class="btn" data-act="export">Gerar</button></div>'
      +'<div class="row"><div class="inf"><b>Restaurar progresso</b><div class="d">Cole um código gerado antes. Substitui o progresso atual.</div></div><button class="btn gray" data-act="import">Colar</button></div><div id="cfgout"></div>'
      +(iapLive()?'<div class="row"><div class="inf"><b>Restaurar compras</b><div class="d">Recupera Sem anúncios, Peixes em dobro e a Oferta inicial.</div></div><button class="btn" data-act="restore">Restaurar</button></div>':'')
      +(canInstall()?'<div class="row gold"><div class="inf"><b>Instalar o jogo</b><div class="d">Vira um aplicativo na tela inicial e funciona sem internet.</div></div><button class="btn g" data-act="install">Instalar</button></div>':'')
      +'<h3>Privacidade</h3>'
      +(PRIVACY_URL?'<div class="row"><div class="inf"><b>Política de privacidade</b><div class="d">O que o jogo guarda e o que os anúncios usam.</div></div><a class="btn" href="'+PRIVACY_URL+'" target="_blank" rel="noopener">Abrir</a></div>':'')
      +(adPrivacyRequired()?'<div class="row"><div class="inf"><b>Revisar anúncios</b><div class="d">Reveja as suas escolhas de privacidade dos anúncios.</div></div><button class="btn" data-act="adpriv">Revisar</button></div>':'')
      +'<div class="row"><div class="inf"><b>Apagar meu progresso</b><div class="d">Apaga moedas, mares, álbum e recordes deste aparelho. Não dá para desfazer.</div></div><button class="btn gray" data-act="wipe">Apagar</button></div><div id="wipeout"></div>'
      +'<h3>Sobre</h3><div class="row"><div class="inf"><b>Licenças</b><div class="d">Fontes e componentes de terceiros usados no jogo.</div></div><button class="btn gray" data-act="lic">Ver</button></div>'
      +'<div class="note">Desce Anzol v'+APP_VERSION+' · O progresso fica salvo só neste aparelho.</div>';}
  else if(panel==='licencas'){T.textContent='Licenças';b.innerHTML='<div class="note">O Desce Anzol usa estes componentes de terceiros. Os textos das licenças ficam no original, em inglês.</div>'
      +LIC.map(l=>'<div class="row"><div class="inf"><b>'+l[0]+'</b><small>'+l[1]+'</small><div class="d">'+l[2]+'<br>Licença: '+l[3]+'</div></div></div>').join('')
      +'<h3>MIT License</h3><div class="lic">'+LIC_MIT+'</div><h3>SIL Open Font License 1.1</h3><div class="lic">'+LIC_OFL+'</div>';}
  else if(panel==='legend'){T.textContent='Chefão capturado!';const f=FISH[legCard.id];
    b.innerHTML='<canvas id="legcv" width="640" height="440" style="width:100%;border-radius:18px;display:block"></canvas><div class="stat" style="margin-top:10px"><div><b>'+f.name+'</b>peixe lendário</div><div><b>+'+fmt(legCard.val)+'</b>moedas</div></div>'
      +'<button class="btn g big" data-act="sharelimg">Compartilhar a captura</button><div id="shareout"></div>';
    drawLegendCard($('legcv').getContext('2d'),f);}
  if(storeOff())b.querySelectorAll('[data-act="pack"],[data-act="confirm"]').forEach(x=>{x.disabled=true;});
  b.scrollTop=st;
}
/* Tribunal 2026-12-23 (Lote N, jurídico-4): Ajustes > Licenças. Fontes (SIL Open Font License 1.1) e, no app Android, o Capacitor
   e os plugins (MIT). Avisos de copyright e textos das licenças no original, como as licenças pedem. */
const LIC=[['Fredoka','fonte','Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One)','SIL Open Font License 1.1'],
 ['Lilita One','fonte','Copyright (c) 2011 Juan Montoreano (juan@remolacha.biz), with Reserved Font Names "Lilita One"','SIL Open Font License 1.1'],
 ['three.js','renderização 3D','Copyright © 2010-2026 three.js authors','MIT'],
 ['Capacitor','@capacitor/core e @capacitor/android, no app Android','Copyright (c) 2017-present Drifty Co.','MIT'],
 ['@capacitor/app','no app Android','Copyright 2020-present Ionic (https://ionic.io)','MIT'],
 ['@capacitor-community/admob','no app Android','Copyright (c) 2021 Capacitor Community','MIT'],
 ['cordova-plugin-purchase','no app Android','Copyright (c) 2014-, Jean-Christophe HOELT and contributors','MIT']];
const LIC_MIT="Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.";
const LIC_OFL="SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.\n\nDEFINITIONS\n\"Font Software\" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.\n\n\"Reserved Font Name\" refers to any names specified as such after the copyright statement(s).\n\n\"Original Version\" refers to the collection of Font Software components as distributed by the Copyright Holder(s).\n\n\"Modified Version\" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.\n\n\"Author\" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.\n\nPERMISSION &amp; CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.\n\n5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are not met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.";
/* Lote 7: preço da loja (moeda e valor locais) quando a Google Play responder; senão, o texto padrão do jogo. */
function price(id,d){return priceOf(id)??d;}
const NOADS_DESC='Remove os anúncios entre partidas para sempre. Vídeos de recompensa viram grátis e na hora. Compra única, vale nesta conta Google.';
/* No app nativo sem a loja ligada (LIVE.iap desligado ou plugin ausente) não existe compra de teste: só na PWA. */
const storeOff=()=>isNative()&&!iapLive();
function packInfo(id){
  if(id==='x2')return{id,ic:'x2',n:'Peixes em dobro para sempre',desc:'Valor de venda dos peixes x2',price:price(id,'R$ 19,90')};
  if(id==='noads')return{id,ic:'noads',n:'Sem anúncios',desc:NOADS_DESC,price:price(id,'R$ 12,90')};
  if(id==='pass')return{id,ic:'ticket',n:'Passe premium do mês',desc:'Libera os prêmios premium dos níveis já alcançados e dos próximos até o fim do mês. Vale só neste aparelho; não é restaurável.',price:price(id,'R$ 12,90')};
  if(id==='starter')return{id,ic:'flag',n:'Oferta inicial',desc:'Barco Pirata + '+fmt(starterAmt())+' moedas',price:price(id,'R$ 4,90'),amt:starterAmt()};
  if(id==='piggy')return{id,ic:'piggy',n:'Cofrinho',desc:'+'+fmt(S.piggy)+' moedas guardadas',price:price(id,'R$ 9,90'),amt:Math.floor(S.piggy)};
  const p=PACKS.find(x=>x.id===id);if(!p)return null;return{id,ic:p.ic,n:p.n,desc:'+'+fmt(packAmt(p))+' moedas',price:price(id,p.price),amt:packAmt(p)};}
/* Entrega um item comprado. Os valores são calculados na hora da entrega (a compra pode chegar depois, até em outra sessão). */
function grantPack(id){const pk=packInfo(id);if(!pk)return;IN().free=iNow()+INTER.buyFreeMs;const t=iapLive()?'':' (teste)';
    if(id==='x2'){S.x2=true;banner('<b>Peixes em dobro!</b>Ativado para sempre'+t+'.');}
    else if(id==='noads'){S.noads=true;banner('<b>Sem anúncios!</b>Nada de anúncio entre partidas, e recompensas na hora.');}
    else if(id==='pass'){ensurePass();S.pass.prem=true;const m=checkPass();banner('<b>Passe premium ativo!</b>'+(m.length?m.join('<br>'):'Recompensas roxas liberadas a cada nível.'),3600);}
    else if(id==='starter'&&S.starter){S.skins[3]=true;} // permanente já entregue: nunca paga as moedas de novo
    else{S.coins+=pk.amt;if(id==='starter'){S.starter=true;S.skins[3]=true;S.skin=3;}if(id==='piggy')S.piggy=0;banner('<b>+'+fmt(pk.amt)+' moedas</b>'+(iapLive()?'Compra concluída':'Compra de teste concluída'));coinFly(14);}
    jingle([660,880,1100,1320],70);if(panel==='buy')closePanel();}
/* Lote 7: entrega central das compras da Google Play, chamada pelo platform.ts no `verified` (antes do finish),
   inclusive para compra aprovada depois do tempo de espera e para recibos pendentes ao abrir o app.
   Idempotente: cada transactionId entra em S.txDone (50 últimos) e é gravado na hora. */
function deliverPurchase(id,txId){
  if(!Array.isArray(S.txDone))S.txDone=[];
  if(txId&&S.txDone.includes(txId))return;
  if(txId){S.txDone.push(txId);if(S.txDone.length>50)S.txDone=S.txDone.slice(-50);}
  grantPack(id);checkAch();updateHud();save();if(panel)render();}
setDeliver(deliverPurchase);
/* Itens permanentes recuperados por "Restaurar compras": só liga o item (as moedas da Oferta inicial já foram entregues na compra). */
function ownPerm(id){IN().free=Math.max(IN().free||0,iNow()+INTER.buyFreeMs);if(id==='noads')S.noads=true;else if(id==='x2')S.x2=true;else if(id==='starter'){S.starter=true;S.skins[3]=true;}}
$('mbody').addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');if(!t||t.disabled)return;const a=t.dataset.act;
  if(a==='entendi'){closePanel();return;}
  if(a==='buy'){const u=UPS.find(x=>x.k===t.dataset.k),c=cost(u);if(S.coins>=c&&S.up[u.k]<u.max){const t0=boatTier();S.coins-=c;S.stats.spent+=c;S.up[u.k]++;snd('buy');if(G.phase==='idle'&&G.mode!=='daily')genEnts();if(boatTier()>t0)banner('<b>Seu barco evoluiu!</b>Continue melhorando para a próxima forma.');}}
  else if(a==='skin'){const i=+t.dataset.i;if(S.skins[i])S.skin=i;else if(SKINS[i].cost>=0&&S.coins>=SKINS[i].cost){S.coins-=SKINS[i].cost;S.skins[i]=true;S.skin=i;jingle([660,880,1100],70);}}
  else if(a==='unlock'){const i=+t.dataset.i;if(S.coins>=SCENES[i].cost&&S.unlocked[i-1]){S.coins-=SCENES[i].cost;S.stats.spent+=SCENES[i].cost;S.unlocked[i]=true;closePanel();snd('unlock');buzz([40,60,120]);fadeTo(()=>{if(G.phase!=='idle')return;S.scene=i;G.mode=null;genEnts();updateHud();save();});banner('<b>Novo mar: '+SCENES[i].name+'!</b>Peixes novos, perigos novos e um chefão a 200 m.',4200);}}
  else if(a==='go'){const i=+t.dataset.i;closePanel();fadeTo(()=>{if(G.phase!=='idle')return;S.scene=i;G.mode=null;genEnts();updateHud();save();});return;}
  else if(a==='prest'){panel='prest';}
  else if(a==='scenes'){panel='scenes';}
  else if(a==='prestok'){doPrestige();updateHud();save();return;}
  else if(a==='pack'){const id=t.dataset.id;
    if(storeOff()){banner('<b>Loja indisponível no momento</b>Tente de novo mais tarde.',3000);return;}
    if((id==='piggy'&&!piggyOk())||(id==='pass'&&S.pass&&!S.pass.prem&&passDaysLeft()<PASS_MIN_DAYS))return;
    pend=packInfo(id);if(!pend)return;
    if(iapLive()){closePanel();purchase(id).then(r=>{
      if(r==='pendente')banner('<b>Compra pendente</b>Se o pagamento for aprovado, o item chega sozinho.',4200);
      else if(r==='falhou')banner('<b>Compra não concluída</b>Tente de novo quando quiser.',3000);});return;}
    panel='buy';}
  else if(a==='back'){panel=pend&&pend.id==='pass'?'missions':'coins';}
  else if(a==='confirm'){if(storeOff()||!pend)return;grantPack(pend.id);}
  else if(a==='arm'){const k=t.dataset.k;if(S.items[k]>0){G.arm[k]=!G.arm[k];snd('ui');if(k==='isca'&&G.phase==='idle'&&G.mode!=='daily')genEnts();}}
  else if(a==='buyitem'){const it=ITEMS.find(x=>x.k===t.dataset.k),c=itemCost(it);if(S.coins>=c){S.coins-=c;S.stats.spent+=c;S.items[it.k]++;snd('buy');}}
  else if(a==='itemad'){if(!adOk())return;closePanel();showAd(()=>{if(!adOk())return;adTake();const it=ITEMS[Math.floor(Math.random()*ITEMS.length)];S.items[it.k]++;banner('<b>+1 '+it.n+'</b>Ative na Loja antes de pescar.',3200);snd('gold');});return;}
  else if(a==='ach'){panel='conquistas';}
  else if(a==='lic'){openPanel('licencas');return;}
  else if(a==='shareimg'){shareCard('record');return;}
  else if(a==='sharedailyimg'){shareCard('daily');return;}
  else if(a==='sharelimg'){shareCard('legend');return;}
  else if(a==='tg'){const k=t.dataset.k;if((k==='music'||k==='sfx')&&S.mute){S.mute=false;S.cfg.music=k==='music';S.cfg.sfx=k==='sfx';}else if(k==='r3d'){
    S.cfg.r3d=r3dOn()||loading3D&&wants3D()?'off':'auto';
    if(S.cfg.r3d==='auto'){S.cfg.lowfx=false;lowfxAuto=false;perfSet(false);}
    selectGraphics(true).then(()=>{if(panel==='config')render();});
  }else if(k==='lowfx'){S.cfg.lowfx=!lowfxOn();lowfxAuto=false;if(!S.cfg.lowfx)perfSet(false);}else S.cfg[k]=!S.cfg[k];audioCfg();if(k==='music'&&S.cfg.music)AUDIO.start();if(k==='lowfx'){if(S.cfg.lowfx)S.cfg.r3d='off';selectGraphics();}if(k==='vib'&&S.cfg.vib)buzz(40);snd('ui');}
  else if(a==='export'){save();let code='';try{code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));}catch(err){}$('cfgout').innerHTML='<textarea rows="5" readonly id="cfgtxt">'+code+'</textarea><button class="btn g big" data-act="copycode">Copiar código</button>';return;}
  else if(a==='copycode'){const v=$('cfgtxt').value;try{navigator.clipboard.writeText(v).then(()=>banner('<b>Código copiado!</b>Guarde em um lugar seguro.'),()=>{$('cfgtxt').select();});}catch(err){$('cfgtxt').select();}return;}
  else if(a==='import'){$('cfgout').innerHTML='<textarea rows="5" id="cfgtxt" placeholder="Cole o código aqui"></textarea><button class="btn p big" data-act="importok">Restaurar este progresso</button>';return;}
  else if(a==='importok'){let j=null;try{j=JSON.parse(decodeURIComponent(escape(atob($('cfgtxt').value.trim()))));}catch(err){}
    if(!j||typeof j!=='object'||typeof j.coins!=='number'||!j.up){banner('<b>Código inválido</b>Confira se copiou o código inteiro.',3200);return;}
    // JUR-7: compras pagas são deste aparelho/conta, não do código colado (vale nos dois sentidos)
    j.noads=S.noads;j.x2=S.x2;j.starter=S.starter;j.txDone=S.txDone;
    try{localStorage.setItem('pesca-arcade-v1',JSON.stringify(j));localStorage.removeItem('pesca-arcade-v1-bak');}catch(err){}noSave=true;location.reload();return;}
  else if(a==='restore'){restore().then(ids=>{ids.forEach(ownPerm);updateHud();save();banner(ids.length?'<b>Compras restauradas!</b>':'Nenhuma compra para restaurar.',3000);});return;}
  else if(a==='install'){doInstall();closePanel();return;}
  else if(a==='adpriv'){adPrivacy().then(ok=>{if(!ok)banner('<b>Opções de anúncios indisponíveis</b>Tente de novo com internet.',3000);});return;}
  else if(a==='wipe'){$('wipeout').innerHTML='<div class="warn"><b>Tem certeza?</b> Todo o progresso deste aparelho será apagado, inclusive moedas e itens comprados.'+(iapLive()?' Sem anúncios, Peixes em dobro e a Oferta inicial voltam em Restaurar compras.':'')+'</div><button class="btn p big" data-act="wipe2">Sim, quero apagar</button><button class="btn gray big" data-act="wipeno">Cancelar</button>';return;}
  else if(a==='wipe2'){$('wipeout').innerHTML='<div class="warn"><b>Última confirmação.</b> Depois disso o jogo recomeça do zero, sem volta.</div><button class="btn p big" data-act="wipeok">Apagar tudo agora</button><button class="btn gray big" data-act="wipeno">Cancelar</button>';return;}
  else if(a==='wipeno'){$('wipeout').innerHTML='';return;}
  else if(a==='wipeok'){noSave=true;try{localStorage.removeItem('pesca-arcade-v1');localStorage.removeItem('pesca-arcade-v1-bak');}catch(err){}location.reload();return;}
  else if(a==='chest'){if(chestReady()){const v=chestAmt();S.coins+=v;S.chestAt=Date.now()+3*3600*1000;banner('<b>+'+fmt(v)+' moedas</b>Baú grátis aberto!');coinFly(12);jingle([660,880,1100]);}}
  else if(a==='chestad'){if(!adOk())return;closePanel();showAd(()=>{if(!adOk())return;adTake();const v=chestAmt();S.coins+=v;S.chestAt=Date.now()+3*3600*1000;banner('<b>+'+fmt(v)+' moedas</b>Baú aberto!');coinFly(12);jingle([660,880,1100]);});return;}
  else if(a==='daily'){if(dailyReady()){const n=dailyN(),v=dailyAmt(n);S.streak={day:dkey(),n};S.coins+=v;if(n===7)ITEMS.forEach(it=>S.items[it.k]++);ensurePass();S.pass.xp+=PASS_XP.diario;const pmsg=checkPass();banner('<b>+'+fmt(v)+' moedas</b>Bônus do dia '+n+'!'+(pmsg.length?'<br>'+pmsg.join('<br>'):''),pmsg.length?3600:2600);coinFly(12);jingle([523,659,784,1047]);}}
  else if(a==='dailych'){startDaily();updateHud();return;}
  else if(a==='share'||a==='sharel'||a==='sharedaily'){const s=a==='share'?shareText():a==='sharedaily'?dailyText():'Pesquei o chefão '+FISH[legCard.id].name+' no Desce Anzol e ganhei '+fmt(legCard.val)+' moedas! Duvido você conseguir.',out=$('shareout')||t.parentNode,
      fail=()=>{if($('shareout'))$('shareout').innerHTML='<textarea rows="6" readonly>'+s+'</textarea><div class="note">Segure o texto para copiar.</div>';else banner(s.replace(/\n/g,'<br>'),5000);};
    try{navigator.clipboard.writeText(s).then(()=>{if($('shareout'))$('shareout').innerHTML='<div class="note">Copiado! Cole na conversa ou onde quiser.</div>';else banner('<b>Copiado!</b>Cole na conversa ou onde quiser.');},fail);}catch(err){fail();}return;}
  checkAch();updateHud();save();if(panel)render();
});
$('mclose').addEventListener('click',closePanel);
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closePanel();});
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)openPanel(b.dataset.p);});
$('coinbtn').addEventListener('click',()=>{if(G.phase==='idle')openPanel('coins');});
$('gift').addEventListener('click',()=>{if(G.phase==='idle')openPanel('gift');});
$('desafio').addEventListener('click',()=>{if(G.phase==='idle')openPanel('desafio');});
$('cfgbtn').addEventListener('click',()=>{if(G.phase==='idle')openPanel('config');});
$('resok').addEventListener('click',closeResult);
$('resnoads').addEventListener('click',()=>{clearInterval(resTimer);resTimer=0;closeResult(true);if(!panel)openPanel('coins');});
$('result').addEventListener('click',e=>{if(e.target===$('result'))closeResult();});
$('resdbl').addEventListener('click',()=>{if(!resData||resData.doubled)return;const r=resData,v=r.total;$('resdbl').style.display='none';showAd(()=>{S.coins+=v;S.earned+=v;r.doubled=true;coinFly(12);if(resOn)resCount(v,v*2);});});
$('resshare').addEventListener('click',()=>{if(resData)shareCard(resData.leg?'legend':resData.daily?'daily':'record');});
/* Tribunal 2026-12-23 (Lote N, jurídico-6): a escolha de salvar abre no meio da pesca, embaixo do dedo; os botões ignoram toques nos primeiros 500 ms */
let revAt=-1e9;const revOk=()=>G.rev>0&&performance.now()-revAt>=500;
$('revyes').addEventListener('click',()=>{if(!revOk())return;$('rev').style.display='none';showAd(()=>{G.rev=0;G.revived=true;G.hearts=1;G.stun=0;banner('<b>Pescaria salva!</b>Leve tudo até o barco.',1800);});});
$('revno').addEventListener('click',()=>{if(!revOk())return;$('rev').style.display='none';G.rev=0;lineCut();});
$('play').addEventListener('click',()=>{$('splash').style.display='none';selectGraphics();musicStart();jingle([523,659,784]);if(S.casts>=2&&!S.rule2){openPanel('rule2');S.rule2=true;save();}
  else if(S.casts>0&&(dailyReady()||chestReady()))openPanel('gift');});
document.querySelectorAll('[data-ic]').forEach(el=>{el.insertAdjacentHTML('afterbegin',svg(el.dataset.ic));});
setInterval(()=>{if(clockGuard()&&panel)render();updateHud();if(panel==='shop'||panel==='scenes'||panel==='gift')refresh();},1000);
setInterval(save,5000);

/* ================= CONTROLES ================= */
const keys={l:false,r:false};let lastX=null;
const toX=e=>(e.clientX-cv.getBoundingClientRect().left)/SCALE;
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(adOn||G.rev>0)return;if(G.duel){duelTap(toX(e));return;}lastX=toX(e);if(G.phase==='idle'&&!panel&&tapCastOk())startCast();});
cv.addEventListener('pointermove',e=>{
  if(G.phase==='idle'||G.duel)return;const x=toX(e);
  if(e.pointerType==='mouse')G.hx=x;else if(lastX!==null)G.hx+=(x-lastX)*1.25;
  G.hx=Math.max(26,Math.min(W-26,G.hx));lastX=x;
});
const up=()=>{lastX=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
window.addEventListener('keydown',e=>{if(G.duel&&G.duel.k==='sides'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){duelTap(e.key==='ArrowLeft'?0:W);return;}if(e.key==='ArrowLeft')keys.l=true;else if(e.key==='ArrowRight')keys.r=true;else if(e.key===' '){if(G.duel)duelTap();else if(G.phase==='idle'&&!panel&&tapCastOk())startCast();}});
window.addEventListener('keyup',e=>{if(e.key==='ArrowLeft')keys.l=false;else if(e.key==='ArrowRight')keys.r=false;});

/* ================= INÍCIO ================= */
/* Lote 8: tremida da tela desligada com "reduzir movimento" do aparelho ou com a chave "Tremer a tela" dos Ajustes */
const RMQ=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
const reducedMotion=()=>!!(RMQ&&RMQ.matches);
const shakeOn=()=>!reducedMotion()&&!(S.cfg&&S.cfg.shake===false);
/* ENG-8 + Tribunal 2026-12-23 (Lote N): o modo leve ligado pela guarda vale também nas próximas aberturas desta versão do app.
   O veredito fica na chave própria "pesca-perf", fora do save (S.cfg.lowfx continua sendo só a escolha do jogador);
   versão nova do app = nova chance para o shader. Desligar "Gráficos leves" em Ajustes apaga o veredito. */
const PERF_KEY='pesca-perf';
function perfSet(on){try{if(on)localStorage.setItem(PERF_KEY,JSON.stringify({v:APP_VERSION,lite:1,t:Date.now()}));else localStorage.removeItem(PERF_KEY);}catch(err){}}
let lowfxAuto=(()=>{try{const j=JSON.parse(localStorage.getItem(PERF_KEY)||'null');return !!(j&&j.v===APP_VERSION&&j.lite===1);}catch(err){return false;}})();
const lowfxOn=()=>!!(S.cfg&&S.cfg.lowfx)||(!r3dOn()&&lowfxAuto);
const SHK={x:0,y:0};
let R3=null,sceneModule=null,loading3D=false,r3Error='';
const r3dOn=()=>!!R3?.ok;
const wants3D=()=>S.cfg.r3d==='auto'&&!S.cfg.lowfx&&SPLASH.style.display==='none';
function stop3D(){
  const r=R3;R3=null;r?.destroy();
}
// Só uma falha real do contexto bloqueia a nova tentativa automática nesta GPU.
// Este registro não viaja com o save. O interruptor de Ajustes permite repetir.
const faultKey='pesca-gpu-3d';
function rememberFault(){
  try{const gpu=R3?.diag()?.gpu;if(gpu)localStorage.setItem(faultKey,JSON.stringify({v:APP_VERSION,gpu}));}catch{}
}
function lost3D(){
  if(!R3)return;
  rememberFault();r3Error=R3.err||'Contexto gráfico perdido';
  stop3D();resize();
  banner('<b>Voltamos ao 2D</b>Você pode tentar o 3D de novo em Ajustes.');
}
async function selectGraphics(retry=false){
  if(!wants3D()){stop3D();resize();return;}
  if(R3||loading3D)return;
  loading3D=true;r3Error='';
  try{
    if(!retry&&WATER.ok){
      try{
        const verdict=JSON.parse(localStorage.getItem(faultKey)||'null');
        if(verdict?.v===APP_VERSION){
          const gl=$('gl').getContext('webgl'),ext=gl.getExtension('WEBGL_debug_renderer_info');
          if(verdict.gpu===gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)){
            r3Error='Falha anterior';return;
          }
        }
      }catch{}
    }
    if(!sceneModule){
      const url=URL.createObjectURL(new Blob([$('cena').textContent],{type:'text/javascript'}));
      try{sceneModule=await import(/* @vite-ignore */ url);}
      finally{URL.revokeObjectURL(url);}
    }
    if(!wants3D())return;
    const r=sceneModule.createR3D(cv,R3HOST);R3=r;
    if(!r.init())throw new Error(r.err);
    try{localStorage.removeItem(faultKey);}catch{}
    resize();
  }catch(e){
    rememberFault();r3Error=String(e);stop3D();resize();
    banner('<b>3D indisponível</b>A pescaria continua em 2D.');
  }finally{loading3D=false;}
}

const R3HOST={G,S:()=>S,SCENES,SKINS,AUXC,AUXX,FL,JELLY,PIRANHA,W,H:()=>H,PPM,TIPX,BOATX,SKY,eY,canBite,boatTier,shake:SHK,
  lineTier:()=>S.up.line>=7?2:S.up.line>=3?1:0,hookTier:()=>S.up.hook>=6?2:S.up.hook>=3?1:0,rodTier:()=>S.up.rod>=12?2:S.up.rod>=5?1:0,onChange:lost3D};
function resize(){
  const vw=window.innerWidth,vh=window.innerHeight;
  // largura do jogo: nunca mais larga que 560 px e sempre com proporção jogável (retrato), mesmo em tablet ou paisagem
  const w=Math.max(200,Math.min(vw,560,vh*360/540));app.style.width=w+'px';
  const r=app.getBoundingClientRect();DPR=Math.min(window.devicePixelRatio||1,lowfxOn()?1.25:2);cv.width=Math.round(r.width*DPR);cv.height=Math.round(r.height*DPR);SCALE=r.width/W;H=r.height/SCALE;WATER.setEnabled(!r3dOn()&&!lowfxOn());WATER.resize(r.width,r.height);
  if(r3dOn())R3.resize(r.width,r.height);
  holdGuard();
  app.style.setProperty('--s',Math.min(1.35,Math.max(.82,SCALE)).toFixed(3));
  // Lote 8 (AU P0→P1): entalhe do topo (--sat do style.css) em unidades do mundo, para o painel, a faixa e os textos do canvas
  if(!satProbe){satProbe=document.createElement('div');satProbe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--sat)';app.appendChild(satProbe);}
  satU=(satProbe.getBoundingClientRect().height||0)/SCALE;F12=12/SCALE;
  // o painel de profundidade (y=54) fica sempre abaixo do HUD de cima, que já desce com o entalhe
  const hb=($('hud').getBoundingClientRect().bottom-r.top)/SCALE;TOPU=Math.max(satU,hb+2-54);
}
let satProbe=null;
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,200));
/* Ganho dos barcos enquanto o jogo esteve fechado ou em segundo plano (máx. 4 h). */
function awayGain(since,quiet){const now=Date.now();
  if(!timeOk()||now+60000<since){if(!quiet)setTimeout(()=>banner('<b>Relógio alterado</b>Bônus de tempo pausados até o horário voltar ao normal.',3800),600);return;}
  if((S.chestAt||0)>now+3*3600*1000)S.chestAt=now+3*3600*1000;
  const el=Math.min(ECO.offHours*3600,(now-since)/1000),gain=rate()*el*ECO.offEff;if(el>60&&gain>=1){S.coins+=gain;S.earned=(S.earned||0)+gain;setTimeout(()=>banner('<b>+'+fmt(gain)+' moedas</b>Seus barcos pescaram enquanto você estava fora!',4000),600);}}
let hiddenAt=0,paused=false;
function setPaused(p){paused=p;$('pause').style.display=p?'flex':'none';lastT=0;}
function onHide(){if(hiddenAt)return;hiddenAt=Date.now();if(adOn)hiddenDuringAd=true;else if(G.phase!=='idle')setPaused(true);save();AUDIO.suspend();}
function onShow(){if(!hiddenAt)return;const since=hiddenAt;hiddenAt=0;holdGuard();if(Date.now()-since>=INTER.newSessMs)interNewSession();lastT=0;awayGain(since,true);updateHud();AUDIO.resume();}
document.addEventListener('visibilitychange',()=>{document.hidden?onHide():onShow();});
window.addEventListener('pagehide',()=>{onHide();});window.addEventListener('pageshow',()=>{if(!document.hidden)onShow();});
$('pause').addEventListener('click',()=>setPaused(false));
let lastT=0,fpsAcc=0,fpsN=0,fxLevel=0,slowN=0,guardHold=0;
/* Guarda de desempenho (Tribunal 2026-12-23, Lote N):
   (1) 5 quadros seguidos acima de 100 ms ligam o modo leve na hora: aparelho a menos de 10 fps (antes esses quadros eram descartados e ele nunca caía);
   (2) média abaixo de ~45 fps em 180 quadros: primeiro reduz a resolução da água; na 2ª vez liga o modo leve.
   Só conta com a aba visível, sem anúncio e sem pausa, e fora da folga de 1,5 s depois de abrir, voltar ao app, fim de anúncio e troca de mar
   (quadros que montam caches). Um quadro longo isolado (GC, aba voltando) zera a sequência e não derruba. */
function holdGuard(){guardHold=performance.now()+1500;slowN=0;}
function guardLite(){lowfxAuto=true;slowN=0;fpsAcc=0;fpsN=0;perfSet(true);resize();banner('<b>Gráficos leves ativados</b>Para o jogo rodar liso neste aparelho. Dá para mudar em Ajustes.',4200);}
function fpsGuard(raw){if(!(raw>0&&WATER.ok&&!paused&&!adOn&&!document.hidden)||performance.now()<guardHold){slowN=0;return;}
  if(raw>.1){if(++slowN>=5)guardLite();return;}slowN=0;
  fpsAcc+=raw;fpsN++;if(fpsN>=180){const avg=fpsAcc/fpsN;fpsAcc=0;fpsN=0;if(avg>1/45){fxLevel++;if(fxLevel===1)WATER.setQuality(.36);else guardLite();}}}
function frame(ts){
  if(window.__simMode){requestAnimationFrame(frame);return;}
  const raw=lastT?(ts-lastT)/1000:0,dt=Math.max(0,Math.min(.05,raw));lastT=ts;
  fpsGuard(raw); // guarda de desempenho (ver fpsGuard)
  try{if(!adOn&&!paused){if(G.rev>0){G.rev-=dt;$('revbar').style.width=Math.max(0,G.rev/5*100)+'%';if(G.rev<=0){G.rev=0;$('rev').style.display='none';lineCut();}}update(dt);}draw();}catch(err){console.error(err);}
  requestAnimationFrame(frame);
}
load();clockGuard();ensureMissions();ensureWeek();genEnts();checkAch(true);
awayGain(S.last,false);
/* ENG-2: duas abas do jogo no mesmo aparelho. A aba mais nova assume; a antiga para de salvar e pede um toque para voltar. */
const TAB_ID=Math.random().toString(36).slice(2)+Date.now().toString(36);
let tabBc=null;
try{if(typeof BroadcastChannel!=='undefined'){tabBc=new BroadcastChannel('pesca-arcade');
  tabBc.onmessage=ev=>{const m=ev.data;if(!m||m.t!=='open'||m.id===TAB_ID||noSave)return;noSave=true;AUDIO.suspend();$('tabs').style.display='flex';};
  tabBc.postMessage({t:'open',id:TAB_ID});}}catch(err){}
$('tabs').addEventListener('click',()=>location.reload());
if(loadStatus==='recuperado')setTimeout(()=>banner('<b>Progresso recuperado</b>O progresso estava danificado e usamos a cópia de segurança.',4500),900);
else if(loadStatus==='reiniciado')setTimeout(()=>banner('<b>Progresso danificado</b>Não foi possível recuperar o progresso anterior.',4500),900);
/* Lote 7: botão Voltar do Android (@capacitor/app; sem efeito na PWA). Fecha o resultado, depois o painel,
   depois pausa a pescaria; parado no barco e sem nada aberto, fecha o app. */
onBack(()=>{if(adOn)return;if(resOn){closeResult(true);return;}if(panel){closePanel();return;}if(G.phase!=='idle'){if(!paused)setPaused(true);return;}exitApp();});
resize();updateHud();save();requestAnimationFrame(frame);initPlatform();

/* ================= GANCHO DE TESTE (prints, robô de economia) ================= */
window.__pesca={get S(){return S;},set S(v){S=v;},G,P,update,draw,startCast,goUp,finish,genEnts,openPanel,closePanel,render,closeResult,buildCard,drawCard,drawFish,set fishRes(v){RES=v;for(const k in SPR)delete SPR[k];},get resOn(){return resOn;},updateHud,save,SCENES,UPS,FISH,cost,cap,depthMax,timeMax,vDown,vUp,rate,pearlGain,ECO,ACH,EVENTS,evt,ITEMS,checkAch,startDuel,shock,duelTap,chestAmt,adLeft,clockGuard,AD,get fading(){return fading;},refresh,dailyAmt,doPrestige,fmt,ensureMissions,
  get panel(){return panel;},get r3d(){return R3;},get r3dOn(){return r3dOn();},get r3Error(){return r3Error;},fpsGuard,get guardReady(){return performance.now()>=guardHold;},get lowfxAuto(){return !r3dOn()&&lowfxAuto;},get waterOk(){return WATER.ok;},get waterCtx(){return WATER.hasContext;},canBite,downCap,robbable,get adOn(){return adOn;},W,PPM,get H(){return H;},LIVE,IAP,initPlatform,packInfo,get paused(){return paused;},passNeed,PASS_XP,checkPass,ensurePass,ensureWeek,WEEK_GOAL,piggyOk,piggyCap,passDaysLeft,mText,toast,shakeOn,dailyScene,get satU(){return satU;},get TOPU(){return TOPU;},resize,showResult,INTER,INTER_AD,interWhy,maybeInter,interLog,interNewSession,get sessInter(){return sessInter;}};
