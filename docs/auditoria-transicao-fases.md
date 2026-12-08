# Transição entre fases: decisão esportiva, categoria e publicação da chave

Leitura do commit `b06db10b3` em 07/12/2026. Esta auditoria examina a fronteira que transforma resultados da fase atual em participantes e confrontos da próxima. A existência de um jogo da fase seguinte, a ativação por categoria e `currentPhaseIndex` global são fatos diferentes.

## Três portas observadas

| Porta | Gatilho e condição | Efeito observado |
| --- | --- | --- |
| `advanceTournamentPhase` em `functions-autodraw/index.js` | Pedido autenticado de organizador. Dentro da transação, hidrata grupos e relê a fase. `_phasePendingDecision.decide` exige fase completa, prova estrita de que pendências não alteram vagas/ordem, ou aceite explícito e exato de jogos que só podem alterar a semeadura. Em seguida resolve desempates exigidos, consolida a classificação e chama `materializeNextPhase`. | Grava chave e, quando aplicável, retrato de classificação, ordem de desempate, semente de sorteio e histórico dos jogos ignorados. Jogos cujo aceite congelou a ordem ficam bloqueados para resultado posterior. |
| `_materializeInterleavedReadyCategories` após resultado | Exige `scheduleWindow.interleavedPlan` compatível, classificação por grupo e todos os jogos esperados **da categoria** resolvidos. Recalcula desempate; se a decisão ainda não estiver pronta, não materializa aquela categoria. | Chama `materializeNextPhase(..., {category})`, grava marcador `phaseCategoryMaterialized[category]` e agenda os jogos. Outras categorias podem continuar na fase anterior; o índice global só passa para a próxima fase depois que todas as categorias elegíveis estiverem materializadas. |
| `_activateOfficialPhasePlanOnCall` após chamada de quadra | Para plano oficial `phaseBracketPlanVersion===1` sem grade `schema:2`, verifica se todos os jogos classificatórios do escopo foram chamados ou decididos. O escopo é a categoria quando os blocos de agenda a mantêm contígua, ou todas as categorias quando estão intercalados. | Copia os jogos já preparados para `t.matches` e marca a ativação operacional por categoria; pode ocorrer **antes dos resultados** da classificatória. `advanceTournamentPhase` recusa o avanço manual dessa fase preparada. Com grade `schema:2`, a chamada não ativa a fase: vale a porta de resultados. |

Essas portas não são três formatos esportivos. Elas representam diferentes momentos de um mesmo contrato: **elegibilidade esportiva**, **confrontos previstos**, **jogos publicados/ativados** e **posição global da operação**. O nome ou ID do evento não deve escolher a porta. A agenda e o plano oficial são estados/configurações explícitos que alteram o momento da ativação.

## Provas e limites

- `tests/phase-pending-irrelevant.test.js` executou o decisor com um jogo só entre eliminados, um jogo capaz de alterar vaga e dois pendentes capazes de alterar somente a ordem. O primeiro foi dispensado; o segundo bloqueou; o terceiro exigiu aceite da lista completa. Também conferiu a guarda de jogo congelado e a hidratação antes da decisão no caminho da Function.
- `tests/camis-category-advance.test.js` executou o motor com três categorias sintéticas: a primeira chave apareceu enquanto `currentPhaseIndex` continuava em zero; o índice mudou para um apenas após a última categoria. O teste também cobre recuperação de marcador de chave oficial já instalada, preservação de placar e quadra e o caminho da grade `schema:2`.
- `tests/automatic-phase-tie-after-score.test.js` passou para a atualização de desempates após placar. O código da porta por categoria recalcula o desempate antes de materializar; um `phaseTieAutoError` registra falha da tentativa automática, não uma classificação decidida.

Os três testes locais passaram nesta leitura. A porta de chamada foi verificada pelo corpo de `functions-autodraw/index.js`; não executei aqui uma transação de chamada nem o emulador. Os testes em memória não provam isolamento sob concorrência, Rules ou comportamento de cliente antigo. Não foi usado dado de torneio real como seletor de regra.

A [passagem dirigida pela cota de categoria](auditoria-cota-classificados-renomeacao-categoria.md) mostra outra pré-condição da transição: `selectQualifiers` e `FORMAT2.qualificationForCategory` localizam a regra pelo rótulo. Uma renomeação mantendo o ID canônico pode fazer o corte usar o default da fase; a validação geral acusa a regra antiga, mas a callable de definições não a revalida no corpo examinado. Esta observação é de núcleo e de leitura da porta, não de uma transação executada.

## Contrato a fechar

1. Definir o estado canônico por **fase e categoria**: confrontos preparados, classificação consolidada, jogos ativados, fase encerrada e início operacional. `currentPhaseIndex` global deve ser projeção desse estado, não a única verdade quando categorias avançam em momentos distintos.
2. Declarar quando o organizador pode autorizar avanço com pendências, quais colocações podem mudar, como a escolha é registrada e que operação permite revisar uma chave já publicada. O aceite de semeadura que congela um jogo tem consequência operacional permanente até revisão explícita.
3. Garantir que todos os gatilhos consultem a mesma decisão de qualificados, desempate e destino. Um plano oficial preparado antes do placar precisa declarar quais vagas ainda são variáveis e qual evento as fixa; chamada de quadra não deve ser confundida com classificação esportiva concluída.
4. Testar as três portas no servidor com a mesma configuração sintética em dois IDs, incluindo categoria intercalada, plano preparado, empate, resultado tardio, reenvio e falha de agenda. Comparar jogos físicos, retratos, marcadores, recibos e `currentPhaseIndex` após cada transação.

Esta auditoria reconstrói o contrato e suas lacunas. Não altera o fluxo visual de decisões do organizador, que foi rejeitado e continua pendente do design system.

A [auditoria do reenvio de configuração no avanço](auditoria-avanco-reenvio-configuracao.md) registra outra fronteira: a tela manda `phaseChoices` para todas as fases, e a Function aplica `classificationRounds`/`bracketResolution` ao documento fresco antes de materializar. Um bloco executado em memória substituiu cinco rodadas frescas por três vindas do cliente. A transação e uma corrida real ainda não foram executadas; a elegibilidade esportiva descrita acima não elimina esse risco de eco desatualizado.

A [passagem de identidade na classificação congelada](auditoria-identidade-classificacao-congelada.md) encontrou uma proteção incompleta: o capturador registra UIDs quando disponíveis, mas também exige nomes distintos e o avanço posterior reconecta linhas às equipes por nome. Dois UIDs com o mesmo nome foram recusados pelo capturador real. Isso evita associação arbitrária nessa porta, mas impede o avanço desse cenário até a identidade atravessar toda a cadeia.

A [passagem pelo reparo de marcador](auditoria-marcador-categoria-com-jogo-pendente.md) reproduziu a porta automática com uma chave oficial já instalada e um jogo classificatório ainda pendente: o ramo marcou a categoria como materializada sem consultar esse jogo. A callable de resultado recusa novo placar da fase 0 para categoria marcada quando não há plano preparado de versão 1. O ramo foi executado em memória e a guarda foi localizada estaticamente; a sequência transacional ainda precisa de prova.

A [passagem pela ativação precoce de todas as categorias](auditoria-ativacao-precoce-bloqueia-placar.md) mostra a outra face do contrato preparado: duas categorias com jogos apenas chamados ativaram as duas chaves e elevaram `currentPhaseIndex` a 1 com ambos os placares classificatórios pendentes. O núcleo de resultado recusou o primeiro placar da fase 0 pelo índice. A composição foi executada em memória; a porta transacional de chamada ainda não foi executada nessa sequência.
