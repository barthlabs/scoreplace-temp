# Validade da varredura de classificatória até eliminatória

Diagnóstico local em 07/12/2026, no commit `d7237ec8d`. Esta auditoria examina a **prova automatizada**, não conclui que a transição de todos os formatos esteja quebrada em produção.

## Resultado medido

`node tests/classificatory-phase-sweep.test.js` terminou com **517 falhas e 1.057 asserções aprovadas** em 64 combinações × duas formas de inscrição. O runner imprime só as primeiras 80 falhas; todas as 80 são consequências observadas de `currentPhaseIndex=0` após `_advanceMultiPhase`: a fase não avançou, nenhum jogo da eliminatória apareceu e não houve campeão. Os nomes de evento nas seções históricas do teste são rótulos de caso, não seletores de regra.

## Fronteira que o teste atravessa incorretamente

- O teste compila `fmt2`, executa `drawInitial`, resolve jogos em memória, chama `W._advanceMultiPhase(t.id)` **sem aguardar resposta** e verifica imediatamente o objeto local.
- `js/views/phases-engine.js::advanceMultiPhase` pode chamar `window._callCF('advanceTournamentPhase', ...)`; nesse ramo, somente o recibo do servidor autoriza a nova fase. O harness `tests/render-harness.js` carrega `js/views/tournaments-draw.js`, onde `_callCF` exige `FirestoreDB._callFnMarca`. Esse harness não carrega `FirestoreDB` nem substitui a porta de avanço por uma implementação equivalente.
- No harness observado, `_callCF('advanceTournamentPhase', ...)` rejeita com `functions/failed-precondition` e “Atualize o aplicativo para usar o torneio.”. O teste encerra o processo sincronicamente depois das asserções, sem esperar ou registrar essa rejeição como causa.
- Na primeira combinação (`N=6`, dois grupos, um classificado por grupo, individual), o compilador e o sorteio retornaram `ok:true`, os jogos foram resolvidos e `phaseComplete=true`. Instrumentando `_callCF`, observei **uma chamada** a `advanceTournamentPhase` e `currentPhaseIndex=0` logo após a chamada. Isso demonstra a causa da falha dessa combinação; não atribui automaticamente as outras 437 falhas ocultas ao mesmo ramo.
- `tests/phase-adversarial.test.js` passa (11 asserções) por um cenário que alcança o caminho local. `tests/phase-complete-tagged.test.js` passa (três asserções), mas cobre uma rodada tagueada e a guarda incremental em `t.rounds`; não cobre três rodadas planejadas e primeira rodada tagueada, o contraexemplo da [conclusão precoce](auditoria-conclusao-precoce-fase-rodadas.md).

## Contrato para uma prova válida

1. Separar teste puro de compilação/sorteio/classificação de teste do comando de avanço. O teste de avanço deve chamar a autoridade real em emulador ou um adaptador fiel ao contrato `advanceTournamentPhase`, aguardando o recibo e aplicando seu `tournament` como o cliente faz.
2. Fazer a asserção de índice, jogos, classificados e campeão **após** o recibo, e falhar explicitamente quando a porta de servidor estiver indisponível; não cair silenciosamente em mutação local.
3. Cobrir `complete=false` antes de todas as rodadas planejadas e `complete=true` depois delas, para armazenamento plano/tagueado e incremental, zero/uma/várias categorias, Rei/Rainha e grupo comum.
4. Exercitar o gate transacional com estado fresco, inclusive `phaseChoices` vindos de cliente desatualizado, chave preparada e agenda intercalada. Só então usar a varredura como evidência de comportamento integrado do produto.

O nível de evidência é **P** para a falha do harness e a primeira combinação instrumentada, **T** para o restante da suíte e para a Function. Os 517 resultados vermelhos são um sinal de regressão da capacidade de teste até que o runner seja reconciliado com a fronteira atual; não medem 517 defeitos esportivos independentes.
