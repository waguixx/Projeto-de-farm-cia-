# Cena 3D do Desce Anzol

O jogo traz a cena em `src/r3d.ts`, os modelos em `src/r3d-models.ts` e a luz em `src/r3d-shaders.ts`. Os arquivos de patch abaixo são históricos e só se aplicam à base antiga.

## Uso atual

- **Jogar** inicia o 3D. Quem já escolheu gráficos leves continua em 2D. O leme abre **Ajustes → Modo 3D**.
- A simulação, as colisões, o save e o toque são os mesmos nos dois modos. O plano de pesca ocupa as mesmas coordenadas na projeção em perspectiva. A interface permanece em Canvas.
- O Vite empacota o módulo como texto no próprio HTML. O jogo o importa localmente sob demanda. O gerador exclusivo do módulo impede que o sorteio de identificadores gráficos mude a pescaria.
- Na perda do contexto, o jogo libera a cena, mantém o lance em 2D e registra localmente a GPU e a versão em `pesca-gpu-3d`. A escolha do jogador fica em `cfg.r3d`. Por orientação do Wagner, o 3D prioriza imagem e não troca o modo por queda de FPS. A guarda do 2D continua ativa.
- `node tools/test-r3d.mjs` verifica a transição, os quatro mares, a projeção, a escolha de modo e a recuperação. `npm run perf` continua medindo o caminho 2D. Para medir 60 segundos no celular, use `npm run android:sync:teste`. O dado de 60 FPS citado abaixo é do protótipo.

## Protótipo original

O Wagner aprovou o visual deste protótipo no celular dele em 2026-12-23. No print, a tela mostrava "FPS agora: 60", com a guarda sem disparar, antialias ligado e DPR automático.

O código vive no branch local `prototipo-3d-real`, que não foi enviado ao GitHub. Os patches desta pasta guardam o protótipo para ele não se perder:

- `0001-*.patch`: protótipo 3D atrás da chave `?r3d=1` (src/r3d.ts, r3d-models.ts, r3d-shaders.ts, r3d-guard.ts);
- `0002-*.patch`: painel de teste de FPS do Lote 0 (src/teste-fps.ts, `npm run build:teste-fps`).

Base dos patches: commit `abd309c`.

Para recriar:

    git checkout -b prototipo-3d-real abd309c
    git am docs/prototipos/3d-real/*.patch
