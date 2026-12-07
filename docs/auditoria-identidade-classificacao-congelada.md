# Identidade na classificação congelada e no avanço de fase

Base: `aff6d5c4c` (07/12/2026). Passagem pelo capturador da classificação, pelo avanço manual de fase e pelo motor que reconstrói grupos de fases posteriores. Entradas sintéticas; sem consulta a torneios reais.

## Contrato de produto

Classificação e qualificação ordenam **inscrições ou equipes identificadas**, não textos de exibição. Duas pessoas podem ter o mesmo nome. A classificação publicada deve registrar a identidade, pontuação e ordem de cada uma; o avanço deve consumir exatamente os classificados desse retrato. Um nome alterado ou duplicado não deve trocar ou excluir uma pessoa silenciosamente. Nome e ID do torneio não selecionam regra esportiva.

## Trilha observada

| Fronteira | Comportamento no código |
| --- | --- |
| Grupo da fase posterior | `js/views/phases-engine.js::bracketPhaseGroups` reconstrói `teamObj` por `displayName` a partir dos jogos. Nos ramos de liga e grupos, objetos e linhas de ranking são associados por nome. `_groupsFromTaggedMatches` agrupa jogos por categoria e índice; rótulo do grupo é um campo separado. |
| Retrato | `capturePhaseGroupStandings` recebe linhas calculadas, cria `phaseGroupStandings[phaseIndex]` com UID, IDs de membros e `manualParticipantId` quando presentes, pontuação e posição. Sua função `identity(row)` usa UID ou composição de UIDs e, na ausência deles, **nome**, embora salve `manualParticipantId`. Também exige **nomes distintos dentro do grupo** e **rótulos de grupo distintos** no conjunto capturado. O mapa de leitura `standingsForGroup` usa somente `group.name`. |
| Avanço | Em `functions-autodraw/index.js::advanceTournamentPhase`, para fase `current>0` de grupos sem Rei/Rainha, `frozenEntrants` busca cada linha do retrato em `g.standings` por `row.name`, após montar `Map` por `team.displayName || team.name`. Se a busca falha, lança erro; se nomes duplicados chegassem ali, o `Map` escolheria uma das equipes. A proteção anterior do capturador impede essa duplicidade **nas linhas** desse caminho, mas também impede o avanço de homônimos. O teste `tests/phase-group-standings-snapshot.test.js` exercita avanço só com nomes distintos. |
| Grupos homônimos | A captura usa o rótulo completo como chave. A geração em `phases-engine.js` prefixa a categoria nos grupos do ramo por categoria, o que tende a diferenciá-los. Dois grupos sintéticos com mesmo rótulo e categorias diferentes são recusados; isso não demonstra que um sorteio comum produza tal estado. |

## Prova dirigida e limite

Executei `capturePhaseGroupStandings` real via `tests/render-harness` com duas linhas `uid:u1/name:Alex` e `uid:u2/name:Alex` no mesmo grupo de uma fase posterior. Resultado: erro `[classificação] identidade ausente ou repetida no grupo`. Os UIDs eram diferentes; a recusa veio da unicidade adicional do nome. Em outra entrada, dois grupos `Grupo 1` com categorias `Azul` e `Verde` também foram recusados (`nomes de grupo repetidos`). Esse segundo caso isola o contrato da chave do retrato, sem provar ocorrência na geração normal, que usa prefixo de categoria naquele ramo.

O nível **P** se limita ao capturador real com esses dados. A trilha do `frozenEntrants` e da geração de grupos é **T**. Não executei a transação de avanço, o navegador ou chaves com dados históricos. A falha atual é fechada no capturador; não há evidência aqui de troca silenciosa de classificados nessa porta. A [auditoria do sorteio de rodadas](auditoria-homonimos-folga-pareamento.md) prova outro caminho em que o nome ambíguo chega ao confronto e produz slot inválido.

## Especificação a implementar e provar

1. Definir uma chave estável para cada unidade classificada: UID, ID de entrada manual ou identidade composta da dupla/equipe. Carregar essa chave em `rankingRows`, retrato, `g.standings`, seleção de classificados e slots da próxima fase. Nome continua campo de apresentação.
2. Usar chave estável também para o grupo (fase, categoria e ID/índice persistido); o rótulo pode se repetir em outra categoria sem colisão. Preservar uma validação que recuse chave ausente ou duplicada, em vez de substituir a recusa atual por um `Map` ambíguo.
3. Testar do placar até a fase seguinte com dois homônimos, renomeação antes/depois da captura, duplas e IDs manuais, grupos de mesmo rótulo em categorias diferentes, ordem congelada e correção posterior. Conferir retrato e jogos físicos no emulador; nenhum resultado histórico deve ser remapeado por semelhança de nome.
