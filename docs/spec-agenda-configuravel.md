# Especificação reconstruída: agenda configurável

Base examinada: `db2851d4a` e mudança local posterior (07/12/2026). Esta especificação separa decisões expressas pelo proprietário, comportamento verificado no código e pontos que ainda precisam de definição. Não fixa a sequência visual das decisões do organizador; esse fluxo anterior foi rejeitado e será redesenhado no design system.

## Intenção de produto

O organizador escolhe as categorias, os dias, as faixas de horário, a quantidade de quadras e a duração prevista dos jogos. Pode distribuir uma categoria ao longo do evento ou concentrá-la, dar horários diferentes a categorias distintas e formar rodadas com a precedência exigida pelo formato esportivo. O sistema propõe uma agenda e mostra quando os jogos não cabem, indicando ajustes possíveis. Dois torneios com a mesma configuração devem receber o mesmo comportamento, independentemente de nome e ID. Estes requisitos vieram das decisões do proprietário nesta conversa; os eventos reais são exemplos, não seletores de regras.

## Contrato implementado nesta etapa

| Decisão | Persistência e validação | Consumo e prova | Estado |
| --- | --- | --- | --- |
| Dias e horário geral | `scheduleWindow.days` e `mode`, validados em `functions-autodraw/category-window-core.js` | `js/views/create-tournament.js`; `tests/universal-phase-grid-browser.test.js` | Implementado para agenda do organizador. |
| Faixa por categoria e dia | `scheduleWindow.categoryWindows`; a validação exige categoria existente, faixa dentro do dia e sem duplicação | `js/domain/phase-grid-plan.js` (`categoryWindowsFor`, `expand`, `assessCapacity`); `tests/universal-phase-grid.test.js` | Plano novo usa a faixa; a grade publicada anterior conserva sua interpretação. |
| Concentrar ou espalhar por categoria | `scheduleWindow.categoryDistribution`, valores `compact` e `spread`; no modo participantes a lista, quando presente, deve ser vazia | `suggestProjected`; `tests/universal-phase-grid.test.js`, `tests/universal-phase-grid-browser.test.js`, `functions-autodraw/test-category-window-core.js` | Preferência heurística, sem garantia de ótimo global. |
| Quadras por categoria e dia | `scheduleWindow.categoryCourts` restringe uma categoria a um subconjunto de quadras; ausência da linha libera todas | `suggestProjected`, `assessCapacity`, `assertPlan`, `rebuildFuture`; testes de unidade, servidor e navegador | Restrição vale em qualquer fase daquele dia. Linha com todas as quadras é redundante e rejeitada na gravação; o editor a remove. A lista vazia não altera a assinatura anterior. |
| Reservas de abertura | `scheduleWindow.categoryOpenings` identifica categoria, dia, minuto e até oito quadras para as primeiras reservas da primeira onda | `suggestProjected`, `openingViolations`, `assessCapacity`, `assertPlan`, sorteio físico; testes de unidade, servidor, navegador e emulador | A i-ésima reserva estrutural usa a i-ésima quadra crescente. Nenhum jogo da categoria começa antes da abertura. Um bloco pode conter vários jogos seriais; a configuração fixa o início do bloco. Conflitos de atleta são recusados na agenda física. |
| Começar ou terminar juntas | `scheduleWindow.categoryTimingGroups` identifica dia, categorias e `align:'start'|'end'|'both'` | `suggestProjected`, `timingViolations`, `assessCapacity`, `assertPlan`; testes de unidade, servidor e navegador | Igualdade do minuto do primeiro início ou último término no dia. A busca tenta também quadras dedicadas por categoria quando há capacidade; “não encontrada” continua sem provar impossibilidade matemática. |
| Começar ou terminar antes de outra categoria | `scheduleWindow.categoryTimingOrders` identifica dia, `before`, `after` e `boundary:'start'|'end'` | `suggestProjected`, `orderViolations`, `assessCapacity`, `assertPlan`, `rebuildFuture`; testes de unidade, servidor e navegador | Desigualdade estrita entre primeiros inícios ou últimos términos. Categorias podem se sobrepor. A busca é limitada e pode ser inconclusiva. |
| Dia escolhido no fluxo de equipes | `categorySchedule.slots` | Interseção com as faixas em `categoryWindowsFor`; teste de conflito em `tests/universal-phase-grid.test.js` | Conflito de dia e faixa impede uma proposta válida. |
| Capacidade e publicação | `schedulePolicyVersion:1` identifica o plano novo; duração, quadras e precedência entram na proposta | `assessCapacity`, `js/views/phase-grid-editor.js`, `js/views/schedule-poll.js`, `functions-autodraw/index.js`; testes de unidade, navegador e emulador | Proposta inviável pode ser vista como rascunho, mas não sorteada. Déficit e alternativas são apresentados. |
| Integridade depois do sorteio | Plano salvo, assinatura e proteção da configuração | `assertPlan`, `rebuildFuture`, `updateTournamentConfiguration`; `tests/format-intent-validation.test.js` | Reservas publicadas são preservadas. A fase futura respeita a faixa configurada. |

