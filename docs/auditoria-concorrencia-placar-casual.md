# Placar casual colaborativo: ordem, perda de ponto e reconexão

Leitura do código local em 07/12/2026, após `80cdd213c`: `js/views/bracket-ui.js`, `js/firebase-db.js`, `firestore.rules`, `src/domain/realtime-freshness.ts` e testes casuais. Não foram usados dados reais, emulador ou dois dispositivos físicos.

## Intenção e caminho observado

Participantes na mesma sala devem ver um placar único e poder registrar pontos. A tela muta o estado local, `_render()` chama `_syncLiveState()`, e um debounce de 300 ms grava **todo** `liveState` por `updateCasualMatch`. Esse método faz `.update` direto, sem transação, comparação de revisão ou retorno de erro ao chamador. O estado serializado inclui placar, sets, logs e `_ts:Date.now()` do aparelho.

O listener aceita um snapshot não vindo do cache e, no caminho ativo, aplica `liveState` se o `_ts` remoto for maior que `_lastSyncTs`; `_applyRemoteState` substitui placar, sets e logs. `_lastSyncTs` avança ao receber snapshot, não quando o cliente grava localmente. `ScoreplaceRealtimeFreshness.isRemoteSnapshot` só rejeita `fromCache===true`; isso indica origem do snapshot, não confirmação de que o estado ganhou uma disputa de escritas. A Rule de sala viva controla quem pode escrever, mas não valida sequência de pontos nem revisão do estado.

Há uma divergência anterior: a UI cria a sala com `result:null`, enquanto a Rule versionada escolhe o ramo de histórico pela presença da chave. A [auditoria do fechamento](auditoria-fechamento-casual.md) mostra que as escritas de placar dessa forma de documento são bloqueadas. O problema de concorrência abaixo vale **mesmo se essa Rule for corrigida** ou para uma sala legada sem `result`; não é explicação de uma ocorrência real específica.

## Contraexemplo executado

Extraí e executei no VM as funções reais `_serializeState` e `_applyRemoteState`, com estado e relógios sintéticos. A e B começam em 0×0; A marca ponto para o lado 1 e serializa com `_ts=100`; B marca ponto para o lado 2 e serializa com `_ts=101`. O modelo entrega as escritas completas na ordem B, depois A, e os snapshots na mesma ordem. Como não há comparação de revisão na escrita, a última substitui `liveState` no documento. O listener de A aceita B (`101>0`) e ignora o estado tardio A (`100<101`). Resultado:

| Visão após a disputa | Placar | Pontos no log |
| --- | --- | ---: |
| Sala persistida, último update A | 1×0 | 1 |
| Tela de A, último `_ts` aceito B | 0×1 | 1 |
| Intenção somada dos dois toques | 1×1 | 2 |

O modelo comprova que as funções reais substituem o estado e que o filtro por tempo não reconcilia duas escritas completas. A ordem de entrega foi injetada, não medida em Firestore. O resultado também pode variar com relógios dos aparelhos, latência e sequência de snapshots. A proteção por `fromCache` não resolve uma escrita remota válida que chegou por último; o servidor pode confirmar ambas individualmente e ainda conservar só o último estado.

O teste `tests/casual-dupla-e-segundo-sacador.test.js` cobre a interpretação de `secondServerPicked` e documenta o eco da própria escrita. `tests/rules/casual-apagar-e-lancar.mjs` prova autorização de update em documento sintético sem `result`, mas não duas escritas concorrentes. Não há, nesses testes, prova de preservação dos dois pontos nem de reconciliação após reconexão.

## Contrato a fechar

1. Definir se qualquer participante pode pontuar simultaneamente e qual ordem autoritativa resolve dois comandos concorrentes. O ponto precisa de identidade estável, revisão/época da partida e regra de idempotência; carimbo de aparelho, isoladamente, não fornece ordem canônica.
2. Persistir cada comando aceito ou aplicar mutação com comparação de revisão e retry. Recalcular placar e logs a partir do mesmo conjunto ordenado; evitar que um snapshot completo antigo substitua outro com ponto novo.
3. Separar ponto local pendente, confirmado e rejeitado na interface. Após reconexão, comparar a fonte com comandos não confirmados e oferecer recuperação sem duplicar ou apagar pontos. A conclusão da partida deve bloquear comandos de época anterior.
4. Testar em emulador com documento criado pela UI (`result:null`) e legado sem a chave: dois participantes marcando em sequência invertida, relógios desalinhados, dois pontos locais antes do eco, falha de rede, replay, desfazer e fim de partida. Conferir sala, duas telas, vitrine, histórico e resultado.

Esta auditoria não altera o produto. O contraexemplo executa funções de estado reais com transporte modelado; não prova frequência nem efeito observado em produção.
