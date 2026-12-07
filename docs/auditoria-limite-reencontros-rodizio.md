# Rodízio de oito: parceiros, adversários e limite de reencontros

Leitura do commit `2292cba65` em 07/12/2026. Este recorte usa oito identidades sintéticas A–H. Os eventos que revelaram a necessidade são casos de prova; nome e ID de torneio não definem a regra.

## Decisão do produto e fontes de configuração

O proprietário definiu que, em um grupo de oito atletas do formato observado, ninguém deve enfrentar a mesma pessoa mais de duas vezes. A decisão geral a preservar é uma política de reencontro explícita e verificável na configuração de criação/edição. O limite de dois está comprovado para os ciclos de cinco e sete rodadas abaixo; ainda é preciso decidir se é restrição obrigatória de todo rodízio de oito ou uma política selecionável entre combinações válidas. Não usar a opção de parceiros como substituto silencioso da política de adversários.

`fmt2.parceria` escolhe rodízio de oito ou rodízio flexível; `rodadas.n`, `rotationCategoryRules[].rounds`, `rotationAllowRepeatPartners` e `rotationCategoryRules[].allowRepeatPartners` controlam quantidade e repetição de **parceiros**. `rotationTable='fixed_eight_ah'` é a escolha explícita da tabela fixa, validada para cinco ou sete rodadas sem repetição de parceiros. `FORMAT2.compileToPhases` leva esses campos à fase, e `phases-engine.js::genGroupsFromPool` seleciona `ScoreplaceSuperEight.buildFixedEightTable`, `build`, `buildGroups` ou `buildWithRepeats`. A ficha exibe “Não repetir parceiro”; não há nela limite numérico próprio para adversários do rodízio. `classificationPairing.rematchPolicy='exhaust_cluster_before_repeat'` é outro caminho, de pareamento por clusters, e não configura o teto desta tabela.

## Prova sintética dos confrontos

Executei as funções reais de `js/views/super-eight-core.js`, contando apenas pares em **lados opostos** de cada jogo. Com oito atletas:

| Plano | Rodadas | Maior número de confrontos do mesmo par | Resultado |
| --- | ---: | ---: | --- |
| Tabela fixa A–H | 5 | 2 | Respeita o limite. |
| Tabela fixa A–H | 7 | 2 | Respeita o limite; cada par se enfrenta exatamente duas vezes. |
| Ciclo calculado sem repetição de parceiros | 5 ou 7 | 2 | Respeita o limite. |
| `buildWithRepeats` | 8 | 3 | Oito pares de adversários se encontram três vezes. |

`FORMAT2.compileToPhases` aceitou `parceria='rotation_groups_8'`, `rodadas.n=8`, `rotationAllowRepeatPartners=true`, sem tabela fixa, e propagou `rotationRounds:8`. O algoritmo de repetição é uma escolha permitida no código atual. Com oito rodadas, o teto de dois adversários é matematicamente impossível: cada atleta tem dois adversários por rodada, somando 16 encontros, mas sete outros atletas comportam no máximo 14 encontros com teto dois. Uma configuração que exigir ambos deve ser recusada com explicação antes do sorteio ou precisa mudar uma das escolhas.

Também executei `FORMAT2.compileToPhases` seguido de `phases-engine.js::genGroupsFromPool` com oito UIDs sintéticos e oito rodadas: o motor materializou 16 jogos, e a contagem por `team1Uids` × `team2Uids` encontrou oito pares com três confrontos. Isso prova o ramo de compilação e geração em memória, não a persistência ou a publicação Firestore.

Há ainda uma diferença de identidade semântica: `bracket-logic.js::_recordOpponentHistory` conta **todos os pares de pessoas no mesmo quarteto**, inclusive a dupla de parceiros. `_scoreShuffle` penaliza esse histórico como “adversários repetidos”. Isso pode servir como heurística para diversificar grupos, mas não mede literalmente quantas vezes dois atletas estiveram em lados opostos. Um teste de adversários deve ler `team1`/`team2` ou UIDs de cada lado do jogo, como os testes da tabela fazem.

## Contrato e prova que faltam

1. Separar “parceiro repetido”, “adversário repetido” e “mesmo quarteto” como relações distintas. Registrar qual política é escolha do organizador, seu teto, sua aplicação por grupo/categoria/fase e defaults históricos.
2. Validar viabilidade da combinação de população, jogos por atleta, repetição de parceiro e teto de adversário antes de gerar. Preservar os cinco/sete jogos da tabela e fatos já materializados; mudança posterior segue a matriz de mutabilidade.
3. Testar a mesma configuração em dois IDs sintéticos, ambos os modos de rodízio de oito, a tabela fixa, o ciclo calculado e o caminho que permite parceiros repetidos. Contar confrontos materializados por UID e rejeitar violações do teto escolhido.
4. Conferir reenvio do sorteio com aleatoriedade injetada. No ramo `unique_8` com parceiros repetidos, `phases-engine.js` chama `buildWithRepeats` sem passar `_rotationRandom`, embora o ramo flexível passe; a reprodutibilidade desse caminho ainda precisa de prova transacional.

Passaram `tests/moveer-rotation.test.js` e `tests/super-eight-core.test.js`. Eles protegem os ciclos de cinco/sete rodadas e a tabela fixa; não afirmam segurança do caminho de oito rodadas com repetição. Nenhum dado real, código de produto ou publicação foi alterado.
