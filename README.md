# Desce Anzol

Jogo de pesca para celular em português do Brasil. Abre em 2D e ativa a cena 3D ao tocar em **Jogar**. O leme abre **Ajustes**, onde é possível desligar o **Modo 3D**. O desenho 3D exige WebGL 2. Se a placa perder o contexto, o lance continua em 2D. Uma nova tentativa pode ser feita em Ajustes.

O jogo funciona como PWA e tem projeto Android em [android/](android/). Veja [o guia de teste](docs/APK.md) e [o funcionamento da cena](docs/prototipos/3d-real/LEIA-ME.md).

O jogo original (um único `index.html`) está preservado em `legacy/index.html`.
Os saves antigos continuam funcionando: a chave do `localStorage` é a mesma (`pesca-arcade-v1`).

## Jogar agora

- **Sem instalar nada:** abra `dist/index.html` no navegador. É um arquivo único, funciona até por `file://`.
- **Desenvolvimento:** `npm install` e `npm run dev` (abre em http://localhost:5173).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | confere os tipos e gera `dist/` |
| `npm test` | testes de save, relógio, telas, PWA offline, `file://`, projeção e recuperação do 3D |
| `npm run shots` | prints em 390x780 de cada mar, menu e situação + erros de console + desempenho |
| `npm run sim` | robô jogador que mede o ritmo da economia (`-- --inter=7,5` liga o anúncio entre partidas e mede anúncios/h, % do tempo e adiamento) |
| `npm run perf` | gradientes e KB alocados por quadro no Abismo com 6 barcos (reprova acima de 30 gradientes ou 40 KB); ms de script com CPU 1x e 4x só como relatório |
| `npm run icons` | gera de novo os ícones do PWA, a `public/og-image.jpg` (prévia do link) e as imagens da loja em `docs/loja/` (rode `npm run build` antes e depois) |
| `npm run release:check` | trava de release: falha se `LIVE`, `ADMOB.testing`, IDs de teste do AdMob (premiado e intersticial), `PRIVACY_URL` ou `appId` ainda forem de teste (`--allow-test` só avisa); sem o `server` fixo (`https://localhost`) em `capacitor.config.json` falha sempre, porque o save do APK depende dele |

Os scripts de teste usam Playwright (`npm i -D playwright && npx playwright install chromium`, se ainda não tiver).

## Publicar de graça

O conteúdo de `dist/` é tudo o que precisa ir para o ar: `index.html`, `manifest.webmanifest`, `sw.js`, `og-image.jpg` e `icons/`.

### Netlify (mais simples)

1. Entre em https://app.netlify.com/drop.
2. Arraste a pasta `dist` para a página. Em segundos sai um endereço `https://nome.netlify.app`.
3. Em **Site configuration > Change site name**, escolha o nome.

Para atualizar sozinho a cada commit: **Add new site > Import an existing project** e escolha o repositório
(deixe **Base directory** vazio). O `netlify.toml` já tem o comando de build e a pasta.

### GitHub Pages

Este repositório agora é só do jogo (o código da farmácia foi removido; continua no histórico do git).

1. Copie `docs/github-pages.yml` para `.github/workflows/pages.yml`.
2. Em **Settings > Pages**, escolha **Source: GitHub Actions**.
3. A cada push na `main` o jogo é publicado em `https://seu-usuario.github.io/<nome-do-repositorio>/`.

Sem Actions: envie só o conteúdo de `dist/` para a raiz de um repositório e, em **Settings > Pages**,
escolha **Deploy from a branch**.

### Depois de publicar

- Coloque o endereço do jogo em `GAME_URL` (em `src/game.js`): ele passa a aparecer nas imagens e textos compartilhados
  e vai como link no compartilhamento do celular.
- No `index.html`, troque o comentário `og:image/og:url` pelas metatags com o endereço absoluto
  (`https://SEU-ENDERECO/og-image.jpg`), para o link ter prévia com imagem no WhatsApp.
- Política de privacidade: preencha os marcadores de `docs/privacidade.html`, copie para `public/privacidade.html`
  (vai junto no `dist/`) e coloque o endereço em `PRIVACY_URL` (em `src/game.js`).
- Ficha da loja, textos de divulgação e a lista do que falta: `docs/loja.md`.
- Abra o endereço no Chrome do celular: aparece **Instalar app** no menu, e também em **Ajustes** dentro do jogo.
- O PWA só instala em `https`. Netlify e GitHub Pages já são `https`.

## APK, anúncios e compras

Veja `docs/APK.md`. Anúncios e compras estão em **modo teste** até você configurar as contas.
O código de entrega das compras (idempotente, inclusive compra aprovada depois da espera), preços da loja,
consentimento UMP, botão Voltar e a trava `npm run release:check` já estão prontos; o que falta ligar está
na lista da seção 6 do `docs/APK.md`.

## Estrutura

```
legacy/index.html      jogo original, intocado
index.html             página do jogo (HUD, menus, telas)
src/game.js            jogo: dados, regras, desenho, menus
src/save.ts            save validado, cópia de segurança, relógio
src/water.ts           água em shader WebGL
src/r3d.ts             cena e câmera 3D
src/r3d-models.ts      geometria dos animais, barco, pescador e cenário
src/r3d-shaders.ts     iluminação, atmosfera e movimento
src/teste-fps.ts       medição somente no build interno
src/audio.ts           música por mar e efeitos (Web Audio)
src/share.ts           imagem de recorde e compartilhamento
src/platform.ts        AdMob (com UMP), Play Billing e botão Voltar (modo teste por padrão)
public/                manifest, service worker, ícones
tools/                 prints, robô de economia, testes
shots/                 prints finais
dist/                  build pronto para publicar
```

`src/game.js` continua em JavaScript, sem checagem de tipos: é o código original reorganizado em módulo.
Os módulos novos são TypeScript em modo estrito.

## Ritmo da economia

Os dados do Lote B estão no [relatório de testes](docs/continuacao/lote-b.md). A versão de emergência aprovada pelo Wagner
protege os primeiros 60% da descida e os peixes pequenos só mordem depois do chefão anunciado no sonar.

### Histórico anterior ao Lote B

`tools/sim.mjs` joga o jogo de verdade (mesmo código de colisão, geração de peixes e loja) com o tempo
acelerado. Dia 1: 60 min seguidos. Dias seguintes: 3 sessões de 8 min com renda offline, baú e bônus diário.
Mediana de 5 partidas por perfil (Lote 6), sem evento semanal ativo. O robô tem ruído de ±1,5 min por partida
no Mar, então diferenças menores que isso não querem dizer nada.

| Perfil de jogador | Mar | Gelo | Abismo | 2ª volta após aposentar (Gelo) |
|---|---|---|---|---|
| Casual | 15 min | 53 min | dia 4 | 13 min |
| Médio | 15 min | 51 min | dia 4 | 11 min |
| Bom | 12 min | 48 min | dia 4 | 12 min |
| Médio vendo anúncios | 16 min | 49 min | dia 4 | 12 min |

Metas: Mar em 12–15 min, Gelo em 45–60 min, Abismo em vários dias (não antes do dia 3).
Passe: o casual com 1 sessão por dia chega ao nível 10 no dia 15 (meta: dia 14–24). Meta da semana: dia 4–5.
Anúncio entre partidas (modo Leve, `--inter=7,5`, médio, 5 partidas, 14 dias): 5,96 por hora no total (cerca de 7/h nas sessões de 8 min do dia 2 em diante), 2,5% do tempo em anúncio, adiamento médio de 0,4 lançamento e nenhum no dia 1 (Mar e Gelo sem atraso).

O que mudou em relação ao original, e por quê:

- **Mar: 3.000 → 12.500 moedas.** No original o robô liberava o Mar em 3 min.
- **Gelo: 450.000 → 500.000.** Com o custo antigo o Gelo só saía no segundo dia. O Lote 6 subiu de 280 mil para 400 mil
  porque o Rio ficou mais rápido (abaixo) e o Gelo do médio caía para 40 min. Com o mergulho automático (2026-12-22) o lance
  ficou ~13 s mais curto e o Gelo foi a 500 mil (robô: casual 49 min, médio 48 min).
- **Renda offline: 100% → 35% (por até 4 h).** Era ela que liberava tudo: o Abismo saía no dia 3 quase sem jogar.
- **Pérolas: raiz quadrada → potência 0,42.** A fórmula antiga dava +2100% no primeiro prestígio; agora fica perto de +200% aposentando por volta do dia 8.
- **Aposentar cedo não compensa** (1 ou 2 pérolas logo ao liberar o Gelo): o jogo agora avisa isso na tela.
- **Passe e meta da semana (Lote 6):** o passe conta pontos (missão +3, bônus diário +2, chefão +1; 16 pontos por nível)
  e a meta da semana conta 12 missões. Antes os dois contavam peixes, e o passe pagava ~7 mil moedas no Rio.
- **Peixes do Rio valem 1,55x (Lote 6, `RIO_VM`)** para repor essas moedas. Baú, pacotes e prêmios continuam presos aos valores originais.
- **Vara com curva mais suave no Rio (Lote 6):** cresce 1,45x por nível até o nível 12 (210 m, o chefão do Rio) e 1,6x depois.

Limites da simulação: o robô joga de forma mais regular que uma pessoa, segue sempre a mesma regra de compra
(compra o mais barato e para de gastar perto da meta do próximo mar). Ao fisgar o segundo peixe na descida, a vara sobe imediatamente. As vagas restantes continuam disponíveis na subida.
O aprendiz tenta desviar até 45% da profundidade da vara e o esperto até 70%. O robô inclui 3 s para ler o resultado
além da pausa de cada perfil. O calendário começa em uma segunda-feira e avança a cada dia simulado.
Duelos medidos à parte com `npm run sim -- --chefes`.

## Onde mexer nos números

Tudo em `src/game.js`:

- `SCENES`: custo e multiplicador de cada mar, peixes e chefões. `NOVOS`: peixes adicionados.
- `UPS`: preço e crescimento de cada melhoria.
- `ECO`: renda offline (35% por até 4 h) e fórmula das pérolas.
- `EVENTS`, `ACH`, `ITEMS`: eventos semanais, conquistas e itens. `PASS_XP`: pontos do passe; `RIO_VM`: valor dos peixes do Rio.
- Em `src/save.ts`: `PASS_STEP` (pontos por nível do passe) e `WEEK_GOAL` (missões da meta da semana).

Depois de mexer, rode `npm run build && npm run sim` para ver o efeito no ritmo. Opções do robô: `--perfil=casual|aprendiz|esperto|medio|bom|passivo|mergulhador`,
`--seeds=5`, `--sessoes=1 --dia1=15 --dias=30` (jogador de 1 sessão por dia, para o passe), `--custos=mar,gelo,abismo` e `--achs`.
