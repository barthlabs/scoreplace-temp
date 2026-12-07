# Fusão de contas e referências de torneio

Base: leitura estática do commit `069a0b216` em 07/12/2026 e execução sintética de `functions/uid-sweep.js`. O fluxo explícito `_mergeAccountsKeepOlder` chama `_executeMergeInterno`, que passa por `_repairTournaments`; a antiga `_executeMerge` genérica está desativada. Nenhuma conta ou inscrição real foi fundida nesta passagem.

## Autoridades e escritas localizadas

| Camada | Comportamento observado | Limite |
| --- | --- | --- |
| Raiz do torneio | `_repairTournaments` lista as raízes e troca UID com `uid-sweep.remapUid`. Só monta atualização quando a raiz mudou. | A raiz dividida pode não conter o UID que ainda existe numa inscrição retirada ou partida histórica. |
| Subcoleções do torneio | `_sweepTournamentSubcollections` percorre subcoleções, renomeia documento cujo ID é o UID e remapeia UID no conteúdo, inclusive `registrations` e jogos físicos. Exclui `results`/`resultsSandbox` por serem histórico. | A chamada está **depois de `if (!changed) continue`** em `_repairTournaments`: subcoleção com UID antigo não é examinada quando a raiz não muda. Erros por subcoleção são capturados e não abortam a fusão. |
| Varredura geral | `_sweepAllCollectionsByUid` usa `db.listCollections()` para coleções de topo, com exclusões explícitas para dados com tratamento próprio. | Não percorre subcoleções de torneio nem substitui a etapa acima. Também trata falhas por coleção como best effort. |
| Lápide e reversão | Depois das varreduras, `_executeMergeInterno` grava `mergeUndo` a partir das mudanças anotadas e marca o UID absorvido com `mergedInto`. | Uma falha capturada na varredura das subcoleções não entra nas anotações e não impede `mergeUndo.completo:true` nem a lápide. “Completo” prova que o log gravou as alterações conhecidas, não que todas as referências foram encontradas. |

## Contraexemplo local

No núcleo puro, usei uma raiz sintética com `memberUids:['keep']`, arrays separados vazios e `_nPartes.matches=1`; uma inscrição `withdrawn` com `participantUid:'drop'`; e um jogo físico histórico com `p1Uid:'drop'`. `remapUid(root,'drop','keep').changed` foi `false`, enquanto a inscrição e o jogo retornaram `true`. Logo, o `continue` da rotina de torneios pula a única função que poderia reescrever essas duas referências. A hipótese de inscrição retirada é compatível com `canonical-registration-boundary-core.memberUids`, que exclui `status:'withdrawn'` do índice da raiz.

Executei também o corpo real de `_repairTournaments` em VM, com banco falso e uma sonda no helper de subcoleções: raiz sem UID antigo resultou em **0 chamadas** ao helper; raiz com o UID em `memberUids` resultou em **1 chamada**. Isso verifica o desvio na função orquestradora, sem depender apenas da leitura do `continue`.

Isso prova a condição de desvio no código e no núcleo, não que uma fusão real tenha produzido o estado: outros campos da raiz poderiam conter o UID e tornar `changed=true`. Os testes localizados de `_sweepTournamentSubcollections` chamam a função diretamente; isso não prova que `_repairTournaments` a invoca em toda raiz relevante.

## Contrato a fechar

1. O censo de referências deve considerar raiz **e** subcoleções canônicas, mesmo sem UID na raiz. Documento histórico, inscrição retirada e partida física continuam fatos ligados à pessoa; a lápide não é uma migração desses dados.
2. Planejar conflito quando as duas contas possuem inscrições no mesmo torneio/categoria. A identidade da inscrição, pagamento e histórico devem ser preservados ou conciliados explicitamente; simples troca de UID pode criar duplicidade inválida.
3. Marcar fusão como concluída somente após verificar as escritas essenciais e as projeções exigidas; falhas em `registrations` ou `matches` precisam de retry/recibo e estado visível. A possibilidade de desfazer exige log fiel das alterações realmente aplicadas.
4. Após a fusão, provar em duas formas de torneio que `memberUids`, inscrição canônica, jogo físico, histórico de resultado e consultas do usuário apontam à mesma identidade viva. O índice da raiz é projeção, não substituto da inscrição.

## Limite da prova

O contraexemplo executa `uid-sweep` e `_repairTournaments` isolada com banco falso; fluxo completo de fusão, concorrência, rollback e Firestore não foram exercitados. Os `catch` foram verificados por leitura do handler. Não houve alteração de código do produto.
