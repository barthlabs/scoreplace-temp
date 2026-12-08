# Aviso de nova fase após o avanço

Base: leitura do checkout em 07/12/2026, depois de `874f7fd59`. Escopo: `functions-autodraw/index.js::advanceTournamentPhase` e `_notifyAdvancedPhase`. Apenas UIDs e torneio sintéticos; nenhuma mensagem real foi enviada.

## Fato, entrega e recibo observados

`advanceTournamentPhase` materializa e grava a fase dentro de `db.runTransaction`. Depois que essa Promise resolve, o handler chama `await _notifyAdvancedPhase(...)` antes de devolver `out` (`index.js:8149-8155`). A notificação não faz parte da transação nem de uma outbox criada nela. O helper percorre os UIDs de `t.participants`, consulta perfis, grava `users/{uid}/notifications/phase-{tId}-{phaseIndex}` e enfileira e-mail com `_queueDrawEmail`.

O ID fixo estabiliza o endereço do aviso in-app, mas cada `.set(..., {merge:true})` grava novamente `read:false` e `createdAt`. `_queueDrawEmail` usa `.add()` com ID novo; seu `sentTo` é um `Set` criado em cada invocação e só deduplica endereços durante aquela execução. Erros de `.add()` são capturados e apenas registrados no log; erros de consulta de perfis ou escrita do aviso in-app não são capturados pelo helper.

## Prova dirigida

Executei o corpo real de `_notifyAdvancedPhase` em VM com duas pessoas sintéticas (`u1`, `u2`), perfis simulados, gravador in-app simulado e fila substituída. A escrita de `u2` lançou erro após o aviso e o e-mail de `u1`: a função rejeitou, deixou somente `u1` avisado e uma tentativa de e-mail. Marquei o aviso de `u1` como lido e executei o mesmo helper outra vez, agora sem falha: o aviso existente voltou a `read:false`, `createdAt` mudou e houve duas novas tentativas de e-mail, uma delas para `u1`.

Nível **P** apenas para o helper e seus ramos com dependências simuladas; nível **T** para a ordem do handler. Não executei a transação real, Firestore Rules, digest, provedor, push ou retry da callable. O código mostra que uma falha do helper pode rejeitar a chamada **depois** de o avanço ter sido gravado; a prova não quantifica frequência ou incidência real. Uma nova chamada normal da callable não é automaticamente replay do mesmo evento: o índice da fase já mudou e o gate esportivo pode recusá-la.

## Contrato para a reconstrução

1. O avanço deve produzir um fato e recibo estáveis no mesmo commit. A entrega por destinatário/canal deve ser recuperável separadamente, com estado explícito de tentativa e sem transformar falha de comunicação em dúvida sobre o avanço esportivo.
2. Reprocessar o mesmo evento não pode desmarcar aviso já lido, alterar artificialmente sua criação ou gerar e-mails duplicados. Deduplicação local de uma execução não substitui chave persistida por evento, destinatário e canal.
3. O retorno ao organizador precisa distinguir fase gravada de avisos pendentes/falhos. Provar em emulador falha antes da primeira entrega, falha no segundo destinatário, retry após commit, preferências alteradas e dois IDs de torneio sintéticos. Conferir tanto caixa quanto fila/digest e status do torneio.

Esta passagem amplia [a spec de comunicações](spec-notificacoes-comunicacoes.md) e o [contrato de transições](spec-estados-transicoes-fases.md); não implica que todos os outros produtores de aviso compartilhem este caminho.
