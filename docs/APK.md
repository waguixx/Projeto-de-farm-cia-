# Transformar em APK (Android) com anúncios e compras

O jogo já está preparado: `capacitor.config.json` aponta para `dist/` e todo o código de
anúncios e compras está em `src/platform.ts`, desligado por padrão (modo teste).

> Importante: os caminhos nativos de AdMob e Play Billing foram escritos seguindo a documentação
> dos plugins, mas **não foram testados em aparelho**, porque isso exige as suas contas.
> Trate o primeiro teste no celular como parte da integração.

## 1. Sincronizar o projeto Android

O projeto `android/` usa Capacitor 9, Node 24+, JDK 21 e Android SDK 37. As versões estão fixadas no package.json e no lockfile.

```bash
npm ci
npm run android:sync:teste
npm run android:open
```

O build interno usa o ID de teste no manifesto. Inclui **Medir 60 s** e **Copiar código**. O código traz FPS, p95 em ms, guarda, GPU, modo e a profundidade dos primeiros dez lances da sessão. Os dados ficam no aparelho. A medição para se o jogo sair de primeiro plano. O `dist/` de publicação continua sem medidor.

`npm run android:sync` começa pelo `npm run release:check` e **para** se algo ainda estiver em modo teste
(veja a seção 6). Para um build interno de teste no seu celular, use `npm run android:sync:teste`
(mesma coisa, mas a trava só avisa).

No Android Studio: **Build > Generate Signed App Bundle / APK**. Para a Play Store, gere um
**AAB** assinado. Guarde bem o arquivo da chave (keystore) e a senha: sem eles não dá para atualizar o app.

O Desce Anzol usa o `appId` `com.lambarijogos.pesca` em `capacitor.config.json`. Mantenha esse identificador em todas as atualizações.

Ícone: na ficha da loja use `docs/loja/play-store-512.png` (512x512, quadrado: a Play Store arredonda os cantos
sozinha) e o gráfico de recursos `docs/loja/destaque-1024x500.jpg`. No Android Studio, **New > Image Asset** com
`public/icons/maskable-512.png` para o ícone adaptativo do app. Todos saem de `npm run build && npm run icons`.
Textos da ficha, capturas e classificação: `docs/loja.md`.

### Versão a cada envio (versionCode / versionName)

A Play Console recusa um AAB com `versionCode` igual ou menor que o último enviado. Antes de **cada** envio:

1. Suba a versão em `package.json` (`"version"`) e em `src/game.js` (`APP_VERSION`, aparece em Ajustes). Os dois iguais.
2. Em `android/app/build.gradle`, dentro de `defaultConfig`, ponha o mesmo `versionName` e um `versionCode` maior.
   Esquema sugerido: `MAJOR*10000 + MINOR*100 + PATCH`.
   ```gradle
   versionCode 20000      // 2.0.0  (2.0.1 = 20001, 2.1.0 = 20100)
   versionName "2.0.0"
   ```
3. `npm run android:sync` (roda o `npm run release:check` antes) e gere o AAB assinado.

(O script que copia a versão do `package.json` para o gradle sozinho ficou para a v1.1, porque a pasta `android/`
só existe depois do `android:init`.)

## 2. Anúncios recompensados (AdMob)

1. Crie a conta em admob.google.com, cadastre o app e crie um bloco **Premiado** e um bloco **Intersticial** (anúncio entre partidas, modo Leve).
2. Em `android/app/src/main/AndroidManifest.xml`, dentro de `<application>`:
   ```xml
   <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-XXXXXXXX~YYYYYYYY"/>
   ```
