# Cena 3D do Desce Anzol

O jogo traz a cena em `src/r3d.ts`, os modelos em `src/r3d-models.ts` e a luz em `src/r3d-shaders.ts`. Os arquivos de patch abaixo são históricos e só se aplicam à base antiga.

## Uso atual

- **Jogar** inicia o 3D. Quem já escolheu gráficos leves continua em 2D. O leme abre **Ajustes → Modo 3D**.
- A simulação, as colisões, o save e o toque são os mesmos nos dois modos. O plano de pesca ocupa as mesmas coordenadas na projeção em perspectiva. A interface permanece em Canvas.
- O Vite empacota o módulo como texto no próprio HTML. O jogo o importa localmente sob demanda. O gerador exclusivo do módulo impede que o sorteio de identificadores gráficos mude a pescaria.
- Na perda do contexto, o jogo libera a cena, mantém o lance em 2D e registra localmente a GPU e a versão em `pesca-gpu-3d`. A escolha do jogador fica em `cfg.r3d`. Por orientação do Wagner, o 3D prioriza imagem e não troca o modo por queda de FPS. A guarda do 2D continua ativa.
- `node tools/test-r3d.mjs` verifica a transição, os quatro mares, a projeção, a escolha de modo e a recuperação. `npm run perf` continua medindo o caminho 2D. Para medir 60 segundos no celular, use `npm run android:sync:teste`. O dado de 60 FPS citado abaixo é do protótipo.

## Arte atual

Capturas do jogo em cenários de teste, com a mesma semente nas duas versões. A tela tem 390 × 780 pixels CSS e escala 2.

| Rio | Abismo |
|---|---|
| ![Bento no Rio](rio.png) | ![Peixes no Abismo](abismo.png) |

O primeiro teste cego preferiu a nova arte em 6/6 pares e indicou aparência de kit em 1/6. Na segunda rodada foram 6/6 e 0/6. Ainda vale observar a distância entre um peixe pequeno e a ponta do anzol na subida, a leitura das bolinhas de capacidade e a marca de profundidade atrás do saldo.

### Comparação de desenho

Use `node tools/perf-r3d.mjs <dist do 3D-T> <dist atual>`. O teste alterna as versões em ordem ABBA no Chromium, com a mesma semente e cinco cenas. Desconta três quadros de aquecimento por cena e lê um pixel ao fim de cada desenho para incluir a espera pela GPU. Foram 50 quadros medidos por versão, em SwiftShader. O tempo mediano mede o custo neste ambiente com renderização por software. O FPS real exige teste no celular.

| Rodada | Base 3D-T | Arte 3D-A | Mediana do envio na versão nova |
|---|---:|---:|---:|
| 1 | 146,6 ms | 204,2 ms | 0,8 ms |
| 2 | 146,9 ms | 128,0 ms | 0,8 ms |

Na rodada final a cena usa antialias e escala de até 1,6 pixel por pixel CSS. A água difusa é calculada a 72% da largura e altura em CSS, enquanto a interface continua com até 2 pixels por pixel CSS. O protótipo original usava 1,5 e 55%. A escala da cena é fixa, sem ajuste por FPS. As medianas passaram de 18 para 21 chamadas de desenho e de 8.752 para 11.704 triângulos.

## Protótipo original

O Wagner aprovou o visual deste protótipo no celular dele em 2026-12-23. No print, a tela mostrava "FPS agora: 60", com a guarda sem disparar, antialias ligado e DPR automático.

O código vive no branch local `prototipo-3d-real`, que não foi enviado ao GitHub. Os patches desta pasta guardam o protótipo para ele não se perder:

- `0001-*.patch`: protótipo 3D atrás da chave `?r3d=1` (src/r3d.ts, r3d-models.ts, r3d-shaders.ts, r3d-guard.ts);
- `0002-*.patch`: painel de teste de FPS do Lote 0 (src/teste-fps.ts, `npm run build:teste-fps`).

Base dos patches: commit `abd309c`.

Para recriar:

    git checkout -b prototipo-3d-real abd309c
    git am docs/prototipos/3d-real/*.patch