`schedulePolicyVersion:1` é o limite de compatibilidade: sua ausência indica a interpretação da grade antiga. Novas propostas sempre usam política 1, sem consultar ID ou nome. O plano histórico salvo mantém blocos e assinatura; uma mudança de alternância só o preserva se `assertPlan` o validar, caso contrário é recusada até revisão explícita da grade. A atualização automática do editor também não substitui plano histórico incompatível. `tests/moveer-tournament-draw.test.js` usa um fixture sintético congelado antes da remoção do ramo, inclusive com janela residual. Essa preservação não torna a regra antiga um template de produto.

## Lacunas verificadas

Além das lacunas abaixo, a [auditoria da agenda entre edição e reutilização](auditoria-agenda-reutilizacao.md) identifica o uso de rótulos como referências de categoria e a ausência de `scheduleWindow` em ambos os escritores de modelo. A agenda de um torneio existente é validada, mas ainda não constitui uma política reutilizável completa para outro evento.

A [auditoria da estimativa na análise de inscritos](auditoria-estimativa-analise-inscritos.md) identifica outra fronteira: o cartão orientativo daquela tela calcula grupos e classificados fixos, mesmo quando `fmt2` compila escolhas diferentes. Ele não é o diagnóstico de capacidade de `assessCapacity`; a interface precisa deixar essa distinção inequívoca.

1. **Objetivo da sugestão.** `suggestProjected` produz uma proposta heurística; `assessCapacity` calcula déficit e opções limitadas de ampliação de faixa ou quadras. Ainda não há objetivo configurável para minimizar espera, terminar cedo, escalonar categorias ou equilibrar uso das quadras. O critério de “melhores horários” precisa de prioridades explícitas e testes de comparação entre propostas, sem prometer solução ótima.
2. **Alternativas completas.** Há sugestão de ampliar faixa e simulação limitada de até três quadras adicionais. O contrato ainda não simula a inclusão de um novo dia como alternativa calculada. A decisão de adicionar dia continua manual.
3. **Outras exceções históricas por ID.** A proposta de agenda não seleciona mais arranjo por ID. Há outros seletores de regra, permissão e apresentação no mesmo evento, inventariados em [auditoria-excecoes-id-moveer.md](auditoria-excecoes-id-moveer.md). Sua remoção exige análise própria de compatibilidade; não inferir configuração de produção apenas pelo nome do evento.
4. **Fluxo visual.** A interface atual expõe os controles necessários desta etapa, mas não implementa o desenho completo de decisões do organizador. A estrutura e a ordem das telas serão fechadas com o proprietário no design system; não reutilizar o fluxo rejeitado.

## Critérios para a próxima implementação

- Verificar relações de ordem também quando a fase futura é recomposta, preservando as reservas publicadas. A busca inconclusiva deve permanecer distinta de uma regra inválida.
- Testar cenários sintéticos idênticos com nomes e IDs distintos, categorias simultâneas, término antecipado, vários dias e restrição impossível. Confirmar que planos antigos continuam intactos.
- Não publicar nem migrar torneios reais como consequência automática da especificação.
