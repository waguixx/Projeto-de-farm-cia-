# Segurança dos dados (Play Console) · Pesca Arcade

Respostas prontas para o formulário **Conteúdo do app > Segurança dos dados**, iguais à `docs/privacidade.html`.
Valem para o **app Android com `LIVE.ads = true`** (AdMob ligado) e **`LIVE.iap = true`** (Google Play Billing).
Se a política mudar, mude os dois arquivos juntos.

> Base: o jogo não tem servidor, não usa analytics e não faz `fetch`. Tudo o que é do jogo fica no `localStorage`
> do aparelho (chaves `pesca-arcade-v1` e `pesca-arcade-v1-bak`). Pela regra do Google, dado que **não sai do
> aparelho** não conta como "coletado". O que sai do aparelho é o que o **SDK do AdMob** envia ao Google.

## 1. Visão geral

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha algum dos tipos de dados do usuário exigidos? | **Sim** (por causa do SDK do AdMob) |
| Todos os dados coletados são criptografados em trânsito? | **Sim** (o SDK do AdMob usa HTTPS) |
| Você oferece uma forma de os usuários solicitarem a exclusão dos dados? | **Sim**: Ajustes > Privacidade > Apagar meu progresso (dados do jogo) e o e-mail de contato `[EMAIL DO WAGNER]`. Dados de anúncios: redefinir/excluir o ID de publicidade no Android |
| URL da política de privacidade | `[PRIVACY_URL publicado]` (mesmo valor de `PRIVACY_URL` em `src/game.js`) |

## 2. Tipos de dados (o que marcar)

| Categoria > tipo | Coletado? | Compartilhado? | Obrigatório ou opcional | Finalidades | Origem |
|---|---|---|---|---|---|
| **Local > Local aproximado** | Sim | Sim (Google) | Obrigatório* | Publicidade ou marketing; Análise (medição de anúncios) | IP lido pelo SDK do AdMob |
| **Identificadores do dispositivo ou outros > ID do dispositivo ou outros IDs** | Sim | Sim (Google) | Obrigatório* | Publicidade ou marketing; Prevenção de fraudes, segurança e compliance | ID de publicidade (AdMob) |
| **Atividade no app > Interações com o app** | Sim | Sim (Google) | Obrigatório* | Publicidade ou marketing; Análise | Exibição/clique dos vídeos (AdMob) |
| **Informações e desempenho do app > Registros de falhas** | Sim | Não | Obrigatório* | Análise | SDK do AdMob |
| **Informações e desempenho do app > Diagnóstico** | Sim | Não | Obrigatório* | Análise | SDK do AdMob |

\* O SDK coleta ao abrir o app (antes de qualquer vídeo). Os vídeos em si são opcionais, mas o formulário pergunta
sobre a coleta, então marque **obrigatório** para não errar para menos.

**Não marcar** (o app não coleta): informações pessoais (nome, e-mail, endereço, telefone), informações financeiras,
saúde, mensagens, fotos e vídeos, áudio, arquivos, agenda, contatos, histórico de navegação, local exato.

**Compras (Google Play Billing):** o pagamento e o histórico de compras são tratados pelo próprio Google Play; o jogo
só recebe a confirmação da compra e guarda o código da transação **no aparelho** (`S.txDone`). A orientação do Google
é que dados tratados pelo sistema de faturamento do Play não precisam ser declarados pelo app. **Conferir na Play
Console no momento de preencher** (o texto de ajuda do formulário muda com frequência); se pedir, marque
"Informações financeiras > Histórico de compras" como coletado, não compartilhado, finalidade "Funcionalidade do app".

## 3. Práticas de segurança

| Pergunta | Resposta |
|---|---|
| Criptografia em trânsito | Sim |
| Exclusão de dados | Sim (Ajustes > Privacidade > Apagar meu progresso; contato por e-mail) |
| Segue a Política para Famílias | Só se o público-alvo incluir menores de 13 anos (decisão do Wagner; muda as regras do AdMob) |
| Revisão de segurança independente | Não |

## 4. Outros formulários de "Conteúdo do app"

| Formulário | Resposta sugerida |
|---|---|
| Anúncios | **Sim, o app contém anúncios** (vídeos premiados opcionais e anúncios em tela cheia entre partidas, removíveis pelo pacote Sem anúncios; zero banners) |
| ID de publicidade | **Sim**, usado para publicidade (AdMob). Com Android 13+ o plugin do AdMob já declara `com.google.android.gms.permission.AD_ID`; conferir no `AndroidManifest.xml` final |
| Acesso ao app | Todo o conteúdo fica disponível sem login |
| Público-alvo e conteúdo | **13+** (Tribunal de 2026-12-22, por causa do anúncio entre partidas): 13 a 15, 16 a 17 e 18+ (fora de Famílias). `maxAdContentRating` fica 'General'. Se incluir menores de 13, o app entra na Política para Famílias e é preciso trocar `tagForChildDirectedTreatment`/`maxAdContentRating` em `src/platform.ts` |
| App de notícias / governo / saúde / financeiro | Não |
| Classificação do conteúdo (IARC) | Ver `docs/loja.md`, seção "Classificação etária" |
