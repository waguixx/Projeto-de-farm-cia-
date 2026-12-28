# Lote B do Desce Anzol

Base do jogo em `a0398e6`. Chave de progresso, custos, chance de chefão, garantia de aparição, anúncios e compras permanecem iguais.

## Como medir

- Gerar o jogo com `npm run build`. Para cada perfil, rodar `npm run sim -- --perfil=aprendiz --seeds=5 --dias=14 --quiet`, trocando o perfil por casual, esperto, medio, bom e mergulhador.
- Para o passe, usar `npm run sim -- --perfil=medio --seeds=5 --dia1=15 --sessoes=1 --dias=24 --quiet`.
- Mar e Gelo usam a mediana dos minutos ativos. A duração do lance exclui a tela de resultado. Cada rodada do robô conta mais 3 s para ler o resultado.
- A coluna de pesca por minuto usa o valor das capturas que voltaram ao barco, descontando roubos e perdas. A de renda também inclui os barcos e o ganho offline. O denominador é o tempo ativo nos dois casos.
- A taxa de duelos e as maiores sequências sem aparição e sem duelo consideram apenas lances elegíveis. As missões contam os dias 2 a 14 com 3/3.
- O calendário simulado começa em 1 de março de 2027, uma segunda-feira. Antes o robô repetia as missões de um único dia. O relógio do robô também avança durante os 500 ms de proteção do vídeo de resgate.

## Primeira rodada

Piso de 25% e bônus relativo até 1,7×. O aprendiz abriu o Mar e o Gelo antes do mínimo. Desviar rendeu 1,45× em capturas por minuto e 1,12× incluindo os barcos.

O testador cego jogou 30 lances novos e 10 com progresso antigo, com mouse no Chromium em 390 × 780. A tabela compara a média da virada nos lances 2 a 4 com a média nos lances 6 a 10.

| Partida | Lances 2–4 | Lances 6–10 | Razão |
|---|---:|---:|---:|
| A | 22,06 m | 21,80 m | 0,99× |
| B | 30,19 m | 45,14 m | 1,50× |
| C | 30,11 m | 17,87 m | 0,59× |

Nenhuma chegou a 2×. Na B o testador chegou ao limite nos dez lances sem perceber a subida antecipada. Na C um lance de 22 moedas deu mais 372 de missão. No progresso antigo, o cartão explicou a virada sem confusão. O testador também relatou que a abertura escondia o bônus offline.

O desempenho passou com até 37,7 KB e 1,3 gradiente por quadro. A suíte teve três falhas com os navegadores em paralelo. O teste do cartão esperava que o botão animado parasse, a contagem do vídeo esperava 600 ms fixos e a guarda de desempenho ativou o modo leve com a máquina carregada.

| Perfil | Mar (min) | Gelo (min) | Lance (s) | Pesca/min | Renda/min | 3/3 (%) | Duelos (%) | Máx. sem aparição | Máx. sem duelo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Aprendiz | 11,7 | 43,0 | 26,0 | 1.003.267 | 3.371.467 | 90,8 | 12,49 | 9 | 11 |
| Casual | 14,1 | 53,1 | 17,9 | 692.828 | 3.013.827 | 98,5 | 12,25 | 9 | 11 |
| Esperto | 9,2 | 37,9 | 34,3 | 877.121 | 3.244.290 | 93,8 | 12,45 | 9 | 11 |
| Médio | 13,5 | 48,6 | 17,6 | 850.344 | 3.185.866 | 92,3 | 13,03 | 9 | 11 |
| Bom | 12,7 | 46,3 | 17,3 | 950.235 | 3.338.558 | 95,4 | 12,62 | 9 | 10 |
| Mergulhador | 9,9 | 40,4 | 39,8 | 731.083 | 3.070.014 | 92,3 | 12,68 | 9 | 11 |

Com uma sessão por dia, o médio chegou ao nível 10 do passe no dia 12 (mediana).

## Segunda rodada

O único ajuste de jogo foi reduzir o bônus relativo para 1,4×. Os tempos do aprendiz entraram na faixa aprovada. As capturas renderam 1,39× por minuto e a renda com barcos ficou em 1,10×.

O segundo testador usou os mesmos tamanho de tela e número de lances.

| Partida | Lances 2–4 | Lances 6–10 | Razão |
|---|---:|---:|---:|
| 1 | 28,57 m | 27,68 m | 0,97× |
| 2 | 29,33 m | 28,30 m | 0,96× |
| 3 | 51,07 m | 47,48 m | 0,93× |

