# Auditoria: abertura fixa contradiz ordem entre categorias

Base: código local em 07/12/2026. Cenários sintéticos no validador e planejador reais, sem consulta ou alteração de torneio real.

## Contrato de domínio

O organizador pode fixar a primeira reserva de uma categoria e pedir que outra categoria comece antes ou depois. As duas escolhas devem ser conferidas juntas quando se referem ao mesmo dia e ao início das categorias. Se os horários fixos já contradizem uma ordem estrita, o sistema deve identificar **quais escolhas entram em conflito** e sugerir que a organização revise uma delas. Isso é diferente de uma busca heurística que não encontrou grade embora uma possa existir.

## Leitura do código

`functions-autodraw/category-window-core.js::validate` valida `categoryOpenings` e `categoryTimingOrders` separadamente. Recusa ciclo entre ordens do mesmo dia/limite e ordem explícita entre categorias alinhadas, mas não compara o horário fixo da abertura de duas categorias com a ordem de início declarada.

`js/domain/phase-grid-plan.js::openingViolations` proíbe qualquer jogo da categoria antes de sua abertura e exige que a primeira reserva estrutural ocorra **exatamente** no horário e quadra declarados. `timingBounds` toma o primeiro início da categoria; `orderViolations` exige `before.start < after.start`. Assim, se A abre às 10h e B às 9h no mesmo dia, a escolha “A começa antes de B” é matematicamente incompatível com ambas as aberturas. O planejador `arrangeOrdered` usa tentativas limitadas e devolve mensagem genérica de busca inconclusiva ao não encontrar proposta.

## Prova dirigida

Usei o fixture sintético de `tests/universal-phase-grid.test.js`: duas categorias A/B com oito pessoas cada, um dia (`2026-12-01`, 8h–22h), três quadras, abertura A às 10h na quadra 1 e B às 9h na quadra 2. `categoryTimingOrders:[{before:'A',after:'B',boundary:'start'}]` passou em `category-window-core.validate` e `suggestProjected` retornou `Busca inconclusiva: nenhuma proposta testada cumpre a ordem de A antes de B... Isso não prova impossibilidade.` Ao trocar apenas a ordem para `B antes de A`, o validador também aceitou e o planejador produziu grade com primeiros inícios B=9h e A=10h.

`node functions-autodraw/test-category-window-core.js` e `node tests/universal-phase-grid.test.js` passaram. Seus casos cobrem abertura e ordem, mas não essa combinação contraditória. Nível **P** para validação e planejamento em memória; **T** para formulário, criação/edição transacional, grade publicada e dados reais. Não confundir esta contradição demonstrada com toda resposta “busca inconclusiva” do planejador: outras restrições podem ter soluções que a heurística não achou.

## Contrato a fechar

Antes de salvar a decisão, comparar aberturas fixas do **mesmo dia** com relações de `boundary:'start'` entre as mesmas categorias. Se ambas têm início fixo e `before.startTime >= after.startTime`, recusar a combinação com as duas categorias, horários e relação identificados. A ficha deve permitir revisar abertura ou ordem sem alterar outra decisão automaticamente. Repetir a checagem no servidor para criação, edição e reaproveitamento de modelo; preservar a distinção entre incompatibilidade provada e busca limitada. Testar aberturas iguais, inversas, categorias em dias diferentes, ordem de término, restrições só de uma categoria e grade já publicada.
