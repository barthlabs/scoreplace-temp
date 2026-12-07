# Placar ao vivo: fonte, vitrine e plateia

Leitura do código local em 07/12/2026, após `a56bea64f`: `js/views/bracket-ui.js`, `js/views/live-now.js`, `firestore.rules` e `tests/ao-vivo-agora.test.js`. Não foram consultadas partidas reais, Rules publicadas ou emulador.

## Intenção e comportamento observado

O primeiro ponto põe uma partida casual ou de torneio na seção “Ao vivo agora”; o espectador apenas assiste. Torneio privado restringe a plateia. `liveScores/{id}` é uma projeção de leitura, distinta da sala casual e do resultado oficial. O frescor de 60 segundos e a batida de 20 segundos indicam presença, não confirmam placar.

`_syncLiveState` chama `_lnSync()` antes de agendar o update de `casualMatches` em 300 ms. `_lnSync` marca `_lnPub=true`, publica sem aguardar a Promise e inicia a batida. O primeiro ponto pode aparecer na vitrine antes de ser persistido na sala. Os pontos seguintes também são escritos independentemente: vitrine em 600 ms e sala em 300 ms. No encerramento, `_saveResult` e `_liveNowFinish` não compartilham recibo. A [auditoria do fechamento](auditoria-fechamento-casual.md) mostra um caminho em que a escrita da sala falha e parece bem-sucedida ao cliente; a vitrine pode continuar anunciando esse placar se sua própria escrita funcionar.

## Contraexemplo e autorização

Executei `live-now.js` em VM com Firestore simulado e UID sintético `writer`. `_liveNowPublish` recebeu `kind:'tournament'`, `tournamentId:'private'`, `audience:['*']` e `state:{isFinished:true,winner:1,pointLog:[{p:1}]}`. Produziu uma escrita em `liveScores`, com `status:'live'` e plateia pública, sem acessar a fonte. Isso prova o escritor JS isolado, não a aceitação pelo servidor.

A Rule de `liveScores` permite criação por qualquer autenticado que declare `createdBy` igual ao próprio UID. Ela não confere existência do torneio ou da sala, participação, autoria do placar, `state` ou `audience`; no update confere apenas o `createdBy` antigo. Logo, a Rule versionada não vincula a projeção ao fato esportivo nem à privacidade do torneio. A UI calcula a plateia privada, mas esse cálculo no navegador não é autorização. Como a leitura usa `audience` do próprio documento, `['*']` permite leitura pública. A aceitação integrada precisa de prova no emulador.

Se a primeira publicação falhar, `_liveNowPublish` devolve `null`, mas `_lnPub` permanece `true` e a batida começa. Os próximos `_liveNowTouch` fazem `set(...,{merge:true})` sem `createdBy`. Se o documento não existir, a Rule de criação rejeita esses patches; o fluxo não tenta publicar o cabeçalho de novo. O teste existente cobre o primeiro ponto e a plateia calculada no cliente, não essa recuperação nem a Rule.

O ID normalizado também pode colidir: `_liveNowId('casual','a/b')` e `_liveNowId('casual','a.b')` foram iguais no VM. Isso só afeta salas reais se IDs distintos desse formato forem aceitos pela fonte; não há essa prova aqui.

## Contrato e provas pendentes

1. Vincular a projeção a uma fonte identificada e a um emissor autorizado; provar a plateia a partir do torneio, sem aceitar sua declaração pelo navegador.
2. Distinguir ponto mostrado, ponto persistido e resultado oficial. A vitrine não determina avanço, histórico nem estatísticas.
3. Recuperar a publicação inicial após falha, definir idempotência da chave e impedir que uma batida mantenha jogo sem emissor autorizado.
4. Executar emulador com criação forjada de torneio privado, dono legítimo, documento antigo sem `audience`, publicação inicial rejeitada, falha da sala, concorrência e conclusão. Conferir espectador e TV.

Esta auditoria não altera produto nem Rules. A publicação atual das Rules e o comportamento de produção não foram verificados.
