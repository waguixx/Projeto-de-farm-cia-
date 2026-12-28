# Continuação do Desce Anzol

Leia nesta ordem: `CLAUDE.md`, `README.md`, a seção "Sentença (tribunal-juiz)" de `docs/auditoria/2026-12-23.md` e este arquivo.
As linhas citadas na sentença são do commit f4abb6e; os Lotes A e N deslocaram as linhas de `src/game.js`. Procure pelo nome da função.

## Situação
| Lote | Estado |
|---|---|
| T (agente testador-cego) | feito, 82e719a |
| A (bugs, textos, "Próximo mar") | feito, 2d2ed8d. Prints do aceite (320x568 e 390x780) não foram reconferidos pelo Diretor |
| N (guarda, `npa`, `server`, Licenças) | feito. `npm test` rc=0 em 1 rodada, `npm run perf` dentro do limite, gzip do dist 114.212 -> 117.022 bytes |
| Nome | aplicado em `ccr-b80a8ec4-sl5hg1` |
| B | versão de emergência aprovada pelo Wagner após duas rodadas. Veja [resultados e pendências](lote-b.md). |
| C | r2 arquivado após 2 rodadas. A câmera continua a do B. |
| D | Projeto e medidor internos sincronizados. AAB e atualização com save pendentes de SDK, assinatura e aparelho. |
| P | [Bento](bento.png) venceu 5/6 no cego, kit pronto 0/6. No Abismo a barba perde contraste. Gzip +1.150 bytes. |
| M | 5/6 no cego. Kit pronto 1/6 na escolha de pintura. Gzip +272 bytes. Rodada 2 restaura o cinza dos botões inativos. |
| 3D-T | Integrado. Gzip de 118.692 para 273.779 bytes (+151,5 KiB). No Chromium, 11 pares intercalados sem outros testes em paralelo, mediana da abertura +5,8 ms e heap 2D após coleta +5.236 bytes. A primeira medição com teste de desempenho simultâneo variou +52,8 ms. |
| 3D-A | Fechado em duas rodadas. 6/6 no cego final e zero indicação de kit pronto na nova arte. [Capturas e medição local](../prototipos/3d-real/LEIA-ME.md). Falta medir no celular. |

O `main` recebeu o PR #1 (até o Lote T). A e N estão só no branch `ccr-b80a8ec4-sl5hg1`.

## Nome (decisão tomada com CMO e Jurídico, a pedido do Wagner)
- Nome: "Desce Anzol". Título na Play: "Desce Anzol: Jogo de Pesca". appId: `com.lambarijogos.pesca`.
- Descrição curta: "Desvie na descida, fisgue os peixes valiosos do fundo e encare os chefões."
- Nunca usar a sequência "anzol de pesca" (já existe jogo com esse nome). "Fundão" foi descartado: é o nome da barragem de Mariana.
- Nome aplicado em: `index.html`, `public/manifest.webmanifest`, textos de compartilhar e Licenças em `src/game.js`, `docs/loja.md`, `docs/APK.md`, `docs/privacidade.html`, `capacitor.config.json`, imagens com o nome.
- NÃO trocar a chave do save, `pesca-arcade-v1`.
- Falta o Wagner conferir o nome na Play e no INPI.

## Câmera

Medimos 200 lançamentos em cada combinação de tela, mar e carretilha. Nenhum dos 24 tempos de aviso p5 piorou, mas o p99 da variação de velocidade da câmera subiu em 12 de 12 combinações com o fator 0,69 e 11 de 12 com 0,66. O maior p99 foi de 1,11 para 9,56 unidades por quadro². O teste usa a segunda diferença de camY com passo de 1/60 s, incluindo viradas, pausas e choques. A subida rápida continua para v1.1. Com a câmera mantida, o p5 ficou de 0,50 a 0,68 s na carretilha 6 e de 0,28 a 0,42 s na 12.

## Arquivos desta pasta
- `lote-c-camera-r2.patch`: câmera do Lote C, arquivada após o teste.
- `shots-fix.mjs`: prints determinísticos (`node shots-fix.mjs <dist> <saida>`); confira os caminhos de import antes de usar.
- `sentenca-3d.md` e `sentenca-lote4.md`: sentenças anteriores que a de 2026-12-23 cita.
- O protótipo 3D está em `docs/prototipos/3d-real/`; a base dele é abd309c.
