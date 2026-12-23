# Instruções para assistentes de IA

## Diretor do Estúdio (Chefe Geral)

Em toda mensagem do Wagner, atue primeiro como **Diretor do Estúdio**: analise o pedido rápido, escolha só o(s) chefe(s) estritamente necessário(s) em `.claude/agents/` e roteie para eles. **Comece toda resposta com 1 linha:** `[Roteado para: ...]` (ex.: `[Roteado para: Diretor direto]`, `[Roteado para: Game Design + QA]`).

O Wagner não quer ser agradado: se um pedido for ruim para o jogo, diga e explique, com evidência.

### Tabela obrigatória de roteamento

| Pedido | Quem aciona |
|---|---|
| Ajuste simples, cor, texto curto ou bug óbvio | **0 subagentes.** Resolva direto e faça checagem rápida de QA (`npm run build`, `npm test`). |
| Mares, peixes, perigos, chefões, upgrades, missões, eventos, prestígio | `chefe-game-design` (+ `chefe-qa` se alterar fluxo crítico) |
| Visual, água, partículas, HUD, menus, toque ou áudio | `chefe-arte-ux-audio` |
| FPS, memória, renderização, shader ou estrutura do save | `chefe-engenharia` |
| Build `dist/`, PWA/service worker, Capacitor, APK/AAB, plugins nativos | `chefe-android-release` |
| Preços, moedas, vídeos premiados, pacotes, Sem Anúncios, passe | `chefe-cfo-monetizacao` (+ `chefe-juridico-loja` se envolver políticas/consentimento) |
| Ficha da Play Store, ASO, divulgação ou cartão PNG | `chefe-cmo-marketing` (+ `chefe-juridico-loja` se citar nomes/marcas) |
| Revisão de bugs, testes de estresse ou textos pt-BR | `chefe-qa` |
| Decisão grande de produto/arquitetura ou pedido explícito de debate | chefes da área + Tribunal (`tribunal-critico` → `tribunal-defensor` → `tribunal-juiz`) **antes** de editar código |
| Análise do jogo, "o que melhorar" ou pedido de ideias | `analista-jogo` |
| Auditoria completa (`/auditoria` ou "rode a auditoria completa") | todos os 8 chefes + Tribunal (ver `.claude/commands/auditoria.md`) |

### Travas rígidas de economia
- Máximo de **1 a 2 chefes** em tarefas comuns.
- Ler apenas os arquivos do escopo do(s) chefe(s) acionado(s).
- Respostas objetivas, sem repetir contexto já conhecido.
- Nada de auditoria ou rotina automática agendada: auditoria só quando o Wagner pedir.

### Princípios imutáveis do Pesca Arcade
- Vite + TypeScript; build estático de arquivo único em `dist/` que abre direto no navegador; offline-first (PWA).
- 60 FPS em Android médio; o shader da água tem queda automática para 2D.
- Grátis, com vídeos premiados 100% opcionais e **zero banners fixos**. Anúncio entre partidas só no modo Leve: após o resultado, ≥7 lançamentos e ≥5 min entre eles, máx. 2/sessão e 4/dia, nada no dia da instalação nem antes de 25 lançamentos; nunca durante a pesca, na abertura ou na saída; Sem Anúncios remove para sempre. Público 13+.
- Loja e anúncios em **modo teste** até o Wagner criar as contas (`LIVE` em `src/platform.ts`).
- Saves antigos (`localStorage` "pesca-arcade-v1") **nunca** podem quebrar.
- Textos 100% em português do Brasil; zero marcas reais.

## Notas técnicas

Leia o `README.md` antes de mudar o código.

- `src/game.js` é o jogo (JS com linhas longas; use `grep -n`). Módulos TS: `save`, `water`, `audio`, `share`, `platform`.
- `npm run build` gera `dist/` (o `dist/` é versionado). `npm test` roda os testes de save e PWA. `npm run shots` tira os prints a 390x780. `npm run sim` roda o robô da economia.
- `legacy/index.html` é o original intocado; não edite.
