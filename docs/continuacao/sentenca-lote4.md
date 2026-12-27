# SENTENÇA: Tribunal 2026-12-23 (2ª sessão), Lote 4
Código conferido: vinheta depois dos perigos (game.js:1186-1196), halo único (:686), TOQUE (:1251), cardume de ambiente (:1058-1074), botões só no idle (:1461-1463). O r3d.ts não está nesta árvore.

## Vereditos
- A = FAZER AGORA, reduzida. O dano é o tempo de aviso: o perigo nasce em x de 40 a W−40 e a tela rola (:301).
- B = FAZER AGORA depois do 4a, só 2 mudanças.
- C = REJEITADO como lote. O Lote 0 segue esperando o Wagner e não bloqueia nada.
- Ordem: 4a-1, depois 4a-2, depois 4b. Um commit por item, para permitir revert parcial.

## LOTE 4a-1: bugs objetivos
≤½ dia, 1 rodada, sem cego, só src/game.js.
- **Entra:**
  - (a) 2º laço que desenha os perigos depois da vinheta (:1196); os peixes ficam no laço atual.
  - (b) `ol` do SHARK[1] (:771) = 255,70,70, o vermelho de perigo de :686. Rosa não, porque a colossal é rosa.
  - (c) #gift, #desafio e #cfgbtn com visibility:hidden em startCast (:331) e de volta em :339. O #coinbtn fica.
  - (d) :1251 com alpha `.85+Math.sin(G.rt*4)*.15`.
- **Proibido:** mexer na vinheta, na ordem de R() em genEnts ou no esmaecimento (:1185); filter/shadowBlur; canvas novo.
- **Aceite:**
  - contorno do tubarão ≥3:1 sobre #010008 (hoje ≈1,1:1);
  - npm test verde;
  - gzip ≤ +1 KB;
  - shots do idle iguais ao HEAD.
- **Reprovou:** 1 correção. Reprovou de novo: revert só do item que falhou.

## LOTE 4a-2: tempo de aviso
≤1 dia, ≤2 rodadas.
- **Primeiro passo:** robô em tools/ (passo update(1/60) como em tools/perf.mjs:32, via __pesca :1551) mede o baseline com HEAD + 4a-1.
- **Entra:**
  - antecipação de câmera em :568: soma v/8 ao alvo, com sinal, limitada a ±0,1·H;
  - painel de :1257 compacto na subida;
  - só na rodada 2: subida em 0,69·H.
- **t_aviso:**
  - começa no 1º quadro com o círculo do perigo inteiro na tela, fora dos retângulos do #hud e do painel e com escuridão <50%;
  - termina no anel r0+15 (:554);
  - só contam perigos que acertariam um anzol parado; encontros já dentro do anel no início da fase são contados à parte.
- **Matriz:** 200 subidas e 200 mergulhos por configuração, semente fixa. Carretilha 0/6/12 × 390×780 e 360×640 × Rio e Abismo × subida e mergulho = 24 configurações.
- **Aceite:**
  - p5 ≥0,8 s em 390×780 e ≥0,7 s em 360×640 nas 24 configurações;
  - nenhuma configuração pior que o baseline;
  - npm test verde; gzip ≤ +1 KB.
  - Uso p5 e não mínimo porque, em 200×24 casos, o mínimo é decidido por casos de borda.
- **Reprovou a 2ª:** revert só do 4a-2 (o 4a-1 fica). O aviso curto na carretilha 12 vai para a v1.1 com Game Design (teto de vUp ou espaçamento dos perigos).

## LOTE 4b "luz e volume"
Só com o 4a fechado; ≤2 dias, ≤2 rodadas.
- **Pré-condição sem código:** um recorte do print do Abismo confirma que a mancha turquesa retangular é o cardume de ambiente (:1058-1070). Se for o bokeh (:1075-1076), o alvo muda para ele, com as mesmas regras.
- **Commit 1:** o halo de :686-687 vira luz de dorso.
  - traço só na metade de cima, tom frio por mar;
  - mais forte nos peixes escuros do Abismo;
  - vermelho só em perigo.
- **Commit 2:** sprite do cardume de ambiente refeito.
  - contorno irregular, 2 moldes, tamanhos e tons variados;
  - os de trás menores e mais perto da cor da água;
  - escala e opacidade por hash(k) na mesma drawImage (:1074).
- **Proibido:** desenho novo por quadro, canvas novo, cor quente em peixe, cardume jogável (:309), R().
- **Aceite:**
  - cego com revisores novos, 6 pares no formato da sentença anterior, com ≥2 pares no Abismo;
  - IA ≤1/6; preferência ≥4/6; recortes peixe/perigo 12/12; anzol visível 100%;
  - profundidade só registrada, não reprova;
  - gzip ≤ +3 KB; npm test verde; save "pesca-arcade-v1" intacto.
- **FPS:** prova pelo código (diff só em sprite() e em :1058-1074). O leve 4x não serve aqui: o ruído A/A de ±10% não enxerga −3%.
- **Reprovou na 1ª:** a rodada 2 pode ajustar ou soltar um dos 2 commits, conforme os comentários.
- **Reprovou a 2ª:** git revert dos dois, e o visual 2D fecha na v1.0.

## ARQUIVO (rejeitado por ser ruído ou alvo errado)
- faixa 2/2 (:426): cobre água que o anzol já passou e peixes que não mordem;
- mãozinha do TOQUE: aparece com a tela parada;
- "zona de segurança": impossível numa tela que rola;
- nova bioluminescência: o plâncton em pontos já existe (:1114) e o brilho é redondo (:1076);
- colossal: 12/12, ninguém errou.

## v1.1
- variação do cardume jogável (z e fase por hash(y), sem R());
- botão de pausa na tela;
- plano de longe do Abismo;
- aviso da carretilha 12, se o 4a-2 cair.

## Só do Wagner
- print do Lote 0 (FPS do 3D no aparelho dele);
- contas de loja e anúncios (LIVE em src/platform.ts só muda com elas).

## O DIRETOR DIZ AO WAGNER
"Mais 3D imitado no 2D falhou 2 vezes (grosso vira buraco, fino ninguém nota) e eu parei de gastar nisso.
A cara de IA vem do nosso código: o halo igual em todo peixe e o cardume clonado. O 4b ataca isso, mas antes o 4a conserta o tubarão que some no Abismo, que é pior.
3D de verdade só com o seu print do Lote 0. Sem ele, não há mais 3D a fazer."
