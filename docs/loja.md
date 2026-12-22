# Ficha da loja e divulgação · Pesca Arcade

Material do **Lote 9** (auditoria 2026-12-22). Tudo em pt-BR e sem marcas reais.
O que depende de conta, endereço ou decisão do Wagner está marcado com `[ENTRE COLCHETES]` e listado no fim,
em **Depende do Wagner**.

Arquivos prontos:

| Arquivo | Para quê | Como gerar de novo |
|---|---|---|
| `docs/loja/play-store-512.png` | Ícone da ficha (512x512, quadrado, sem cantos: a loja arredonda) | `npm run build && npm run icons` |
| `docs/loja/destaque-1024x500.jpg` | "Gráfico de recursos" (1024x500, sem transparência) | idem |
| `public/og-image.jpg` | Prévia do link no WhatsApp/redes (1200x630, ~150 KB) | idem |
| `docs/privacidade.html` | Política de privacidade (rascunho com marcadores) | — |
| `docs/data-safety.md` | Respostas do formulário "Segurança dos dados" | — |

Os ícones e as imagens são desenhados pelo próprio código do jogo (`tools/icons.mjs`): mesmo peixe, mesmas cores e o
mesmo cartão de compartilhar do jogo (`drawCard`).

---

## 1. Textos da ficha (Play Console > Presença na loja > Detalhes do app)

**Nome do app** (máx. 30) — 27 caracteres:

> Pesca Arcade: Jogo de Pesca

Alternativa se o Wagner escolher um nome de marca (ver "Nome e marca"): `[MARCA]: Pesca Arcade`.

**Descrição curta** (máx. 80) — 78 caracteres:

> Fisgue peixes, fuja dos perigos e encare chefões em 4 mares. Funciona offline.

**Descrição completa** (máx. 4.000):

```
Jogue a linha, desça fundo e volte com o barco cheio!

Pesca Arcade é um jogo de pesca rápido e colorido, feito para jogar com um dedo só. Arraste o anzol para
fisgar os peixes, desvie dos perigos e suba antes que o fôlego acabe. Cada pescaria rende moedas para
melhorar o seu equipamento e chegar cada vez mais fundo.

QUATRO MARES PARA EXPLORAR
• Rio, Mar, Gelo e Abismo, cada um com peixes, perigos e música próprios.
• Desvie de enguias elétricas, águas-vivas, piranhas, tubarões e focas que roubam a sua pescaria.
• Um chefão espera a 200 m em cada mar. Encare o duelo e leve para casa um prêmio enorme.

COMPLETE O ÁLBUM
• 32 peixes para descobrir, do lambari ao peixe-dragão, mais peixes dourados que valem muito mais.
• Achados engraçados no fundo da água: bota furada, patinho de borracha, garrafa com mensagem e outros.

MELHORE TUDO
• Vara, chumbada, carretilha, anzol e linha reforçada.
• Barcos auxiliares que pescam sozinhos, até quando você não está jogando.
• Visuais para o seu barco e, quando quiser recomeçar mais forte, aposente o barco e ganhe pérolas.

TODO DIA TEM NOVIDADE
• Pesca do Dia: o mesmo mar para todo mundo hoje. Faça a maior pescaria e desafie os amigos.
• Missões diárias, bônus de 7 dias, baú grátis, passe de pesca do mês e eventos toda semana.
• Compartilhe a imagem do seu recorde e pergunte: "Consegue me passar?"

LEVE E SEM COMPLICAÇÃO
• Funciona offline: jogue no ônibus, na fila ou sem sinal.
• Sem cadastro e sem banners na tela. Anúncios curtos entre algumas partidas, nunca durante a pesca. Remova com Sem Anúncios. Vídeos premiados opcionais.
• Roda liso em celulares simples, com opção de gráficos leves.

Bora pescar?
```

(≈1.600 caracteres. Sem "grátis"/"melhor"/"nº 1" no nome e no ícone, que a política de metadados da loja proíbe.)

