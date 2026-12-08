# Conclusão precoce de classificatória com rodadas planejadas

Leitura e reprodução local em 07/12/2026. Esta auditoria trata da **regra geral de conclusão de fase**, sem selecionar comportamento pelo nome ou ID de torneio. Uma disputa sem categorias e outra com uma categoria deram o mesmo resultado.

## Contrato de domínio

Uma classificatória com `N` rodadas planejadas só está completa quando as `N` rodadas válidas foram materializadas e todos os jogos obrigatórios dessas rodadas foram resolvidos. A contagem deve usar as rodadas da fase corrente independentemente de estarem em `t.matches`, `t.rounds` ou `t.phaseRounds[i]`. Ter todos os jogos *existentes* resolvidos não equivale a ter cumprido todas as rodadas planejadas. A transição deve consultar o mesmo contrato, em leitura fresca, antes de congelar classificação ou publicar a fase seguinte.

## Trilha observada

- `functions-autodraw/draw-core.js::compileFromFmt2` compila `fmt2.rodadas.n=3` em `t.phases[0].rounds=3`.
- `drawInitial`, com `storageCanonico:true`, Rei/Rainha e oito participantes, cria seis jogos da rodada 1 em `t.matches`; `t.rounds` permanece vazio.
- `js/views/phases-engine.js::phaseComplete` consulta `prevPhaseGroups` e `phaseGames`, mas só aplica as guardas da quantidade planejada quando `t.rounds.length>0`. O comentário local cita a necessidade de liberar uma rodada única em jogos tagueados; a condição também abrange configuração de três rodadas.
- `functions-autodraw/index.js::advanceTournamentPhase` passa `phaseCompleteFn(t)` a `phase-pending-decision-core.decide` dentro da transação. Quando `complete=true`, esse decisor aceita avanço sem jogos pendentes. Há outros bloqueios no handler, inclusive plano de chave preparada e agenda intercalada; esta leitura **não prova** que uma transação real tenha publicado a próxima fase.

## Prova dirigida

Executei `FORMAT2.defaultConfig`/`normalize`, `compileFromFmt2`, `drawInitial` e `phaseComplete` do núcleo carregado pelo servidor. Os dois objetos sintéticos diferiam apenas em `combinedCategories:[]` versus `['Categoria A']`; ambos tinham oito UIDs distintos, `rodadas.n=3`, Rei/Rainha, eliminatória ativa e `storageCanonico:true`. Depois do sorteio, atribuí vencedor e placar a cada jogo da única rodada materializada, somente em memória.

| Categorias | Rodadas planejadas | `t.rounds` | Rodadas em `t.matches` | `phaseComplete` |
| --- | ---: | ---: | --- | --- |
| 0 | 3 | 0 | 1 | `true` |
| 1 | 3 | 0 | 1 | `true` |

O contraexemplo é do **motor de conclusão**, em nível **P**. A ligação da callable com esse resultado é evidência **T**; não executei Firestore, cliente, classificação congelada nem publicação. A diferença entre zero e uma categoria mostra que a causa não é a ausência de categoria.

## Critérios de aceite da correção

1. Obter a quantidade planejada da configuração efetiva da fase, sem usar nome/ID do evento e sem aceitar um eco desatualizado do cliente como nova decisão.
2. Contar rodadas com confrontos reais no armazenamento efetivo da fase, preservando a interpretação de BYE/folga e de uma fase cujo plano completo é sorteado de uma vez.
3. Com três rodadas planejadas e somente a primeira resolvida, `phaseComplete` e o avanço servidor recusam a transição; após as três rodadas válidas e resolvidas, permitem a transição pertinente.
4. Exercitar as mesmas verificações com zero e uma categoria, Rei/Rainha e Liga comum, armazenamento plano e incremental, além de torneio histórico de rodada única em jogos tagueados. Confirmar os gatilhos automáticos por resultado e os planos de chave preparada para que não contornem a regra.

Esta spec não prescreve a ordem das opções na tela do organizador; essa ordem pertence ao trabalho de design system aprovado com o proprietário.
