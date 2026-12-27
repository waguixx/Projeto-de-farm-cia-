// Ponto único de integração com anúncios recompensados (AdMob) e compras (Google Play Billing).
//
// HOJE: tudo em MODO TESTE. O jogo mostra o "anúncio de teste" de 3 s e a tela de compra de teste,
// sem cobrar nada. Na web/PWA continua sempre assim.
//
// PARA LIGAR NO APK (ver docs/APK.md, seção "Ligar o LIVE"):
//   1. preencha os IDs abaixo (ADMOB.rewardedId, ADMOB.interstitialId e, se mudar, a tabela SKUS);
//   2. mude LIVE.ads e/ou LIVE.iap para true e ADMOB.testing para false na versão da loja;
//   3. `npm run android:sync` (roda o `npm run release:check`, que recusa o build se algo ainda for de teste).
// O código nativo usa os plugins @capacitor-community/admob, cordova-plugin-purchase e @capacitor/app,
// acessados pelos objetos globais que eles criam; se o plugin não estiver presente, o jogo volta ao modo teste.
// ATENÇÃO: os caminhos nativos foram escritos conforme a documentação dos plugins, mas só podem ser
// validados em um aparelho com as contas configuradas.
export const LIVE = { ads: false, iap: false };

export const ADMOB = {
  // ID de teste oficial do Google para vídeo recompensado. Troque pelo seu bloco de anúncios.
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  // ID de teste oficial do Google para intersticial (anúncio entre partidas, modo Leve). Troque pelo seu bloco.
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  testing: true, // deixe true até o app ser aprovado, para não arriscar a conta do AdMob
  // Classificação máxima dos anúncios. 'General' = classificação G (livre), o valor mais conservador.
  // Provisório: o público-alvo final é decisão do Wagner (Famílias/<13 anos muda as regras do AdMob).
  maxAdContentRating: 'General',
  tagForUnderAgeOfConsent: false, // provisório (decisão do Wagner)
  tagForChildDirectedTreatment: false, // provisório (decisão do Wagner)
};

/** Produtos do jogo -> IDs cadastrados no Google Play Console. */
export const SKUS: Record<string, { sku: string; consumable: boolean; sub?: boolean }> = {
  p1: { sku: 'moedas_punhado', consumable: true },
  p2: { sku: 'moedas_balde', consumable: true },
  p3: { sku: 'moedas_bau', consumable: true },
  starter: { sku: 'oferta_inicial', consumable: false },
  piggy: { sku: 'cofrinho', consumable: true },
  noads: { sku: 'sem_anuncios', consumable: false },
  x2: { sku: 'peixes_em_dobro', consumable: false },
  pass: { sku: 'passe_mensal', consumable: true }, // comprado de novo a cada mês
};

/** Tempo que a tela espera a loja antes de avisar "Compra pendente" (a entrega continua valendo depois). */
export const IAP = { timeoutMs: 120000 };

const w = window as any;
const cap = () => w.Capacitor;
export const isNative = (): boolean => !!(cap() && cap().isNativePlatform && cap().isNativePlatform());
const admob = () => (cap() && cap().Plugins && cap().Plugins.AdMob) || null;
const appPlugin = () => (cap() && cap().Plugins && cap().Plugins.App) || null;
const store = () => (w.CdvPurchase && w.CdvPurchase.store) || null;

export const adsLive = () => LIVE.ads && isNative() && !!admob();
export const iapLive = () => LIVE.iap && isNative() && !!store();

let adsReady = false, iapReady = false, iapWired = false;

/* ---------- Entrega das compras ----------
 * A entrega é feita aqui, no `verified`, ANTES do `finish()`, e não depende da tela de compra estar aberta:
 * vale para a compra aprovada depois do tempo de espera, para PIX/boleto aprovados mais tarde e para os
 * recibos aprovados que ficaram sem finalizar (app fechado no meio). O jogo registra quem entrega com
 * `setDeliver`; ele guarda os `transactionId` já entregues no save, então entregar duas vezes é impossível. */
export type Deliver = (id: string, txId: string) => void;
let deliverCb: Deliver | null = null;
const waiting: any[] = []; // recibos verificados antes de o jogo registrar a entrega
const pending: Record<string, (r: PurchaseResult) => void> = {};
const idOfSku = (sku: string) => Object.keys(SKUS).find(k => SKUS[k].sku === sku) || null;

/** Registra a função do jogo que entrega o item (idempotente por transactionId do lado do jogo). */
export function setDeliver(cb: Deliver): void {
  deliverCb = cb;
  while (waiting.length) { const rc = waiting.shift(); deliver(rc); finish(rc); }
}

function txsOf(rc: any): any[] {
  if (rc && rc.sourceReceipt && Array.isArray(rc.sourceReceipt.transactions)) return rc.sourceReceipt.transactions;
  if (rc && Array.isArray(rc.transactions)) return rc.transactions;
  return [];
}

