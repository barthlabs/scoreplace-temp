# Aviso de proposta pendente liberado mas não entregue

Base: commit `c1c392fee`, 08/12/2026. Leitura do produtor, agendador e entregador de `notificationOutbox`, com execução isolada do callback real. Não houve Firestore, provedor de e-mail, navegador, destinatário ou torneio real.

## Trilha observada

`_aplicaPlacarNaTransacao` escreve `match-pending-approval` com `dispatchStatus:'pending'`, `consolidationRevision` e prazo de uma hora. `releasePendingScoreApprovalNotifications` relê o jogo quando o prazo vence e, se a proposta continua pendente, grava `dispatchStatus:'ready'` no mesmo item para acordar `deliverScoreNotification`.

No entregador, o primeiro filtro de um item com revisão exige `ready` para `match-pending-approval`. Após a releitura do próprio item, o segundo filtro exige `pending` para **todos** os tipos com revisão. A transição legítima `pending → ready` satisfaz o primeiro filtro e falha no segundo. O item original `pending` falha já no primeiro. Assim, sem uma alteração concorrente não prevista, nenhum dos dois eventos alcança a etapa que lê destinatários e grava notificações pessoais/e-mail.

## Prova dirigida

Extraí o callback real `deliverScoreNotification` para VM, com `onDocumentWritten` substituído somente por um registrador e a referência do item por um dublê que devolve o mesmo documento. Para `match-pending-approval` com revisão estável:

| `dispatchStatus` no evento e na releitura | Leituras do item | Resultado observado |
| --- | --- | --- |
| `pending` | 1 | Retorno no filtro que exige `ready` |
| `ready` | 2 | Retorno no filtro posterior que exige `pending` |

Nenhum cenário chegou à consulta de destinatários. O teste existente `tests/notificacao-placar-estruturado.test.js` passou, mas verifica a presença dos trechos de código; não executa a transição `pending → ready` nem o callback. A prova da VM não mede gatilhos reais, retries ou quantidade de avisos que ficaram em `ready` na base.

## Contrato alvo verificável

1. O estado liberado após uma hora deve atravessar a validação de revisão e a releitura do jogo, e então gerar no máximo uma entrega por evento e destinatário. Um evento anterior, aprovado, contestado ou reaberto antes do prazo deve ser suprimido.
2. Os filtros antes e depois da espera precisam aceitar a **mesma transição válida**; a revisão protege contra substituição, e o estado protege contra reenvio. Não declarar aviso entregue somente porque o agendador escreveu `ready`.
3. Regressão com relógio controlado: proposta ainda pendente após uma hora, aprovação antes do prazo, reabertura, substituição de revisão, duas invocações concorrentes e retry após falha de entrega. Verificar item da outbox, caixa pessoal e fila de e-mail no emulador com IDs sintéticos.

Nível **P** para o callback executado até os retornos com item estável e **T** para agendador/Firestore/entrega integrados. Não há incidência medida.