**Categoria:** Jogos > **Casual** (alternativa: Esportes). **Tags sugeridas:** Casual, Arcade, Pesca, Offline, Um toque.

**Contato da ficha:** e-mail `[EMAIL DO WAGNER]` (obrigatório). Site: `[GAME_URL publicado]` (opcional).
Política de privacidade: `[PRIVACY_URL publicado]`.

### Palavras-chave (ASO)

A Play Store não tem campo de palavras-chave: ela lê o nome, a descrição curta e a descrição completa. As palavras
abaixo já aparecem nos textos acima, de forma natural (repetir demais é penalizado):

`jogo de pesca`, `pescar`, `peixe`, `pescaria`, `pesca offline`, `jogo offline`, `arcade`, `anzol`, `mar`, `rio`,
`chefão`, `álbum de peixes`, `jogo casual`, `um toque`, `desafio diário`.

### Diferenciais para destacar (CMO-I3)

1. **Funciona offline** e abre até no navegador, sem instalar (versão web).
2. **Pesca do Dia:** o mesmo mar para todo mundo hoje; dá para desafiar os amigos com a imagem do recorde.
3. **Zero banners:** anúncios curtos entre algumas partidas, nunca durante a pesca. Remova com Sem Anúncios. Vídeos premiados opcionais.

---

## 2. Capturas de tela (roteiro)

Requisitos da loja: de 2 a 8 capturas por tipo de aparelho; JPEG ou PNG 24 bits; lado menor ≥ 320 px e lado maior
≤ 3.840 px; proporção máxima 2:1. **Usar 9:16 com pelo menos 1080x1920.**

Como tirar: Chrome em modo celular a 360x640 com zoom do dispositivo 3 (sai 1080x1920), ou num aparelho real.
**Save limpo:** começar de um progresso novo (Ajustes > Privacidade > Apagar meu progresso) e jogar até ter cada cena.
Nada de saldo de teste (ex.: os 52,0 mi dos prints de `shots/`), nada de "ANÚNCIO DE TESTE" ou "Compra de teste" na tela,
e com o relógio/hora do aparelho normais. **Tirar depois dos Lotes 5 e 8**, que mudam a pescaria e o HUD.

| # | Cena | O que mostrar | Legenda sugerida (faixa no topo, opcional) |
|---|---|---|---|
| 1 | Descida no Rio | Anzol descendo entre cardume, combo aparecendo | **Fisgue o máximo que puder!** |
| 2 | Perigo | Enguia/água-viva perto do anzol (antes do choque) | **Desvie dos perigos** |
| 3 | Chefão | Duelo do chefão a 200 m (Mar ou Gelo) | **Encare os chefões** |
| 4 | Resultado | Tela de resultado com moedas e peixes da pescaria | **Volte com o barco cheio** |
| 5 | Mares | Abismo (visual escuro com peixes luminosos) | **4 mares para explorar** |
| 6 | Álbum | Álbum com vários peixes e alguns dourados | **Complete o álbum** |
| 7 | Pesca do Dia | Painel Desafio com a Pesca do Dia | **O mesmo mar para todos, todo dia** |
| 8 | Loja/melhorias | Loja com vara, anzol e barcos auxiliares | **Melhore tudo e desça mais fundo** |

Se for usar legendas, escrever com a fonte do jogo (Lilita One) em branco com contorno escuro, igual ao logo.

**Vídeo promocional (opcional):** 15 a 30 s gravados na mesma ordem (descida → perigo → chefão → resultado), publicado
no YouTube como não listado e com o link na ficha. Depende de canal do Wagner.

---

## 3. Classificação etária (questionário IARC)

Respostas sugeridas para **Conteúdo do app > Classificação do conteúdo** (categoria **Jogo**):