O teste cego reprovou novamente. O jogador viu a regra com mais clareza no cartão do progresso antigo. No primeiro jogo ele voltou sem nada nos dois primeiros lances. No terceiro ele já tinha comprado dois níveis de vara no fim do primeiro lance. Mesmo chegando a 60 m no fim, não conseguiria dobrar a média de 51 m sem comprar mais vara.

O build passou com 118.876 bytes em gzip. As 324 verificações passaram. O teste do cartão passou a acionar Jogar como os outros testes da suíte e a contagem de vídeo passou a esperar o relógio do jogo avançar. A guarda de desempenho passou sem alteração. Máximos de 37 KB e 1,3 gradiente por quadro.

| Perfil | Mar (min) | Gelo (min) | Lance (s) | Pesca/min | Renda/min | 3/3 (%) | Duelos (%) | Máx. sem aparição | Máx. sem duelo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Aprendiz | 13,4 | 46,2 | 25,9 | 922.492 | 3.297.816 | 90,8 | 12,62 | 9 | 11 |
| Casual | 15,2 | 56,7 | 17,8 | 662.042 | 2.986.312 | 93,8 | 12,31 | 9 | 10 |
| Esperto | 10,9 | 40,7 | 34,3 | 814.524 | 3.171.247 | 92,3 | 12,61 | 9 | 11 |
| Médio | 13,2 | 50,0 | 17,7 | 803.486 | 3.125.203 | 95,4 | 12,98 | 9 | 10 |
| Bom | 11,9 | 46,5 | 17,4 | 898.473 | 3.272.192 | 98,5 | 13,21 | 9 | 10 |
| Mergulhador | 11,0 | 46,6 | 38,8 | 643.608 | 2.971.172 | 100,0 | 12,11 | 9 | 11 |

Com uma sessão por dia, o médio chegou ao nível 10 do passe no dia 13 (mediana).

## Plano de emergência

A versão de trabalho usa o piso de 60%. O sonar aumenta o piso até 2 m depois do chefão quando necessário. A segunda captura na descida puxa a vara imediatamente. A indicação do limite, a linha pontilhada, as dicas, a missão de profundidade e o cartão de regra nova ficaram. A aula do segundo lance, a dica de subida precoce e o multiplicador relativo saíram. **Ensinar a desviar ficou pendente.**

O robô reprovou o plano de emergência. O aprendiz abriu o Mar em 11,3 min (mínimo de 12) e o Gelo em 44,8 min (mínimo de 45). As diferenças de tempo são pequenas diante da variação entre sementes. A falha mais clara foi a vantagem na pesca. O aprendiz rendeu 1,10× o casual, abaixo do mínimo de 1,20×. O piso de 60% já protege o trecho em que o aprendiz tenta desviar (até 45%).

| Perfil | Mar (min) | Gelo (min) | Lance (s) | Pesca/min | Renda/min | 3/3 (%) | Duelos (%) | Máx. sem aparição | Máx. sem duelo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Aprendiz | 11,3 | 44,8 | 33,7 | 731.564 | 3.082.835 | 98,5 | 12,24 | 9 | 12 |
| Casual | 13,6 | 49,5 | 33,9 | 665.375 | 2.964.222 | 100,0 | 12,12 | 9 | 10 |
| Esperto | 11,7 | 44,7 | 37,5 | 651.505 | 2.982.898 | 98,5 | 12,83 | 9 | 10 |
| Médio | 12,8 | 45,4 | 33,6 | 770.676 | 3.133.043 | 98,5 | 12,68 | 9 | 10 |
| Bom | 11,1 | 43,2 | 33,5 | 843.965 | 3.204.525 | 92,3 | 13,25 | 9 | 10 |
| Mergulhador | 13,9 | 50,7 | 43,9 | 456.944 | 2.724.371 | 100,0 | 11,88 | 9 | 11 |

Com uma sessão por dia, o médio chegou ao nível 10 do passe no dia 13 (mediana).

O build ficou em 117.263 bytes em gzip, 251 bytes acima do NOME. As 319 verificações da suíte final passaram. O teste de toque duplo passou a esperar a contagem e a posição estável do botão Continuar. O desempenho medido no Chromium ficou em até 27,7 KB e 1 gradiente por quadro. O teste no celular do Wagner continua pendente.

Os dois testes cegos usaram agentes separados em navegadores de 390 × 780. O tempo entre capturas às vezes fez o testador perder a subida na tela. Eles não substituem o teste de toque no aparelho.

Wagner aprovou a versão de emergência e autorizou a continuação após conhecer os resultados. O aceite foi manual. As metas de A1 e A2 indicadas acima continuam pendentes.
