# Indicadores da organização dependem de quais torneios foram abertos

Passagem dirigida em 08/12/2026. Complementa a [auditoria da unidade dos indicadores](auditoria-indicadores-organizador.md). Não houve consulta a Firestore nem mudança de produto.

## Origem e consumidor

`js/firebase-db.js::loadMyTournaments` prefere `tournaments_summary`; o feed normal de `js/store.js` também consulta essa coleção. `functions-autodraw/tournament-summary-core.js::buildSummary` preserva `participantsCount` e exclui deliberadamente `participants`. Isso mantém a lista leve. `window._statsEligibleTournaments`, em `js/store.js`, apenas exclui `isSandbox` e `testModeEnabled`; não hidrata resumos nem filtra por estado de realização. O modal da própria ficha, em `js/views/tournaments-analytics.js::_buildOrganizerAnalyticsForModal`, lê `tr.participants || []` e ignora `participantsCount`. `_marcaResumo` emite diagnóstico ao ler o campo pesado, mas devolve `undefined`; `_ensureTournamentLoaded` troca o resumo pelo documento completo quando se abre um torneio. O modal não chama esse carregador.

## Prova em memória

Executei `buildSummary`, o domínio de identidade, `_statsEligibleTournaments` e o corpo real do modal em VM com dois torneios sintéticos do mesmo organizador, um UID distinto inscrito em cada um:

| Estado de `AppStore.tournaments` | `participantsCount` nos resumos | Torneios | Participantes únicos | Média por torneio |
| --- | ---: | ---: | ---: | ---: |
| Dois resumos | 1 em cada | 2 | 0 | 0 |
| Um completo e um resumo | 1 no resumo | 2 | 1 | 1 |
| Dois completos | — | 2 | 2 | 1 |

O mesmo conjunto lógico de torneios produz valores diferentes conforme a hidratação. A média de 1 com dois documentos completos decorre de uma inscrição individual por torneio; a [auditoria anterior](auditoria-indicadores-organizador.md) mostra, separadamente, que uma dupla também seria contada como uma entrada. O teste existente `tests/resumo-do-torneio.test.js` confirma a ausência deliberada do elenco e a presença da contagem; `tests/sandbox-isolation.test.js` confirma o filtro de sandbox. Ambos passaram nesta passagem (27 verificações e 39 asserções, respectivamente), mas não exercitam o modal.

## Contrato para a especificação

- Um indicador agregado deve declarar universo, unidade, versão/frescor e completude. Abrir detalhes de um torneio não pode alterar a contagem histórica do mesmo conjunto de inscrições.
- `participantsCount` pode servir para um indicador cuja unidade e política de status correspondam à definição do resumo; não permite deduplicar pessoas entre torneios. `participantUids` do resumo tampouco é elenco completo: a projeção usa apenas `uid` ou `p1Uid` por entrada e omite manuais.
- Para pessoas únicas, é preciso uma fonte autorizada de identidades suficientes ou uma agregação derivada confiável. Enquanto ela faltar, o cartão deve expressar indisponibilidade, não apresentar zero como fato.
- Manter a escolha de carregar resumos leves na lista. A solução dos indicadores precisa de leitura ou derivação própria, com política de acesso e atualização explícitas, sem transformar a tela inicial em carga indiscriminada de documentos completos.

Nível **P** para os três estados executados em memória com o produtor de resumo e consumidor reais. Nível **T** para o feed, a troca de documento ao abrir e a apresentação no navegador. Sem Firestore, navegação real, concorrência ou prova de frescor do resumo.