function deliver(rc: any): void {
  for (const tx of txsOf(rc)) {
    const txId = String((tx && tx.transactionId) || '');
    for (const pr of (tx && tx.products) || []) {
      const sku = pr && pr.id, id = sku ? idOfSku(sku) : null;
      if (!id) continue;
      try { deliverCb!(id, txId ? txId : sku + ':' + String(tx.purchaseDate ? +new Date(tx.purchaseDate) : '')); } catch { /* nunca derrubar a loja por um erro do jogo */ }
      const cb = pending[sku]; if (cb) { delete pending[sku]; cb('ok'); }
    }
  }
}
function finish(rc: any): void { try { if (rc && typeof rc.finish === 'function') rc.finish(); } catch { /* a loja tenta de novo no próximo início */ } }

function onVerified(rc: any): void {
  if (!deliverCb) { waiting.push(rc); return; }
  deliver(rc); finish(rc);
}

/** Recibos já aprovados e ainda não finalizados (app fechado no meio da compra, PIX aprovado depois...). */
function flushApproved(): void {
  const C = w.CdvPurchase, s = store();
  if (!C || !s) return;
  const APPROVED = (C.TransactionState && C.TransactionState.APPROVED) || 'approved';
  for (const r of s.localReceipts || []) for (const tx of (r && r.transactions) || []) {
    if (tx && tx.state === APPROVED && typeof tx.verify === 'function') { try { tx.verify(); } catch { /* tenta de novo no próximo início */ } }
  }
}

/* ---------- Consentimento (UMP) ----------
 * Antes de iniciar o AdMob: pergunta ao Google se este usuário precisa de consentimento (LGPD/GDPR) e,
 * se precisar, mostra o formulário configurado no painel do AdMob (Privacidade e mensagens). */
let privOpts = ''; // privacyOptionsRequirementStatus do UMP (plugin >= 7.0.3): 'REQUIRED' = o jogo precisa oferecer "Revisar anúncios"
async function adConsent(): Promise<void> {
  const a = admob();
  if (!a || typeof a.requestConsentInfo !== 'function') return;
  try {
    const info = await a.requestConsentInfo();
    privOpts = (info && typeof info.privacyOptionsRequirementStatus === 'string') ? info.privacyOptionsRequirementStatus : '';
    if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && typeof a.showConsentForm === 'function') await a.showConsentForm();
  } catch { /* sem resposta do Google: o SDK do AdMob segue as regras padrão de anúncios não personalizados */ }
}

/** Tribunal 2026-12-23 (Lote N): "Revisar anúncios" só aparece quando o UMP exige opções de privacidade para esta pessoa
 * (privacyOptionsRequirementStatus = REQUIRED, devolvido pelo requestConsentInfo do início). No Brasil, sem mensagem do UMP, não aparece. */
export const adPrivacyRequired = (): boolean => adsLive() && privOpts === 'REQUIRED';

/** Ajustes > Privacidade > "Revisar anúncios": reabre as opções de privacidade do UMP (só no nativo com anúncios ligados).
 * Resolve false se o plugin não oferecer o formulário (aí o jogo avisa a pessoa). */
export async function adPrivacy(): Promise<boolean> {
  const a = admob();
  if (!adsLive() || !a) return false;
  try {
    if (typeof a.showPrivacyOptionsForm === 'function') { await a.showPrivacyOptionsForm(); return true; }
    if (typeof a.requestConsentInfo === 'function' && typeof a.showConsentForm === 'function') {
      const info = await a.requestConsentInfo();
      if (info && info.isConsentFormAvailable) { await a.showConsentForm(); return true; }
    }
  } catch { /* sem formulário agora */ }
  return false;
}

export async function initPlatform(): Promise<void> {
  if (adsLive() && !adsReady) {
    try {
      await adConsent();
      await admob().initialize({
        initializeForTesting: ADMOB.testing,
        maxAdContentRating: ADMOB.maxAdContentRating,
        tagForUnderAgeOfConsent: ADMOB.tagForUnderAgeOfConsent,
        tagForChildDirectedTreatment: ADMOB.tagForChildDirectedTreatment,
      });
      adsReady = true; preload(); preloadInter();
    } catch { adsReady = false; }
  }
  if (iapLive() && !iapReady) {
    try {
      const C = w.CdvPurchase, s = C.store;
      if (!iapWired) {
        iapWired = true;
        s.register(Object.values(SKUS).map(p => ({ id: p.sku, platform: C.Platform.GOOGLE_PLAY, type: p.consumable ? C.ProductType.CONSUMABLE : C.ProductType.NON_CONSUMABLE })));
        s.when().approved((tx: any) => tx.verify()).verified((rc: any) => onVerified(rc)).finished((tx: any) => {
          for (const pr of (tx && tx.products) || []) { const cb = pending[pr.id]; if (cb) { delete pending[pr.id]; cb('ok'); } }
        });
      }
      await s.initialize([C.Platform.GOOGLE_PLAY]);
      iapReady = true;
      flushApproved();
    } catch { iapReady = false; }
  }
}

let loaded = false;
// npa: anúncio não personalizado para todo mundo (público 13+; ECA Digital, Tribunal 2026-12-23)
async function preload() { try { await admob().prepareRewardVideoAd({ adId: ADMOB.rewardedId, isTesting: ADMOB.testing, npa: true }); loaded = true; } catch { loaded = false; } }

