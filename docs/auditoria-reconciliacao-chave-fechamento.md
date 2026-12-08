# Auditoria: reconciliação da chave também pode encerrar o torneio

Base: código local em 07/12/2026. Leitura das entradas do navegador e execução do handler real com transação e gravador simulados, núcleo real e torneio sintético. Nenhum torneio real foi consultado ou alterado.

## Comando observado

`functions-autodraw/index.js::reconcileBracket` aceita uma chamada autenticada de **organizador ou participante**, confere a permissão antes e dentro da transação, relê o torneio e executa, nessa ordem: redistribuição de melhores derrotados à repescagem, criação de rodadas futuras, remoção de rodadas prematuras de Liga, limpeza de vencedores de folga, limpeza de folgas incompatíveis com o elenco, transferência de sobras Rei/Rainha para espera e tentativa de fechamento esportivo. Não recebe uma escolha da correção nem `operationId`; a intenção é inferida do estado fresco. Se algum reparo informar alteração **ou `status` mudar**, grava o agregado e retorna indicadores dos reparos, mais `tournament`. O retorno não tem indicador separado de fechamento.

O navegador pode pedir essa operação ao abrir a chave em `js/views/bracket.js`; o poller da Liga a pede pelo navegador do organizador em `js/views/bracket-logic.js`. O histórico [E05](reforma-etapas-3-4.md) já advertia que abrir a chave não é sempre uma leitura pura. A chamada do poller tem filtro de organização, mas a callable e a abertura da chave aceitam participante.

## Prova dirigida e limite

Primeiro, executei `_maybeFinishElimination` da cópia da Function com fase eliminatória única, uma final sintética já decidida, `status:'active'` e `rulesContractVersion:2`. O núcleo mudou `status` para `finished`, preencheu `finishedAt` e gerou uma linha em `titleAwards`. A mesma execução sem a versão 2 também fechou o torneio, sem premiação.

Depois, executei o corpo literal de `reconcileBracket` com os predicados reais `_isTournamentAdmin` e `_isTournamentParticipant` e o núcleo real. `db.runTransaction`, leitura e gravador foram simulados em memória. Estado fresco: `creatorUid:'org'`, `memberUids:['player']`, uma final decidida e `status:'active'`. A chamada de `outsider` retornou `permission-denied`, sem escrita; a de `player` retornou `changed:true`, alcançou o gravador **uma vez** com `status:'finished'` e um título. A repetição por `player` retornou `changed:false` sem nova escrita. A primeira resposta continha `tournament`; a repetida não continha estado do torneio, e nenhuma continha indicador próprio de fechamento.

Isso prova o caminho do handler até a fronteira de escrita sob essas dependências simuladas. **Não** prova commit Firestore, concorrência, notificação efetiva, resposta do navegador ou incidência em produção.

Os testes `tests/l7-auto-repairs-cf-only.test.js` e `tests/reparo-chave-nao-sobrescreve-placar.test.js` passaram nesta passagem. O primeiro confere por texto que reparos saíram do navegador para a Function; o segundo testa reparo de coluna e preservação de placar. Nenhum dos dois afirma que abrir a chave não finaliza o torneio ou que o recibo identifica tal transição. Nível **P** para handler, autorização, núcleo e chegada ao gravador simulados; **T** para navegador, persistência real e efeitos externos.

## Contrato a fechar

Definir a reconciliação como comando de alteração observável, mesmo quando nasce de uma tela de consulta. Cada subtipo de reparo precisa de pré-condição esportiva, escopo, fatos afetados, autorização e resposta discriminada. Decidir explicitamente se a abertura da chave pode disparar **finalização oficial** com títulos e avisos, ou se deve apenas pedir avaliação e deixar o fechamento em sua porta própria. Em qualquer política, o cliente deve saber que houve fechamento, não apenas `changed:true`; retry após resposta perdida precisa recuperar o estado e não repetir efeitos externos. A prova integrada deve variar participante/organizador, chave íntegra, reparo necessário, resultado final pendente/concluído, fase posterior, múltiplas categorias e repetição do pedido; conferir transação, recibo ou mecanismo equivalente, outbox e documento fresco. A [mistura de escopos no reparo de rodadas](auditoria-reparo-chave-escopo-fase-categoria.md) deve ser resolvida antes de considerar segura essa porta geral.
