# Auditoria: renomear categoria altera a janela da agenda

Base: `b950363fa` (07/12/2026). Escopo: referência de categoria na agenda planejada. Cenário sintético no planejador real, sem consulta ou alteração de torneios reais.

## Contrato do produto

Renomear uma categoria mantém sua identidade. Se o organizador configurou o horário dessa categoria, mudar apenas o texto exibido não deve deslocar jogos para outro dia ou horário. Revisar janela, categoria e chave publicada são operações distintas. O mesmo conjunto de decisões deve funcionar em qualquer ID de torneio.

## Trilha observada

`categoryDefinitions[].id` identifica a categoria no cadastro e nas inscrições canônicas. A agenda usa `scheduleWindow.categoryWindows[].category` como **rótulo**. `js/domain/phase-grid-plan.js::categoryWindowsFor` filtra as janelas por igualdade exata com a categoria do job; se não encontra linha e não há `categorySchedule.slots`, retorna lista vazia. Em `suggestProjected`, lista vazia significa que os dias e horários gerais ficam disponíveis para aquele job.

`functions/index.js::setTournamentCategoryDefinitions` autoriza e valida a mudança antes do primeiro sorteio, confere referências de preço e limite por rótulo, mas no corpo examinado escreve novas `categoryDefinitions` e `combinedCategories` sem remapear nem validar `scheduleWindow`. A ficha geral tem validador de agenda em outra callable; isso não protege automaticamente esta porta específica.

## Prova dirigida

Executei `ScoreplacePhaseGridPlan.suggestProjected` com `categoryDefinitions:[{id:'cat-1',label:'Azul'}]`, sem limite/preço por categoria, janela geral em **10 e 11/12/2026, 08h–18h** e janela específica `Azul` em **11/12, 13h–18h**. Os dois primeiros jobs da categoria foram sugeridos para **11/12 às 13h**, com a janela específica presente. Mantive `id:'cat-1'`, a janela e todas as demais escolhas; alterei somente `categoryDefinitions[].label` e `combinedCategories` para `Verde`. Os dois jobs passaram a **10/12 às 8h**, `windows:[]`, sem erro do planejador. O horário anterior não foi preservado.

Nível **P** para a projeção em memória. A inspeção da callable é **T**: não executei sua transação, Rule nem publicação. O cenário evita o bloqueio explícito por preço ou limite presos ao rótulo antigo; pode haver outra guarda fora do corpo examinado. A conclusão demonstrada é que **um estado com a categoria renomeada e a referência antiga na agenda muda o plano sem aviso no planejador**.

## Especificação a fechar

1. Todas as restrições da agenda devem apontar para uma identidade estável de categoria: `categoryWindows`, `categoryDistribution`, `categoryCourts`, `categoryOpenings`, `categoryTimingGroups`, `categoryTimingOrders` e `categorySchedule.slots`. A UI resolve o rótulo atual para apresentação.
2. Enquanto houver documentos com rótulos, a porta de renomeação deve remapear referências inequívocas na mesma transação ou recusar a mudança com lista completa de dependências. Não aceitar que uma referência órfã seja interpretada como “sem restrição”. A ficha geral e a callable específica precisam aplicar a mesma decisão.
3. Se já houver grade ou partida publicada, preservar o compromisso operacional e exigir revisão explícita para alteração de horário. Provar com dois IDs sintéticos: antes/depois da renomeação, conferir janelas, proposta, assinatura, jogos físicos e aviso de inviabilidade. Não migrar datas de torneios reais por correspondência aproximada de nomes.