/** Mostra um vídeo recompensado de verdade. Resolve true só se a pessoa assistiu até ganhar a recompensa. */
export async function showRewarded(): Promise<boolean> {
  if (!adsLive() || !adsReady) return false;
  try {
    if (!loaded) await preload();
    if (!loaded) return false;
    loaded = false;
    const reward = await admob().showRewardVideoAd();
    preload();
    return !!reward;
  } catch { preload(); return false; }
}

/* ---------- Intersticial (anúncio entre partidas, modo Leve) ----------
 * Só no app nativo com anúncios ligados; na web/PWA nunca aparece. O jogo decide QUANDO (regras em game.js);
 * aqui só se mostra o que já estiver pré-carregado: sem anúncio pronto, resolve false na hora e o jogo segue. */
let interLoaded = false, interLoading = false;
async function preloadInter() {
  if (interLoaded || interLoading) return;
  interLoading = true;
  try { await admob().prepareInterstitial({ adId: ADMOB.interstitialId, isTesting: ADMOB.testing, npa: true }); interLoaded = true; } catch { interLoaded = false; }
  interLoading = false;
}

/** Mostra o intersticial já carregado. Resolve true se ele apareceu; false sem plugin, sem anúncio pronto ou com erro. */
export async function showInterstitial(): Promise<boolean> {
  if (!adsLive() || !adsReady || !interLoaded) return false;
  const a = admob(), hs: any[] = [];
  try {
    interLoaded = false;
    // espera a pessoa fechar o anúncio (ou ele falhar), com limite de 60 s para o jogo nunca ficar preso
    const closed = new Promise<void>(res => {
      const t = setTimeout(res, 60000), end = () => { clearTimeout(t); res(); };
      for (const ev of ['interstitialAdDismissed', 'interstitialAdFailedToShow']) {
        try { Promise.resolve(a.addListener(ev, end)).then((h: any) => hs.push(h), () => {}); } catch { /* sem eventos: vale o limite */ }
      }
    });
    await a.showInterstitial();
    await closed;
    return true;
  } catch { return false; }
  finally { for (const h of hs) { try { h && h.remove && h.remove(); } catch { /* nada */ } } preloadInter(); }
}

/** Preço local vindo da loja (ex.: "R$ 4,90"), ou null para usar o texto padrão do jogo. */
export function priceOf(id: string): string | null {
  if (!iapLive() || !iapReady || !SKUS[id]) return null;
  try { const p = store().get(SKUS[id].sku), o = p && p.getOffer(); return (o && o.pricingPhases && o.pricingPhases[0] && o.pricingPhases[0].price) || null; } catch { return null; }
}

/** Resultado só para a TELA: a entrega do item é sempre feita pelo `setDeliver`, mesmo depois do tempo de espera.
 *  'ok' = entregue; 'pendente' = a loja ainda não aprovou (o item chega sozinho se aprovar); 'falhou' = não concluída. */
export type PurchaseResult = 'ok' | 'pendente' | 'falhou';

/** Abre a compra na Google Play. */
export function purchase(id: string): Promise<PurchaseResult> {
  return new Promise(resolve => {
    if (!iapLive() || !iapReady || !SKUS[id]) { resolve('falhou'); return; }
    try {
      const sku = SKUS[id].sku, offer = store().get(sku) && store().get(sku).getOffer();
      if (!offer) { resolve('falhou'); return; }
      const t = setTimeout(() => { if (pending[sku]) { delete pending[sku]; resolve('pendente'); } }, IAP.timeoutMs);
      pending[sku] = r => { clearTimeout(t); resolve(r); };
      Promise.resolve(store().order(offer)).then((err: any) => { if (err && pending[sku]) { clearTimeout(t); delete pending[sku]; resolve('falhou'); } },
        () => { if (pending[sku]) { clearTimeout(t); delete pending[sku]; resolve('falhou'); } });
    } catch { resolve('falhou'); }
  });
}

/** Itens permanentes que a conta já possui (para "Restaurar compras"). */
export async function restore(): Promise<string[]> {
  if (!iapLive() || !iapReady) return [];
  try { await store().restorePurchases(); return Object.keys(SKUS).filter(id => !SKUS[id].consumable && store().owned(SKUS[id].sku)); } catch { return []; }
}

/* ---------- Botão Voltar do Android (@capacitor/app) ---------- */
/** Registra o tratamento do botão Voltar. Só tem efeito no app nativo com o plugin @capacitor/app. */
export function onBack(cb: () => void): void {
  const a = appPlugin();
  if (!isNative() || !a || typeof a.addListener !== 'function') return;
  try { a.addListener('backButton', () => cb()); } catch { /* sem plugin: o Android usa o Voltar padrão */ }
}
/** Fecha o app (só no nativo). */
export function exitApp(): void { const a = appPlugin(); try { if (isNative() && a && a.exitApp) a.exitApp(); } catch { /* nada */ } }
