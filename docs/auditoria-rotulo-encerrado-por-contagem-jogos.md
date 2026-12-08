# Rótulo de encerrado derivado da contagem de jogos

Base: commit `c37bf5bbf`, 08/12/2026. Leitura do plano de partidas e dos leitores da interface, com execução isolada do cálculo em torneios sintéticos. Não houve Firestore, navegador, torneio real ou alteração do produto.

## Trilha observada

`js/views/tournaments-utils.js::_tournamentGamesPlan` considera `complete:true` quando seu indicador `allMaterialized` permanece verdadeiro, existe pelo menos um jogo planejado e a quantidade de jogos com vencedor iguala o total. Para fases até o índice atual, esse indicador não revalida se cada fase foi materializada. `_tournamentResultsComplete` só aplica o sinal a uma classificatória com plano intercalado e fase eliminatória. O cálculo não lê `status`, `titleAwards`, decisões de desempate ainda não jogadas nem o ato de finalização oficial.

Em `js/views/tournaments.js`, o cartão define `isFinished` por `status:'finished'`, `_finished:true` **ou** `_tournamentResultsComplete(t)`. Esse booleano produz `🏆 Encerrado` e oculta a ação de adicionar à agenda. Já `js/views/todos-torneios.js::_balde` põe o item no grupo “Encerrado” somente se `status === 'finished'`. Assim, as duas listas podem apresentar estados diferentes para o mesmo documento ainda `in_progress`.

`js/views/bracket.js::_bracketOperationsRefresh` também desmonta a faixa operacional quando `_tournamentResultsComplete(t)` é verdadeiro, mesmo que a finalização oficial ainda não tenha ocorrido. A faixa tem outros requisitos de visibilidade; esta leitura demonstra apenas a guarda de encerramento.

## Prova dirigida

Executei as funções reais do trecho de `tournaments-utils.js` em VM, com `_getTournamentProgress` dublado apenas para devolver a contagem dos dois jogos sintéticos. Torneio com plano intercalado, classificatória e eliminatória materializadas, `currentPhaseIndex:1`, `status:'in_progress'` e nenhum `titleAwards`:

| Resultados | Plano | `_tournamentResultsComplete` | Predicado `isFinished` do cartão |
| --- | --- | --- | --- |
| 2 de 2 jogos com vencedor | `complete:true` | `true` | `true` |
| 1 de 2 jogos com vencedor | `complete:false` | `false` | `false` |

O rótulo e a desmontagem da faixa foram rastreados pelo código, sem renderização de DOM. A sonda demonstra a divergência de predicados; não prova que um torneio real tenha permanecido nesse intervalo, nem que os dois jogos bastem para um título válido. Uma decisão de desempate não jogada ou a reconciliação assíncrona podem mudar o estado esportivo depois da contagem.

## Contrato alvo verificável

1. Separar **jogos contabilizados** de **encerramento oficial** nos nomes e nas mensagens. Um cartão pode dizer “Todos os jogos previstos têm resultado” sem afirmar “🏆 Encerrado” enquanto a finalização esportiva não estiver confirmada.
2. Lista geral, detalhe, progresso e faixa operacional devem derivar o mesmo estado público de uma regra autoritativa. A contagem pode informar progresso e elegibilidade para finalizar, mas não deve substituir a decisão de títulos e pendências.
3. Testar classificação + eliminatória com todos os resultados, desempate pendente, título pendente, fechamento oficial, abandono automático e reabertura. Conferir rótulos das duas listas e ações disponíveis usando dois IDs sintéticos e leitores reais em navegador/emulador.

Nível **P** para as funções do plano executadas e **T** para cartões e faixa operacional. Não há prova integrada nem incidência medida.
