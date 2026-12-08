# Rodada extra em classificatória posterior

Leitura do código em 07/12/2026, no commit `3fdd8e90e`. Nenhum torneio real foi lido ou alterado. Esta passagem trata a rodada extra como decisão operacional sobre **uma fase classificatória identificada**, separada de mudar o total planejado na ficha, refazer o sorteio inicial ou avançar uma eliminatória.

## Caminhos encontrados

| Etapa | Fase inicial | Classificatória posterior |
| --- | --- | --- |
| Estado das rodadas | `t.rounds` | `t.phaseRounds[phaseIdx].rounds`, com `pool` e `opponentHistory` próprios |
| Gerador normal | `js/views/bracket-logic.js::_generateNextRound(t)` acrescenta à raiz `t.rounds`. | `_phaseGenNextLeagueRound(t, phaseIdx)` constrói uma visão da fase a partir do seu `pool` e acrescenta no respectivo `phaseRounds`. |
| Pedido manual de rodada extra | `js/views/tournaments-draw.js::_generateExtraRound` calcula `expectedRound` pelo máximo em `t.rounds` e envia apenas `tournamentId`, `expectedRound` e `intentTs`. | O mesmo pedido não inclui `phaseIdx`, revisão da fase nem número observado em `phaseRounds[phaseIdx]`. O texto de confirmação diz “fase atual”. |
| Escrita servidora | `functions-autodraw/index.js::generateExtraTournamentRound` relê o agregado em transação, calcula `max` em `t.rounds`, chama `_generateNextRound(t)` e procura `expectedRound` também em `t.rounds`. | A callable não lê `currentPhaseIndex`/`phaseRounds` para selecionar o gerador nem verifica se a fase corrente é uma classificatória incremental. A porta normal posterior `closePhaseLeagueRound` usa `_phaseGenNextLeagueRound(t, phaseIdx)`; a porta extra não a usa. |

**Conclusão da composição:** para uma classificatória posterior, o pedido de “rodada extra na fase atual” não carrega a identidade da fase; a callable opera a coleção de rodadas da fase inicial. Se houver estado suficiente para `_generateNextRound` produzir jogos, eles são buscados e gravados como rodada da raiz, não como rodada de `phaseRounds[phaseIdx]`. Se o gerador não produzir a rodada esperada, a resposta é `changed:false`. O comportamento concreto de uma partida específica depende do seu elenco e configuração; esta passagem não executou a callable em Firestore.

Há uma proteção válida, mas limitada: a Function confere organização duas vezes, relê o agregado na transação e retorna `changed:false` quando `max >= expectedRound`. Isso deduplica um número de rodada **na raiz**. Não identifica uma intenção por fase, nem comprova que a rodada solicitada pertence à fase corrente. O cliente mostra uma mensagem genérica de “a chave mudou em outro aparelho” quando recebe `changed:false`, inclusive para outras causas.

## Contrato alvo

1. O pedido de rodada extra identifica a fase e sua revisão/rodada esperada. O servidor verifica, na fotografia fresca, que a fase é a atual, classificatória, incremental e compatível com extensão; o fato de existir um botão não autoriza ignorar essa guarda.
2. A nova rodada usa o gerador e o estado próprios da fase escolhida. `t.rounds` e `phaseRounds[i].rounds` não são aliases. Classificação, histórico de adversários, agenda, notificação e conclusão da fase devem ler a mesma rodada materializada.
3. A operação registra um recibo que distingue criada, já existente, fase mudou, fase fechada, configuração incompatível e nenhuma partida elegível. Retry do mesmo pedido não cria duas rodadas, inclusive após transação reexecutada.
4. Uma rodada já sorteada não é substituída. Se a extensão alterar número planejado ou data, essa decisão deve ser explícita e seguir a política de mutabilidade do torneio; uma ação manual não deve mudar outra fase silenciosamente.

## Prova dirigida e limite

`node js/views/phase-brick4.test.js` passou com 38 asserções: a fase posterior incremental guarda rodadas em `phaseRounds[1]` e o driver `_phaseGenNextLeagueRound` produz duas rodadas ali. `node tests/rodada-extra-nao-duplica-nem-sobrescreve.test.js` passou com 7 asserções e `node tests/l7-extra-round-cf-only.test.js` passou: eles conferem autorização, transação, deduplicação e uso de `_generateNextRound` pela porta extra, mas não atravessam `phaseRounds[1]`. Nível **P** para a separação de storage no teste do motor; nível **T** para a composição com a callable de rodada extra. Não houve emulador, navegador ou prova da mutação concreta em uma fase posterior.

Próxima prova necessária: criar duas classificatórias sintéticas com rodadas sucessivas, avançar até a segunda, concluir sua primeira rodada e pedir uma extra. Comparar `t.rounds`, `phaseRounds[1].rounds`, `opponentHistory`, agenda, recibo e classificação antes/depois, inclusive com retry, dois clientes e dois IDs de torneio. Repetir com fase eliminatória corrente e com dados antigos de rodada única.
