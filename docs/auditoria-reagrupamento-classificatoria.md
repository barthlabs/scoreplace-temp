# Formação de grupos entre rodadas classificatórias

Leitura do commit `3f9a81c62` em 07/12/2026, com participantes sintéticos. O proprietário definiu como capacidade do produto formar grupos novos a cada rodada da classificatória. Esta auditoria distingue composição de grupos, pareamento de confrontos e distribuição de grupos nas quadras; não define a ordem futura dos controles da ficha.

## Três caminhos que o código chama de grupos

| Caminho | Configuração e armazenamento | O que muda entre rodadas |
| --- | --- | --- |
| Classificatória comum por grupos | `FORMAT2.compileToPhases` produz `classification.structure='groups'` e `p0.rounds=1`. `phases-engine.js::genGroupsFromPool` forma `groups[]` e materializa seus confrontos. | A composição nasce no sorteio da fase; jogos posteriores usam o mesmo grupo. Quantidade de turnos ou jogos não equivale a sortear novos integrantes. |
| Rei/Rainha incremental | `fmt2.parceria='rei_rainha'` produz `classification.structure='round_robin'`, `pairing.strategy='monarch_groups'` e número de rodadas. `bracket-logic.js` grava `t.rounds[].monarchGroups[]`; o driver de fase posterior mantém `phaseRounds[idx].rounds`. | Cada rodada pode compor outros quartetos. Os jogos e o grupo pertencem à rodada, permitindo classificação acumulada entre composições. É uma forma específica de reagrupamento. |
| Pareamento por desempenho | `classificationPairing.strategy='ranking_clusters'` e `clusterSize` são compilados para `classification.pairing`. O gerador de rodadas consulta a classificação atual. | Os adversários podem mudar de faixa; o resultado é uma lista de confrontos, sem documento de grupo novo que delimite a classificação da rodada. |

`groupAlternation` tem outra finalidade: `js/domain/group-alternation.js` lê grupos de oito e `scheduleWindow.interleavedPlan.groupAssignments` para ordenar chamadas e quadras. A opção “Alternar grupos” da ficha não troca atletas de grupo.

## Contraexemplos executados

Com oito entradas A–H, duas formações configuradas e classificatória comum, executei `FORMAT2.compileToPhases` e `genGroupsFromPool`. A fase compilada tinha `structure:'groups'` e `rounds:1`; o motor devolveu dois grupos de quatro, seis confrontos por grupo e 12 jogos já materializados. Não houve uma segunda composição de grupos para a rodada seguinte. O teste prova essa configuração em memória; não cobre todas as políticas de agenda ou edição.

Com oito atletas A–H e duas rodadas Rei/Rainha, executei `_generateNextRound` duas vezes com resultados sintéticos entre elas. `t.rounds[0].monarchGroups` continha `ABFH` e `CDEG`; `t.rounds[1].monarchGroups` continha `ABCF` e `DEGH`. Cada rodada tinha seis jogos. Isso prova que essa variante produz grupos por rodada; não prova que qualquer classificatória possa escolher a mesma política. `tests/swiss-render.test.js` passou e confirma que clusters de ranking alteram pareamento 1×1 sem fixar grupos da inscrição.

## Decisão duplicada no formulário antigo

`js/views/create-tournament.js` ainda grava `tourData.reiRainhaGroupsBy` a partir de `#monarch-groupsby`, mas o controle é um input **oculto** com valor padrão `sorteio`; os botões que `_selectMonarchGroupsBy` procura não estão no HTML atual. No mesmo salvamento, `_f2GetConfig()` é compilado e substitui `tourData.phases`. Para `fmt2.parceria='rei_rainha'`, o compilador fixa `p0.groupsBy='sorteio'`; `fmt2` não contém `groupsBy`. O driver de fase usa `cfg.groupsBy || t.reiRainhaGroupsBy || 'ranking'`, portanto a fase compilada prevalece sobre o campo do topo. Executei o compilador real e obtive `fmt2HasGroupsBy:false`, `phaseGroupsBy:'sorteio'` e três rodadas. Também executei `_phaseGenNextLeagueRound` com a mesma fase e `reiRainhaGroupsBy` de topo alternando entre `ranking` e `sorteio`: ambos os casos formaram `ABFH` e `CDEG`, confirmando a precedência da fase em memória. Não executei uma edição completa no navegador ou no Firestore.

O campo de topo pode continuar útil para dados históricos sem fase compilada, mas não é uma decisão atual acessível e única na ficha. Um torneio histórico cujo topo guarde `ranking` requer cuidado ao editar: a projeção da fase e o valor oculto podem mudar o comportamento sem escolha visível do organizador.

## Contrato e provas pendentes

1. A configuração precisa declarar **se** recompõe grupos a cada rodada, quais participantes entram, como são distribuídos (sorteio, ranking ou outra política aprovada), como trata ausentes/espera e qual classificação acumulada dirige a rodada seguinte. Não reutilizar `groupAlternation` nem `classificationPairing` como se fossem essa decisão.
2. Persistir composição e versão da regra em cada rodada, associando seus confrontos por identidade estável. Resultados antigos continuam no grupo em que foram jogados; classificação acumulada e classificação local precisam ter unidades e critérios definidos.
3. Criação, edição, validação do servidor, motor, agenda, resultado, avanço e modelos devem ler a mesma decisão. Mudança depois da materialização não pode reescrever grupos já jogados. Um teste deve comparar dois IDs sintéticos com a mesma configuração e duas rodadas completas.
4. Reconciliar `reiRainhaGroupsBy` histórico com `phases[].groupsBy` e o editor antes de expor uma escolha nova. Provar round trip de um documento histórico com `ranking`, inclusive abrir e salvar sem alterações, para detectar mudança involuntária.

Passaram `tests/swiss-render.test.js` (10 casos) e `tests/phase0-monarch.test.js` (30 asserções). Nenhum código de produto, dado real ou publicação foi alterado.
