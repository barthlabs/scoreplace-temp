# Rodada extra em classificatória posterior

Leitura do código em 07/12/2026, no commit `3fdd8e90e`. Nenhum torneio real foi lido ou alterado. Esta passagem trata a rodada extra como decisão operacional sobre **uma fase classificatória identificada**, separada de mudar o total planejado na ficha, refazer o sorteio inicial ou avançar uma eliminatória.

## Caminhos encontrados

| Etapa | Fase inicial | Classificatória posterior |
| --- | --- | --- |
| Estado das rodadas | `t.rounds` | `t.phaseRounds[phaseIdx].rounds`, com `pool` e `opponentHistory` próprios |
| Gerador normal | `js/views/bracket-logic.js::_generateNextRound(t)` acrescenta à raiz `t.rounds`. | `_phaseGenNextLeagueRound(t, phaseIdx)` constrói uma visão da fase a partir do seu `pool` e acrescenta no respectivo `phaseRounds`. |
| Pedido manual de rodada extra | `js/views/tournaments-draw.js::_generateExtraRound` calcula `expectedRound` pelo máximo em `t.rounds` e envia apenas `tournamentId`, `expectedRound` e `intentTs`. | O mesmo pedido não inclui `phaseIdx`, revisão da fase nem número observado em `phaseRounds[phaseIdx]`. O texto de confirmação diz “fase atual”. |
| Escrita servidora | `functions-autodraw/index.js::generateExtraTournamentRound` relê o agregado em transação, calcula `max` em `t.rounds`, chama `_generateNextRound(t)` e procura `expectedRound` também em `t.rounds`. | A callable não lê `currentPhaseIndex`/`phaseRounds` para selecionar o gerador nem verifica se a fase corrente é uma classificatória incremental. A porta normal posterior `closePhaseLeagueRound` usa `_phaseGenNextLeagueRound(t, phaseIdx)`; a porta extra não a usa. |

**Conclusão da composição:** para uma classificatória posterior, o pedido de “rodada extra na fase atual” não carrega a identidade da fase; a callable opera a coleção de rodadas da fase inicial. Em um cenário sintético executado abaixo, `_generateNextRound(t)` acrescentou uma rodada à raiz e deixou `phaseRounds[1]` intacto. Quando o gerador não produz a rodada esperada, a callable retorna `changed:false`. O comportamento de outros elencos e configurações, assim como a escrita transacional, ainda precisa de prova.

Há uma proteção válida, mas limitada: a Function confere organização duas vezes, relê o agregado na transação e retorna `changed:false` quando `max >= expectedRound`. Isso deduplica um número de rodada **na raiz**. Não identifica uma intenção por fase, nem comprova que a rodada solicitada pertence à fase corrente. O cliente mostra uma mensagem genérica de “a chave mudou em outro aparelho” quando recebe `changed:false`, inclusive para outras causas.

## Contrato alvo

1. O pedido de rodada extra identifica a fase e sua revisão/rodada esperada. O servidor verifica, na fotografia fresca, que a fase é a atual, classificatória, incremental e compatível com extensão; o fato de existir um botão não autoriza ignorar essa guarda.
2. A nova rodada usa o gerador e o estado próprios da fase escolhida. `t.rounds` e `phaseRounds[i].rounds` não são aliases. Classificação, histórico de adversários, agenda, notificação e conclusão da fase devem ler a mesma rodada materializada.
3. A operação registra um recibo que distingue criada, já existente, fase mudou, fase fechada, configuração incompatível e nenhuma partida elegível. Retry do mesmo pedido não cria duas rodadas, inclusive após transação reexecutada.
4. Uma rodada já sorteada não é substituída. Se a extensão alterar número planejado ou data, essa decisão deve ser explícita e seguir a política de mutabilidade do torneio; uma ação manual não deve mudar outra fase silenciosamente.

## Prova dirigida e limite

`node js/views/phase-brick4.test.js` passou com 38 asserções: a fase posterior incremental guarda rodadas em `phaseRounds[1]`. Em uma execução adicional no Node, carreguei os módulos reais usados pelo teste, montei oito pessoas sintéticas, uma rodada na raiz, duas fases classificatórias e avancei com `materializeNextPhase`. A saída foi `currentPhaseIndex=1`; `_phaseGenNextLeagueRound(t,1)` preservou uma rodada na raiz e criou `phaseRounds[1].rounds.length=1`. Chamar então `_generateNextRound(t)` — o gerador usado pela callable manual — deu `rootDelta=1`, `phase1Delta=0`, com `rootLast.round=2`. O cenário prova o destino da mutação do motor para essa entrada, sem executar o handler nem persistência.

`node tests/rodada-extra-nao-duplica-nem-sobrescreve.test.js` passou com 7 asserções e `node tests/l7-extra-round-cf-only.test.js` passou: eles conferem autorização, presença da transação, deduplicação e uso de `_generateNextRound` pela porta extra, mas não atravessam `phaseRounds[1]`. Nível **P** para a mutação em memória no cenário sintético; nível **T** para a ligação à callable. Não houve emulador, navegador nem escrita Firestore.

Próxima prova necessária: atravessar a callable no emulador com duas classificatórias sintéticas, avançar até a segunda, concluir sua primeira rodada e pedir uma extra. Comparar `t.rounds`, `phaseRounds[1].rounds`, `opponentHistory`, agenda, recibo e classificação antes/depois, inclusive com retry, dois clientes e dois IDs de torneio. Repetir com fase eliminatória corrente e com dados antigos de rodada única.
