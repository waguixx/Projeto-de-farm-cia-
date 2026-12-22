---
description: "Auditoria completa do Pesca Arcade (8 chefes + Tribunal). Só roda quando o Wagner pedir; sem agendamento."
---

# /auditoria — Auditoria completa sob demanda

Rode somente quando o Wagner chamar `/auditoria` ou pedir "rode a auditoria completa". Não existe agendamento automático.

1. **Estado real:** rode `git log -n 10 --stat` e `git status`. Anote o que mudou desde a última auditoria em `docs/auditoria/` (se houver). Rode `npm ci`, `npm run build` e `npm test`.
2. **Chefes (8 subagentes, em paralelo):** `chefe-engenharia`, `chefe-android-release`, `chefe-qa`, `chefe-game-design`, `chefe-arte-ux-audio`, `chefe-cfo-monetizacao`, `chefe-cmo-marketing`, `chefe-juridico-loja`. Cada um lê só o próprio escopo, foca nos commits recentes e devolve no máximo 8 achados com `arquivo:linha` e P0/P1/P2, mais até 3 ideias.
3. **Tribunal (em sequência):** `tribunal-critico` recebe os relatórios → `tribunal-defensor` responde → `tribunal-juiz` dá a Sentença (vereditos, notas 0–10 por área e geral, lotes com mini-prompts).
4. **Dossiê:** salve tudo em `docs/auditoria/YYYY-MM-DD.md` (data de hoje; se já existir, acrescente `-2`, `-3`...): commits auditados, relatório de cada chefe, Crítico, Defensor, Sentença. Commit no branch de trabalho; **nunca** faça push na `main`.
5. **Resposta no chat:** primeiro a **Sentença do Juiz**, depois a lista numerada de ações e o caminho do dossiê. Sem aprovação do Wagner, não altere código do jogo; se ele disser que o que passar pelo Tribunal está aprovado, execute os `FAZER AGORA` em lotes (um commit por lote), validando cada um.

$ARGUMENTS
