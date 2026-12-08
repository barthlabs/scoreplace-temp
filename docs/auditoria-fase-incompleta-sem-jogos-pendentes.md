# Fase incompleta sem jogo pendente

Base: commit `d28db8c71`, 08/12/2026. Passagem por leitor de fase, comando de avanço do cliente e decisor do servidor. Usei uma fase sintética em memória; não houve Firestore, navegador nem mudança do produto.

## Estados que o código distingue

`js/views/phases-engine.js::phaseComplete` só libera a liga incremental em `phaseRounds[i]` quando a quantidade de rodadas materializadas alcança `phases[i].rounds` **e** os jogos existentes estão resolvidos. `pendingMatches` lista jogos existentes sem vencedor. Portanto, uma fase pode estar incompleta por faltar uma rodada que ainda não tem jogos: `phaseComplete:false` com `pendingMatches:[]` é estado válido. `pendingIrrelevantForAdvance` e `pendingSeedOnlyForAdvance` só tratam pendências existentes sob condições estritas.

`advanceMultiPhase` no cliente junta todos os casos restantes em um alerta: **“Conclua todos os jogos da fase atual antes de avançar.”** A callable `advanceTournamentPhase` usa `phase-pending-decision-core::decide` sobre o agregado fresco e devolve `phase-incomplete`; não interpreta ausência de jogo pendente como conclusão. `closePhaseLeagueRound` é uma porta distinta para gerar rodada incremental; a [auditoria de rodada além do plano](auditoria-rodada-posterior-alem-do-plano.md) já mostrou guardas que ainda faltam nessa porta.

A passagem complementar pelo renderer confirmou que o botão de encerrar e gerar a próxima rodada aparece com uma de duas rodadas resolvida, mas também com as duas de duas já resolvidas. Portanto, a ação apropriada para o primeiro estado existe, enquanto o mesmo comando continua oferecido no estado em que deveria respeitar o teto do plano.

## Prova dirigida

Montei três fases sintéticas, com a fase 1 configurada para duas rodadas. Em `phaseRounds[1]` coloquei somente a rodada 1 com um jogo decidido e `currentPhaseIndex:1`. Os leitores e o decisor reais retornaram:

| Leitura | Resultado |
| --- | --- |
| `phaseComplete(t)` | `false` |
| `pendingMatches(t)` | `[]` |
| `pendingIrrelevantForAdvance(t)` / `pendingSeedOnlyForAdvance(t)` | `false` / `[]` |
| Decisor do servidor | `{ok:false, reason:'phase-incomplete'}` |

Chamei `window._advanceMultiPhase` real do harness com esse torneio no AppStore. O alerta capturado foi “Fase incompleta — Conclua todos os jogos da fase atual antes de avançar.” A pessoa não tem jogo a concluir; falta **gerar a segunda rodada**. `tests/phase-pending-irrelevant.test.js` e `js/views/phase-brick4.test.js` passaram; o segundo prova que uma de duas rodadas deixa a fase incompleta, mas não cobre a instrução mostrada pelo comando.

## Contrato alvo verificável

1. O estado de uma fase deve informar separadamente rodadas planejadas, geradas e resolvidas; jogos pendentes; desempate pendente; possibilidade de dispensa; e próxima ação permitida. “Fase incompleta” não é motivo suficiente para instruir “conclua jogos”.
2. Se faltam rodadas, a UI orienta a gerar a próxima rodada pela porta autorizada, com o escopo e os limites do plano. Se há partidas sem resultado, apresenta essas partidas. Se há ambos, informa as duas tarefas na ordem exigida. A decisão é recalculada no servidor sobre estado fresco.
3. Regressão: zero, uma de duas e duas de duas rodadas; jogo pendente na rodada atual; folga; fase 0 e fase posterior; rodada histórica; mudança de plano após publicação; mesmo cenário em dois IDs sintéticos. Validar texto e ação no navegador e a transação no emulador.

Nível **P** para leitores, decisor e alerta no harness com cenário sintético; **T** para `closePhaseLeagueRound` e callable de avanço. Sem prova integrada ou incidência em torneio real.