3. Em `src/platform.ts`:
   - `ADMOB.rewardedId`: o ID do seu bloco premiado (hoje é o ID de teste do Google, `ca-app-pub-3940256099942544/...`);
   - `ADMOB.interstitialId`: o ID do seu bloco intersticial (hoje é o ID de teste do Google, `ca-app-pub-3940256099942544/1033173712`);
   - `LIVE.ads = true`;
   - deixe `ADMOB.testing = true` enquanto testa e mude para `false` só na versão que vai para a loja.
   - `ADMOB.maxAdContentRating` está em `'General'` (classificação G, a mais conservadora), com
     `tagForUnderAgeOfConsent` e `tagForChildDirectedTreatment` em `false`. São **provisórios**: confirme
     depois de decidir o público-alvo na Play Console (seção 4).
4. **Consentimento (UMP/LGPD/GDPR):** o código já chama `requestConsentInfo()` e, se o Google disser que é
   preciso, `showConsentForm()`, **antes** de `initialize` e de carregar o primeiro vídeo (`initPlatform` em
   `src/platform.ts`). Falta só criar a mensagem no painel do AdMob: **Privacidade e mensagens > GDPR**
   (e a de estados dos EUA, se quiser), ligada ao app. Sem a mensagem criada, o formulário não aparece.
5. `npm run android:sync:teste` e teste no celular: tela de consentimento (use uma VPN/aparelho na Europa
   ou um ID de dispositivo de teste do UMP), baú, dobrar a pescaria, salvar a linha e item grátis.

Enquanto `LIVE.ads` for `false` (ou na versão web), o jogo mostra o anúncio de teste de 3 segundos.

## 3. Compras (Google Play Billing)

1. Na Play Console, crie o app, envie um AAB para **teste interno** (a loja só libera produtos depois disso).
2. Em **Monetização > Produtos > Produtos no app**, crie os produtos com exatamente estes IDs:

   | ID na Play Console | Item no jogo | Tipo |
   |---|---|---|
   | `moedas_punhado` | Punhado de moedas | consumível |
   | `moedas_balde` | Balde de moedas | consumível |
   | `moedas_bau` | Baú de moedas | consumível |
   | `cofrinho` | Cofrinho | consumível |
   | `passe_mensal` | Passe premium do mês | consumível |
   | `oferta_inicial` | Oferta inicial | permanente |
   | `sem_anuncios` | Sem anúncios | permanente |
   | `peixes_em_dobro` | Peixes em dobro | permanente |

   Para mudar os IDs, edite a tabela `SKUS` em `src/platform.ts`.
3. Em `src/platform.ts`, mude `LIVE.iap = true` e rode `npm run android:sync`.
4. Cadastre seu e-mail como **testador de licença** na Play Console para comprar sem ser cobrado.

Com `LIVE.iap = true`, o botão de preço abre a compra da Google Play; os itens permanentes voltam
em **Ajustes > Restaurar compras**. O aviso "Modo teste" some sozinho.

### Como a entrega funciona (já pronto no código)

- A entrega acontece em `src/platform.ts`, no `verified` do recibo e **antes** do `finish()`, pela função
  que o jogo registra com `setDeliver` (`deliverPurchase` em `src/game.js`). Não depende da tela de compra
  estar aberta: vale para compra aprovada depois da espera, para PIX/boleto aprovados mais tarde e para os
  recibos aprovados que ficaram sem finalizar (o app procura esses recibos ao abrir, logo depois de `initialize`).
- **Nunca entrega duas vezes:** cada `transactionId` entregue vai para `S.txDone` no save (as 50 últimas).
  A Oferta inicial, que é permanente, também não paga as moedas de novo se já estiver ativa.
- A tela espera a loja por até 120 s (`IAP.timeoutMs`). Passou disso, o jogo avisa **"Compra pendente: se o
  pagamento for aprovado, o item chega sozinho"**. Cancelada ou com erro: **"Compra não concluída"**.
- Os preços dos botões vêm da loja (`priceOf`, na moeda e no valor do país); sem resposta da loja,
  aparecem os valores padrão do jogo.
- No app nativo sem a loja ligada (`LIVE.iap` falso ou plugin ausente), a loja mostra
  "Loja indisponível no momento" e não existe compra de teste. A compra de teste só existe na PWA.
