# Ocupar placeholder depois de jogo concluído

**Base:** leitura e corpo real de `occupyTournamentPlaceholder` executado em VM com leitor, transação e gravador simulados em 08/12/2026. Sem Firestore, navegador ou torneio real. O achado surgiu ao seguir as portas de W.O./suplência, mas esta callable é a ocupação administrativa de placeholder do elenco legado.

## Contrato observado

A Function exige organização, nome de vaga no padrão `Jogador N`/`Placeholder N` e UID que ainda está em `waitlist` ou `standbyParticipants`. Ela relê o torneio e barra o elenco canônico. Depois percorre todos os jogos de `_collectAllMatches`, substituindo o rótulo da vaga em `p1`, `p2`, `team1` e `team2`; atualiza o participante e retira o suplente da espera. O coletor real (`bracket-model.js`) devolve esses objetos de jogo por referência. A porta não confere se algum jogo que usa a vaga começou ou terminou, nem reconcilia `winner`, placar ou classificação. A escrita real passa por `_gravaTorneio`, que tem guardas próprias; a sonda parou na entrada desse gravador.

## Prova dirigida

Entrada sintética: torneio `finished`, placeholder `Jogador 01` no elenco, `new` na espera e final concluída com `p1:'Jogador 01'`, `winner:'Jogador 01'`, placar 7–2. Chamei o corpo literal de `occupyTournamentPlaceholder` como organizador, com `placeholderName:'Jogador 01'` e `participantUid:'new'`. O handler retornou `ok:true` e entregou ao gravador simulado: `p1:'Nova'`, `winner:'Jogador 01'`, placar e status de final preservados, `new` no elenco e espera vazia. Isso prova que o handler propõe um jogo concluído com participante exibido e vencedor divergentes; **não prova que o gravador real ou Firestore persistem esse estado**. O teste `l7-placeholder-cf-only` confere despacho e transação, mas não esse limite esportivo.

Uma segunda sonda manteve em memória o estado entregue ao gravador e repetiu a **mesma intenção** com jogo ainda não iniciado. A primeira chamada retornou `ok:true, changed:true` e esvaziou a espera; a segunda retornou `failed-precondition` (“Este suplente não pertence mais à espera”). A porta não aceita `operationId` nem consulta `operationReceipts`. Portanto, se a primeira resposta se perder após um commit real, o cliente não recebe por esta porta um replay confirmando a operação anterior. A sonda simula a persistência entre chamadas; não prova comportamento de rede ou Firestore.

## Contrato alvo e verificação

Ocupar uma vaga vazia deve ser permitido apenas antes de o confronto dependente começar, com autoridade e identidade estrutural conferidas na fotografia fresca. Se o placeholder já foi usado em jogo com resultado, a operação comum deve recusar e apontar para correção esportiva explícita, preservando histórico e auditoria. Uma substituição durante o torneio deve declarar quais jogos futuros mudam e quais passados ficam como estavam; o nome do placeholder não é identidade esportiva suficiente depois da publicação. A intenção precisa de identidade e recibo durável no mesmo commit, ou de prova equivalente de replay, para distinguir resposta perdida de nova tentativa. Testar jogo não iniciado, iniciado sem placar, parcial, concluído e fase avançada; incluir grupo, dupla, vários jogos, espera concorrente e repetição. No emulador, comparar jogo físico, raiz, elenco, classificação, histórico, recibo e retorno da callable.

**Evidência P:** handler real até gravador simulado. **Pendente T:** `_gravaTorneio`, transação Firestore, telas e documentos históricos.
