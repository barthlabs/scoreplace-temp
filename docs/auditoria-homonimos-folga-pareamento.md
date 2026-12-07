# Auditoria dirigida: homônimos, folga e pareamento

Base: checkout `a83205007`, 07/12/2026. Capacidade examinada: identidade das entradas durante a geração de uma rodada de Liga com duplas rotativas. A passagem cobre a trilha de classificação até confronto/folga em `js/views/bracket-logic.js` e a cópia do motor em `functions-autodraw/vendor/bracket-logic.js`; não é revisão integral das 8.514 linhas do módulo.

## Contrato esperado

Uma rodada deve contabilizar cada inscrição elegível uma vez. Se há cinco pessoas ativas em jogos de quatro, uma fica de folga e quatro compõem um jogo válido. UID e `manualParticipantId` identificam pessoas; nomes iguais não autorizam fundir, excluir ou atribuir UID a duas pessoas. A política de folga e pareamento depende das escolhas do organizador, nunca do nome ou ID do torneio.

## Trilha observada

| Etapa | Código e efeito |
| --- | --- |
| Classificação | `_computeStandings` preserva linhas distintas por UID. Em `js/views/bracket-logic.js:6857-6882`, `_generateNextRoundForPlayers` as converte em `standings.map(s => s.name)`, perdendo a identidade no array de trabalho. |
| Mapa de nomes | `_buildNameToUid` (`:5564-5632`) atribui `null` a um nome que pertence a UIDs distintos. Essa recusa de escolher uma identidade arbitrária está correta, mas o gerador continua usando os nomes ambíguos para formar confrontos. |
| Folga | `_chooseSitOutPlayers` (`:5264-5301`) escolhe `numToSitOut` entradas e devolve seus **nomes**. `players.filter(p => sitOut.indexOf(p) === -1)` remove todas as ocorrências do nome selecionado, mesmo quando só uma pessoa deveria folgar. O histórico também passa a ter uma chave de nome ambígua, pois `_fairnessKey` não encontra UID único. |
| Jogo | O ramo de Liga (`:6901-6967`) forma duplas em blocos de quatro sem conferir que sobraram quatro entradas. Usa `_uidForName` para preencher `team1Uids/team2Uids`; homônimos retornam `null`. O mesmo helper participa de ranking de entradas fixas (`:6974-6982`). |
| Autoridade de execução | `functions-autodraw/draw-core.js:259,329,655` carrega a cópia `vendor/bracket-logic.js` e chama seu dispatcher. Os arquivos de motor do navegador e do vendor eram byte a byte iguais nesta base (`cmp`). |

## Prova dirigida

Executei `_computeStandings` e `_generateNextRound` reais pelo harness `tests/headless.js`, com cinco inscritos sintéticos em uma Liga de duplas, `rulesContractVersion:2`, todos ativos: `u1/Alex`, `u2/Alex`, `u3/Bia`, `u4/Caio`, `u5/Duda`. Passei `rnd:()=>0` para tornar o caso reproduzível. A classificação retornou **cinco** linhas com os cinco UIDs. `_buildNameToUid` retornou `Alex:null`.

No sorteio, a folga escolheu “Alex”. O filtro retirou **ambos** os Alex do conjunto que jogaria; a rodada ficou com um jogo `Bia / Caio` × `Duda / undefined`, `team2Uids:['u5',null]`, e uma folga “Alex” sem UID. Repeti a chamada determinística no dispatcher da cópia carregada por `functions-autodraw/draw-core.js`; produziu a mesma saída. Uma chamada separada a `generateLigaRound` retornou `ok:true` com outro embaralhamento e gerou `Alex / Alex` no mesmo lado, com dois UIDs nulos. Isso mostra duas formas de perda de identidade; o segundo desenho depende da aleatoriedade.

O teste atual `tests/fairness-uid-identity.test.js` prova persistência dos contadores por UID ao renomear pessoas com **nomes distintos**. `tests/standings-uid-identity.test.js` prova separação de homônimos na classificação. Nenhum dos dois cobre a passagem da classificação identificada para o array de nomes do gerador. A prova aqui executa o motor em memória, inclusive a cópia do servidor; não exercita a transação Firestore, a publicação da rodada nem a tela.

## Contrato alvo e critérios de prova

1. O array de trabalho do pareamento e da folga deve carregar uma identidade por entrada (`uid` ou `manualParticipantId`) junto com o nome exibido. Seleção, remoção, histórico de folgas, histórico de confrontos, `matched` e preenchimento dos slots devem usar essa identidade. Nome só é texto de apresentação; um convidado legado sem ID exige tratamento explícito de ambiguidade.
2. Antes de entregar uma rodada, validar conservação: `inscritos ativos = pessoas nos jogos + pessoas de folga`, sem duplicata de identidade nem slot vazio. Recusar ou revisar a rodada se o invariável falhar, em vez de marcar sorteio concluído.
3. Testar com cinco, sete e oito pessoas, dois ou mais homônimos, nomes alterados no meio da Liga, entrada manual, inativos e lista de espera. Verificar tanto Liga de duplas rotativas quanto ranking de entradas fixas e Rei/Rainha; não inferir cobertura de um ramo pelo outro. Exercitar o motor do servidor e a transação antes de declarar proteção em produção.
4. Preservar confrontos e placares já materializados. Uma correção deve afetar novas rodadas e qualquer reparo histórico somente por comando explícito, com prévia e validação.

Nível de evidência **P dirigido** para os dois dispatchers em memória. O contrato da capacidade está reconstruído neste cenário; a abrangência do problema em outros formatos e em torneios reais permanece desconhecida.