- "Restaurar compras" liga de novo Sem anúncios, Peixes em dobro e a Oferta inicial (sem repetir as moedas).
  O Passe premium é consumível e não é restaurável (o texto da compra precisa dizer isso, Lote 6).
- **Validação de compra**: hoje a compra é confirmada só no aparelho (`tx.verify()` sem servidor). Para um
  jogo offline pequeno isso é aceitável, mas pode ser burlado em aparelho com root. Se a receita crescer,
  configure `store.validator` com um servidor de validação.

### O que testar no aparelho (com testador de licença)

Compra aprovada na hora; compra com "cartão de teste, recusa"; compra pendente (o teste da Play tem
"aprova depois"/"recusa depois"): o jogo diz "Compra pendente" e o item chega sozinho quando aprovar;
fechar o app no meio da compra e abrir de novo (o item chega uma vez); "Restaurar compras" num aparelho limpo.

## 4. Exigências da Play Store

- **Política de privacidade**: obrigatória para app com anúncios. O rascunho está em `docs/privacidade.html`: troque
  os marcadores (`[EMAIL DO WAGNER]`, `[NOME DO RESPONSÁVEL]`, `[DATA DE PUBLICAÇÃO]`, público-alvo), publique a página
  e coloque o endereço na ficha da loja e em `PRIVACY_URL` (em `src/game.js`). Com ele preenchido, Ajustes > Privacidade
  mostra "Política de privacidade"; "Revisar anúncios" (formulário do UMP) aparece sozinho quando os anúncios reais
  estão ligados e o UMP pede opções de privacidade (`privacyOptionsRequirementStatus` = `REQUIRED`); os anúncios saem sempre
  não personalizados (`npa: true`); "Apagar meu progresso" (duas confirmações) já aparece sempre.
- **Classificação indicativa** e **Segurança dos dados**: respostas prontas em `docs/loja.md` (seção 3) e
  `docs/data-safety.md` (o AdMob coleta ID de publicidade, IP/local aproximado e interações com anúncios).
- **Público-alvo**: se marcar crianças, as regras de anúncios ficam bem mais rígidas. O mais simples é 13+.
- **Consentimento (LGPD/GDPR)**: o código do UMP já está feito e roda antes de `initialize` (seção 2, passo 4);
  falta só criar a mensagem no painel do AdMob e testar no aparelho.

## 5. Botão Voltar do Android

O `@capacitor/app` entra no `npm run android:init`. Em `src/platform.ts`, `onBack()` registra o botão;
o jogo fecha o resultado, depois o painel aberto, depois pausa a pescaria e, parado no barco sem nada
aberto, fecha o app. Na PWA não muda nada.

## 6. Ligar o LIVE (lista exata) e a trava de release

`npm run release:check` (chamado no início do `npm run android:sync`) **recusa o build** enquanto houver:

| Pendência | Onde mudar |
|---|---|
| `LIVE.ads` ou `LIVE.iap` em `false` | `src/platform.ts` |
| `ADMOB.testing` em `true` | `src/platform.ts` |
| `ADMOB.rewardedId` com o ID de teste do Google (`ca-app-pub-3940256099942544...`) | `src/platform.ts` |
| `ADMOB.interstitialId` com o ID de teste do Google (`ca-app-pub-3940256099942544...`) | `src/platform.ts` |
| `PRIVACY_URL` vazio | `src/game.js` (endereço da política publicada) |
| `appId` ausente ou provisório | `capacitor.config.json` |

O identificador do AdMob no manifesto e o targetSdk também são verificados. Ainda faltam produtos
criados na Play Console com os IDs da tabela `SKUS` (seção 3), mensagem de consentimento no AdMob e
público-alvo/`maxAdContentRating` confirmados. Para builds internos: `npm run android:sync:teste`
(ou `node tools/release-check.mjs --allow-test`), que só avisa.
- Contas pessoais novas na Play Console precisam de teste fechado com 12 testadores por 14 dias antes de publicar.
