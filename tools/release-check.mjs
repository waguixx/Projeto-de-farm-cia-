// Trava de release (AR-I1): recusa gerar o app da loja enquanto algo ainda estiver em modo teste.
// Uso: npm run release:check            -> falha (código 1) se houver pendência
//      node tools/release-check.mjs --allow-test   -> só avisa (builds internos de teste), menos o que põe o save em risco
// Tribunal 2026-12-23 (Lote N): sem "server" fixo em capacitor.config.json o save do APK pode mudar de origem numa
// atualização do Capacitor e sumir; isso reprova até o build interno de teste.
//      --root <pasta>                    -> confere outra cópia do projeto (usado nos testes)
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const args = process.argv.slice(2);
const allowTest = args.includes('--allow-test');
const ri = args.indexOf('--root');
const root = resolve(ri >= 0 ? args[ri + 1] : '.');
const read = f => { try { return readFileSync(join(root, f), 'utf8'); } catch { return ''; } };
const plat = read('src/platform.ts'), game = read('src/game.js');
let capCfg = {}; try { capCfg = JSON.parse(read('capacitor.config.json') || '{}'); } catch { capCfg = {}; }
const PROVISORIO = 'com.pescaarcade.app';
const TESTE_GOOGLE = 'ca-app-pub-3940256099942544';

const live = plat.match(/export const LIVE\s*=\s*\{([^}]*)\}/);
const flag = k => !!(live && new RegExp('\\b' + k + '\\s*:\\s*true\\b').test(live[1]));
const admob = plat.match(/export const ADMOB\s*=\s*\{([\s\S]*?)\n\};/);
const admobTxt = admob ? admob[1] : '';
const testing = /\btesting\s*:\s*true\b/.test(admobTxt) || !admob;
const rewarded = (admobTxt.match(/rewardedId\s*:\s*'([^']*)'/) || [])[1] || '';
const inter = (admobTxt.match(/interstitialId\s*:\s*'([^']*)'/) || [])[1] || '';
const privacy = (game.match(/PRIVACY_URL\s*=\s*'([^']*)'/) || [])[1] || '';

const erros = [];
if (!flag('ads')) erros.push('LIVE.ads está desligado em src/platform.ts');
if (!flag('iap')) erros.push('LIVE.iap está desligado em src/platform.ts');
if (testing) erros.push('ADMOB.testing está true em src/platform.ts');
if (!rewarded || rewarded.startsWith(TESTE_GOOGLE)) erros.push('ADMOB.rewardedId ainda é o ID de teste do Google (' + TESTE_GOOGLE + '...)');
if (!inter || inter.startsWith(TESTE_GOOGLE)) erros.push('ADMOB.interstitialId ainda é o ID de teste do Google (' + TESTE_GOOGLE + '...)');
if (!privacy.trim()) erros.push('PRIVACY_URL está vazio em src/game.js');
if (!capCfg.appId || capCfg.appId === PROVISORIO) erros.push('appId de capacitor.config.json ainda é o provisório (' + PROVISORIO + ')');
const sv = capCfg.server || {};
const fixos = sv.androidScheme === 'https' && sv.hostname === 'localhost' ? [] : ['capacitor.config.json sem "server": { "androidScheme": "https", "hostname": "localhost" } (o save do APK mora em https://localhost e não pode mudar de origem)'];

const manifest = read('android/app/src/main/AndroidManifest.xml');
const gradle = read('android/app/build.gradle');
const sdk = read('android/variables.gradle');
const adId = manifest.match(/<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value="([^"]+)"/)?.[1];
if (!adId || !/^ca-app-pub-\d+~\d+$/.test(adId)) fixos.push('AndroidManifest.xml sem identificador do app de anúncios');
else if (adId.startsWith(TESTE_GOOGLE)) erros.push('AndroidManifest.xml ainda usa o identificador de teste do AdMob');
if (!capCfg.appId || gradle.match(/\bapplicationId\s+["']([^"']+)/)?.[1] !== capCfg.appId)
  fixos.push('Identificador Android diferente do Capacitor');
if (!/targetSdk\s*=\s*rootProject.ext.targetSdkVersion/.test(gradle) ||
    !(Number(sdk.match(/targetSdkVersion\s*=\s*(\d+)/)?.[1]) >= 37))
  fixos.push('Confira o targetSdk do projeto Android (37)');
if (!allowTest && read('dist/index.html').includes('Medir 60 s')) erros.push('O medidor pertence apenas ao build interno');

if (!erros.length && !fixos.length) { console.log('release:check ok: nada em modo teste.'); process.exit(0); }
if (fixos.length) console.log('release:check FALHOU (vale também para o build interno de teste):\n- ' + fixos.join('\n- '));
if (erros.length) console.log((allowTest ? 'release:check (build interno de teste, --allow-test): pendências ignoradas' : 'release:check FALHOU: o app ainda não pode ir para a loja') + '\n- ' + erros.join('\n- '));
process.exit(fixos.length || !allowTest ? 1 : 0);
