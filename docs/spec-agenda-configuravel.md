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
| Começar ou terminar juntas | `scheduleWindow.categoryTimingGroups` identifica dia, categorias e `align:'start'|'end'|'both'` | `suggestProjected`, `timingViolations`, `assessCapacity`, `assertPlan`; testes de unidade, servidor e navegador | Igualdade do minuto do primeiro início ou último término no dia. A busca tenta também quadras dedicadas por categoria quando há capacidade; “não encontrada” continua sem provar impossibilidade matemática. |
| Dia escolhido no fluxo de equipes | `categorySchedule.slots` | Interseção com as faixas em `categoryWindowsFor`; teste de conflito em `tests/universal-phase-grid.test.js` | Conflito de dia e faixa impede uma proposta válida. |
| Capacidade e publicação | `schedulePolicyVersion:1` identifica o plano novo; duração, quadras e precedência entram na proposta | `assessCapacity`, `js/views/phase-grid-editor.js`, `js/views/schedule-poll.js`, `functions-autodraw/index.js`; testes de unidade, navegador e emulador | Proposta inviável pode ser vista como rascunho, mas não sorteada. Déficit e alternativas são apresentados. |
| Integridade depois do sorteio | Plano salvo, assinatura e proteção da configuração | `assertPlan`, `rebuildFuture`, `updateTournamentConfiguration`; `tests/format-intent-validation.test.js` | Reservas publicadas são preservadas. A fase futura respeita a faixa configurada. |

`schedulePolicyVersion:1` é o limite de compatibilidade: sua ausência indica a interpretação da grade antiga. O código não deve regravar planos antigos ao editar apenas o nome do torneio. `tests/moveer-tournament-draw.test.js` cobre uma grade histórica com janelas residuais. Essa preservação não torna a regra antiga um template de produto.

## Lacunas verificadas

1. **Relações de ordem entre categorias.** `categoryTimingGroups` representa igualdade de início ou fim no mesmo dia. Ainda não representa “A começa antes de B” ou “A termina antes de B” como decisão declarativa. A busca limitada pode não encontrar uma grade que exista; nesse caso a interface informa busca inconclusiva, sem afirmar impossibilidade.
2. **Objetivo da sugestão.** `suggestProjected` produz uma proposta heurística; `assessCapacity` calcula déficit e opções limitadas de ampliação de faixa ou quadras. Ainda não há objetivo configurável para minimizar espera, terminar cedo, escalonar categorias ou equilibrar uso das quadras. O critério de “melhores horários” precisa de prioridades explícitas e testes de comparação entre propostas, sem prometer solução ótima.
3. **Alternativas completas.** Há sugestão de ampliar faixa e simulação limitada de até três quadras adicionais. O contrato ainda não simula a inclusão de um novo dia como alternativa calculada. A decisão de adicionar dia continua manual.
4. **Exceção histórica por ID.** `suggestProjected` ainda seleciona um arranjo histórico por ID quando faltam escolhas explícitas, e `js/views/tournaments-draw.js` mantém outra compatibilidade ligada a evento real. Remoção exige censo do documento publicado, prévia de migração, backup e teste de equivalência; não inferir configuração de produção apenas pelo nome do evento.
5. **Fluxo visual.** A interface atual expõe os controles necessários desta etapa, mas não implementa o desenho completo de decisões do organizador. A estrutura e a ordem das telas serão fechadas com o proprietário no design system; não reutilizar o fluxo rejeitado.

## Critérios para a próxima implementação

- Especificar relações de precedência entre categorias como escolhas genéricas, com significado verificável e conflito explícito quando não couberem em dias, janelas, quadras e precedências.
- Incluir a escolha na persistência, validação do servidor, assinatura do plano, proposta, agenda operacional e proteção depois do sorteio. Um template pode sugerir a escolha, mas deve deixar sua edição ao organizador.
- Testar cenários sintéticos idênticos com nomes e IDs distintos, categorias simultâneas, término antecipado, vários dias e restrição impossível. Confirmar que planos antigos continuam intactos.
- Não publicar nem migrar torneios reais como consequência automática da especificação.