| Pergunta | Resposta | Por quê |
|---|---|---|
| Violência | **Não** | Peixes são fisgados em estilo desenho; choque de enguia e roubo por tubarão são só efeito visual, sem sangue nem dano a pessoas |
| Medo / terror | Não | |
| Sexualidade / nudez | Não | |
| Linguagem imprópria | Não | |
| Drogas, álcool, tabaco | Não | |
| Jogos de azar simulados | **Não** | Não há aposta nem caça-níquel. O baú e o bônus diário dão valores fixos. O item grátis por vídeo é sorteado, mas **não é comprado** com dinheiro |
| Compra de itens aleatórios (caixas de recompensa) | **Não** | Todos os pacotes pagos têm conteúdo fixo e mostrado antes da compra |
| Usuários interagem / trocam conteúdo | **Não** | Sem chat; compartilhar é pela tela do sistema, fora do jogo |
| Compartilha localização do usuário | Não | |
| Compras digitais | **Sim** | Pacotes de moedas, Sem anúncios, Peixes em dobro, Cofrinho, Passe, Oferta inicial |
| Contém anúncios | **Sim** | Vídeos premiados opcionais e anúncios em tela cheia entre partidas (removíveis com Sem anúncios) |

**Resultado esperado:** Livre (ClassInd "L"), PEGI 3, ESRB "Everyone" — com os avisos "Compras no app" e "Contém anúncios".
O resultado final é do IARC; se vier diferente, rever a resposta de violência.

---

## 4. Versão (versionName / versionCode)

- Hoje: `package.json` → `"version": "2.0.0"` e `src/game.js` → `APP_VERSION='2.0.0'` (aparece em Ajustes). Manter os dois iguais.
- No Android (`android/app/build.gradle`, criado pelo `npm run android:init`): `versionName "2.0.0"` e `versionCode`.
- **Esquema sugerido de versionCode:** `MAJOR*10000 + MINOR*100 + PATCH` → 2.0.0 = **20000**, 2.0.1 = 20001, 2.1.0 = 20100.
  Nunca repete e sempre sobe. A cada envio à Play Console, suba a versão nos 3 lugares (passo a passo em `docs/APK.md`).

---

## 5. Textos de divulgação

Sem marcas de terceiros. Onde aparece `[LINK]`, usar o `GAME_URL` publicado (versão web) ou o link da Play Store.

**WhatsApp (mensagem para grupos/amigos):**
```
Achei um joguinho de pesca muito viciante 🎣 Abre no navegador, sem instalar, e funciona até sem internet.
Hoje o mar é igual para todo mundo: quero ver quem faz a maior pescaria!
[LINK]
```

**Status / Stories (texto curto sobre o print do recorde):**
```
Fiz {MOEDAS} moedas na Pesca do Dia 🐟 Consegue me passar? [LINK]
```

**Instagram / Facebook (post com o cartão de recorde ou a og-image):**
```
🎣 Pesca Arcade: jogue a linha, desvie dos perigos e encare os chefões em 4 mares.
✔ Funciona offline  ✔ Sem cadastro  ✔ Zero banners
Todo dia um mar novo, igual para todo mundo. Desafie os amigos!
Jogue: [LINK]
#jogodepesca #pesca #jogooffline #jogocasual #jogobrasileiro
```

**Vídeo curto (Reels/Shorts, 15 s):**
1. 0–3 s: anzol caindo na água, texto "Até onde você desce?".
2. 3–8 s: combo de peixes e desvio de uma água-viva.
3. 8–12 s: duelo do chefão, texto "Chefão a 200 m!".
4. 12–15 s: resultado com as moedas subindo, texto "Consegue me passar? Link na bio".

**Texto do anúncio de lançamento (site/README, depois de publicar):**
```
Pesca Arcade chegou! Um jogo de pesca rápido, feito para celular, que abre no navegador e funciona offline.
4 mares, 32 peixes, chefões, missões diárias e a Pesca do Dia, com o mesmo mar para todo mundo.
Grátis, sem cadastro e sem banners. [LINK]
```

---

## 6. Nome e marca (Jurídico)

