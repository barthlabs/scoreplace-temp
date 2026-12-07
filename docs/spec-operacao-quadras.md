# Operação de quadras: contrato reconstruído

Leitura estática e testes locais em 07/12/2026. Esta especificação trata da execução de jogos já materializados. A [agenda configurável](spec-agenda-configuravel.md) planeja horários e capacidade; a chamada, a ocupação e a liberação registram fatos da operação. Não se infere uma regra a partir do nome ou ID do torneio.

## Estados e comandos observados

| Fato ou ação | Persistência e autoridade | Efeito observado |
| --- | --- | --- |
| Quadra atribuída | `match.court`; `assignMatchCourt` exige conta autenticada e organização ou árbitro confirmado. Em sandbox também exige proprietário. | Uma atribuição pode apontar para quadra ainda ocupada: prepara a próxima chamada sem substituir o jogo atual. Mudar uma reserva no mesmo horário pode remanejar outra reserva futura. |
| Chamada confirmada | `assignMatchCourt(confirmCall:true)` grava `courtCalledAt` e incrementa `courtState/main.revision` na transação. `courtClockBaseAt` é âncora ajustável do relógio. | Exige quadra, lados definidos na eliminatória e ausência de atleta em outro jogo ativo. Chamada repetida conserva a hora. A grade orienta a fila, mas o servidor permite chamada manual fora do horário previsto. Em certas séries Rei/Rainha, o primeiro jogo pendente do grupo deve vir antes dos outros. |
| Ocupação | `js/domain/court-occupancy.js::occupiesCourt` usa quadra mais chamada, início ou placar parcial; resultado final encerra ocupação. `courtState.released[matchId]` retira o jogo da lista ativa. | O servidor consulta jogos da chave e desempates de fase antes de chamar ou mover. Transferência de jogo ativo conserva carimbos e requer origem atual quando já há jogo. Troca com outra quadra ocupada exige `swapWithMatchId`. |
| Adiamento antes da chamada | `endMatchOnCourt(action:'postpone')` exige `expectedRevision` igual à revisão persistida, jogo elegível ainda sem chamada/placar e `operationId`. `postponed` é fila; `postponedReady` marca retorno. | Ao chamar outro jogo, o primeiro adiado sai de `postponed` e entra em `postponedReady`. A tela reordena a proposta de próximo confronto. Isso não muda resultado nem a agenda publicada. |
| Liberação sem placar | `endMatchOnCourt(action:'release')` grava `courtState.released`, revisão e evento em `courtReleases`; não fabrica vencedor. | O jogo vai para placares pendentes. Exige que tenha sido chamado/começado, esteja na quadra e não tenha resultado ou placar parcial. Há caminho de liberação de bloco de três jogos Rei/Rainha com guardas próprios e verificação de capacidade operacional da versão publicada. |
| Restauração e cancelamento | `restore` retira `released`, confere quadra livre e desloca `courtClockBaseAt` para excluir a pausa; `cancel-call` apaga carimbos de chamada e início antes do prazo. | O prazo de cancelamento é chamada + aquecimento + cinco minutos de jogo. Cada ação deixa evento de auditoria e incrementa revisão. `series-mode` altera encerramento em bloco apenas pela organização, com revisão da série. |
| Resultado oficial | A aplicação de resultado lê `courtState` na mesma transação e limpa marcador de liberação do jogo; `_courtReleaseEventsAfterResult` registra a última saída de uma quadra quando um jogo ativo termina. | Resultado e liberação são eventos diferentes. O resultado não deve deixar um `restore` antigo reocupar quadra. A [spec de resultado](spec-resultado-oficial.md) cobre placar, consenso e derivados. |

`firestore.rules` permite leitura de `courtState` e `courtReleases` a quem pode ler dados do torneio e nega escrita direta do navegador. As callables usam `operationReceipts` para repetir a mesma operação sem reaplicá-la; `endMatchOnCourt` exige `operationId`. `invoker:'public'` abre o transporte, mas não substitui as verificações de autenticação e papel na Function.

## Contrato alvo verificável

1. **Planejamento e execução separados.** A configuração define quadras, tempos e ordem desejada; a operação registra o que de fato aconteceu. Divergência entre agenda e chamada deve ficar visível sem reescrever silenciosamente o plano.
2. **Uma ocupação por quadra e pessoa.** Reserva futura pode coexistir com ocupante atual; confirmar chamada precisa resolver ocupação e conflito de participantes na mesma transação. Toda quadra atribuída ou chamada deve pertencer ao conjunto configurado para o torneio, salvo migração histórica explicitamente validada.
3. **Estados explícitos.** Atribuído, chamado, ativo, adiado, liberado aguardando placar, terminado e restaurado têm transições próprias. Liberar sem placar não equivale a terminar o jogo; cancelar chamada não equivale a adiar.
4. **Concorrência e repetição.** Revisão da fila, origem da transferência e recibo da operação impedem aplicar uma intenção stale ou duplicada. O UI deve reagir a conflito relendo o estado autoritativo.
5. **Auditoria e relógio.** Chamada, liberação, substituição, restauração e cancelamento preservam autoria e instante. A pausa em placares pendentes não conta como tempo jogado. Uma mudança de quadra durante jogo conserva o relógio original.

## Divergências e provas pendentes

- **Pertencimento da quadra.** No trecho de `assignMatchCourt` examinado, `courtNames.includes(court)` aparece apenas no ramo `activeMove`. Uma atribuição inicial ou chamada nova recebe uma string `court` de até 120 caracteres sem essa checagem local; é preciso testar a callable completa e os validadores compartilhados para determinar se alguma outra camada a rejeita. Este é um risco localizado, não prova de que já exista dado inválido.
- **Dia da chamada.** A UI indica e bloqueia chamadas fora do dia previsto, enquanto o comentário da Function diz que a grade não bloqueia chamada manual. Definir expressamente se a restrição de dia é política rígida configurável, recomendação ou apenas conveniência da tela; testar cliente e servidor juntos.
- **Bloco Rei/Rainha.** A operação contém caminhos especiais para séries de três jogos e um dia de agenda. Precisam de contrato baseado em formato/estado, com cenário equivalente em IDs distintos, e matriz de compatibilidade com séries de tamanhos diferentes; não usar o nome de um evento como regra.
- **Integração.** Os testes locais exercitam módulos compartilhados e trechos da Function, mas não comprovam transações simultâneas contra Firestore, Rules, recibos e `courtReleases` no emulador. Testar chamada concorrente, adiamento com revisão antiga, resultado após liberação, restauração com quadra ocupada e replay da mesma operação.

## Evidência desta passagem

Lidos `functions-autodraw/index.js::assignMatchCourt`, `::endMatchOnCourt`, a transação de resultado e `_courtReleaseEventsAfterResult`, `js/domain/court-occupancy.js`, `next-match.js`, `match-timing.js`, `js/views/bracket.js` e `firestore.rules`. Passaram `tests/court-occupancy.test.js`, `next-match-available.test.js`, `postpone-next-match.test.js`, `controle-relogio-quadra.test.js`, `chamada-quadra-sandbox.test.js` e `atribuir-quadra-nao-sobrescreve-placar.test.js`. Nenhum torneio real nem emulador foi alterado ou executado nesta passagem.
