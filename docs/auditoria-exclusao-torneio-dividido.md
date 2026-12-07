# Exclusão de conta diante de torneio dividido

Base: leitura estática do commit `c82ef49c8` em 07/12/2026 e contraexemplo sintético de `functions/delete-account-guard-core.js`. Nenhuma conta ou torneio real foi consultado ou alterado.

## Forma atual dos dados e caminho da exclusão

`functions-autodraw/tournament-create.js` cria torneios com partes pesadas separadas: os arrays da raiz começam vazios, `_semPesados` identifica a parte externa e `_nPartes` registra a quantidade. Na exclusão de conta, `functions/index.js::deleteAccount` consulta `tournaments` por `creatorUid`, `organizerUid` e `memberUids`, mas passa apenas `d.data()` da **raiz** a `torneiosQueBloqueiam`. O núcleo procura jogos em `rounds`, `matches` e `thirdPlaceMatch` embutidos; ele não consulta `_semPesados`, `_nPartes` ou a subcoleção `matches`.

Após a guarda, `cleanParticipantTournament` relê e grava a raiz em transação. `findUidPaths`, `hasPlayedMatches`, `stripNamesInMatches` e `purgeUidEverywhere` recebem esse documento raiz. A rotina não lê nem escreve documentos físicos de `matches`. `_anonymizeCanonicalRegistrations` percorre `collectionGroup('registrations')` em etapa separada, mas não anonimiza por si os jogos físicos. Assim, transação fresca da raiz evita perda de atualização **na raiz**, sem conferir a integridade das partes externas.

## Contraexemplo local

Usei UID sintético `uid-exemplo`, raiz de torneio ativo com `memberUids` contendo o UID, `matches:[]`, `_semPesados:['matches']`, `_nPartes.matches=1`, e um jogo físico ainda sem vencedor com esse UID em `team1Uids`.

| Entrada ao núcleo | `temJogoPendente` | Torneios bloqueadores |
| --- | --- | ---: |
| Somente a raiz, como no censo de `deleteAccount` | `false` | 0 |
| A mesma raiz com o jogo físico hidratado | `true` | 1 |

O resultado prova que a forma dos dados pode mudar a decisão da guarda sem mudar o fato esportivo. Não prova que uma exclusão real terminou, pois a Function completa, a transação, Rules e tarefas posteriores não foram executadas. O teste atual de `cleanParticipantTournament` usa participantes embutidos e verifica releitura da raiz; não cobre partida física em subcoleção.

## Contrato a fechar

1. **Guarda autoritativa.** Para cada torneio candidato, ler no mesmo critério a partida física atual, inclusive partes divididas, e distinguir jogo pendente, resultado parcial, W.O., BYE, torneio encerrado e fase futura. Falha de hidratação deve impedir exclusão, não ser interpretada como ausência de jogo.
2. **Saída esportiva.** Se há jogo ainda exigível, a pessoa precisa executar uma saída explícita que produza o efeito esportivo e avise a organização antes da exclusão. A regra deve operar por UID canônico e por jogo físico, independentemente do nome do torneio.
3. **Limpeza íntegra.** Depois de liberada a exclusão, anonimizar inscrição, nomes/slots de jogos físicos, projeções, histórico e derivados necessários, preservando resultados de terceiros. Toda parte externa precisa de recibo e possibilidade de retomada; uma gravação da raiz não a modifica.
4. **Concorrência.** Provar que novo sorteio ou avanço entre censo, guarda, limpeza e lápide não transforma uma decisão antiga em autorização. O teste deve incluir torneio inteiro legado e torneio dividido novo, com perda de resposta/retry.

## Limite da prova

O contraexemplo chama apenas o núcleo de guarda. A ausência de leitura das partes físicas na limpeza foi verificada por leitura do handler e do núcleo; o efeito final sobre dados persistidos requer teste de integração no emulador. Os testes de exclusão existentes passaram em outros cenários, mas não fecham esta lacuna.