- "Pesca Arcade" é **descritivo** (pesca + arcade). Ajuda na busca, mas é fraco para registrar como marca e pode existir
  app com nome parecido. **Não foi possível pesquisar a loja nem o INPI daqui (sem rede).**
- Antes de publicar, o Wagner deve: buscar "Pesca Arcade" na Play Store e na busca de marcas do INPI (classe 9 e 41) e
  decidir entre manter o nome ou usar `[MARCA]: Pesca Arcade`.
- Conferido no jogo: nomes de peixes são espécies comuns (lambari, tucunaré, pirarucu...) ou criaturas genéricas
  (kraken, peixe-dragão); visuais do barco têm nomes genéricos (Clássico, Banana, Flamingo, Pirata, Dourado, Neon);
  nenhum personagem, logo ou marca real. A política de privacidade cita Google/AdMob/Google Play porque a lei exige
  dizer com quem os dados são compartilhados; isso é obrigatório e não é uso de marca no jogo.

---

## 7. Checklist da ficha antes de enviar

- [ ] Nome, descrição curta e completa colados (seção 1).
- [ ] Ícone `docs/loja/play-store-512.png` e gráfico de recursos `docs/loja/destaque-1024x500.jpg`.
- [ ] 4 a 8 capturas 9:16 ≥ 1080x1920 com save limpo (seção 2).
- [ ] Política publicada e `PRIVACY_URL` preenchido (`src/game.js`); mesmo endereço na Play Console.
- [ ] Segurança dos dados (`docs/data-safety.md`), Anúncios = Sim, ID de publicidade = Sim.
- [ ] Classificação IARC (seção 3) e público-alvo (decisão do Wagner).
- [ ] versionCode/versionName subidos (seção 4) e `npm run release:check` passando.
- [ ] `GAME_URL` e `og:image`/`og:url` absolutos no `index.html` (versão web publicada).

---

## Depende do Wagner

1. **E-mail de contato** (`[EMAIL DO WAGNER]`) e **nome do responsável** (`[NOME DO RESPONSÁVEL]`) na política, na ficha e no `docs/data-safety.md`.
2. **Publicar a versão web** (Netlify ou GitHub Pages) e preencher:
   - `GAME_URL` em `src/game.js` (link nas imagens e textos compartilhados);
   - `og:url` e `og:image` absolutos no `index.html` (ex.: `https://SEU-ENDERECO/og-image.jpg`), no lugar do comentário.
3. **Publicar a política:** preencher `docs/privacidade.html`, copiar para `public/privacidade.html` (vai junto no `dist/`, ex.: `https://SEU-ENDERECO/privacidade.html`), com a `[DATA DE PUBLICAÇÃO]`, e preencher `PRIVACY_URL` em `src/game.js` (sem isso o `release:check` trava o build da loja).
4. **Nome de marca:** manter "Pesca Arcade" ou usar `[MARCA]: Pesca Arcade`, depois de pesquisar Play Store e INPI.
5. **Público-alvo: 13+** (decidido no Tribunal de 2026-12-22, por causa do anúncio entre partidas; fora de Famílias): define a seção 7 da política, a Política para Famílias e o `maxAdContentRating`/`tagForChildDirectedTreatment` em `src/platform.ts`.
6. **Contas:** Play Console (conta de desenvolvedor, teste fechado de 12 testadores por 14 dias em conta pessoal nova) e AdMob (mensagem de consentimento GDPR criada no painel).
7. **Formulários da Play Console:** preencher Segurança dos dados, Anúncios, ID de publicidade, Classificação (IARC) e Público-alvo com as respostas deste docs e conferir o item de compras no formulário.
8. **Capturas de tela** com save limpo, depois dos Lotes 5 e 8 (roteiro na seção 2); vídeo promocional opcional (canal no YouTube).
9. **versionCode** no `android/app/build.gradle` a cada envio (seção 4 e `docs/APK.md`).
10. **Divulgação:** onde postar e o `[LINK]` final dos textos da seção 5.
