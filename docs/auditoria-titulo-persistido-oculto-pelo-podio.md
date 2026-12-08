# Título persistido oculto pelo pódio calculado

Base: commit `6bdf8680f`, 08/12/2026. Leitura do resolvedor e do renderizador, seguida de execução pelo `tests/render-harness.js` com dados sintéticos. Não houve Firestore, navegador, torneio real ou alteração do produto.

## Trilha observada

`js/views/tournament-titles.js::resolve` pode produzir `titleAwards` de escopo `category` com `titleName` configurado em `fmt2.titleRankingAwards`. Em `js/store.js::_renderPodiumsAndClassif`, esse prêmio só entra diretamente numa seção quando `_categoryFinalPlacements` devolve seções com a categoria correspondente. Fora desse ramo, o HTML de todos os prêmios é preparado como fallback.

O retorno final, porém, usa `podium + classif || titleAwardsHtml`. Quando há `rounds` e `_computeStandings` devolve entradas, o ramo de Liga/Suíço produz um pódio genérico. Como essa string não é vazia, o fallback dos `titleAwards` persistidos não aparece. O nome oficial do título some, embora o vencedor possa coincidir com o primeiro colocado mostrado.

## Prova dirigida

O resolvedor real recebeu um torneio sintético de contrato 2 com `fmt2.titleRankingAwards:[{rank:1,titleName:'Rei da Categoria'}]` e um motor dublado que devolveu uma categoria `A` decidida. Sua resposta foi `{ok:true}` com prêmio `{scope:'category',label:'A',winnerName:'Ana',titleName:'Rei da Categoria'}`. O renderizador real recebeu o mesmo prêmio:

| Jogos materializados | Exibição observada |
| --- | --- |
| Sem `rounds` | `🏆 Rei da Categoria · A Ana` |
| Uma rodada, Ana venceu Bia | `🏆 Torneio Encerrado`, `🥇 Ana Campeão`; **“Rei da Categoria” ausente** |

O dublê substituiu apenas a obtenção da classificação pelo motor; a forma do prêmio veio do resolvedor real e a escolha entre prêmio e pódio veio do renderizador real. A execução não prova persistência no servidor, renderização final da página nem incidência em torneios existentes. Também não determina se a premiação configurada deve aparecer no mesmo bloco do pódio ou em bloco separado; estabelece que o nome atribuído não pode desaparecer.

## Contrato alvo verificável

1. `titleAwards` persistidos são a fonte dos títulos oficialmente concedidos. Pódio e classificação calculados podem complementar essa informação, mas não substituí-la nem renomeá-la genericamente.
2. Para cada prêmio, exibir escopo, categoria ou grupo, nome do título e vencedor conforme a política gravada; verificar identidade e versão de contrato. Em correção de resultado, atualizar prêmio e pódio de forma coerente com o resultado autoritativo.
3. Regressão: categoria com e sem seções, Liga com e sem rodada, um e vários prêmios, nome personalizado, pódio divergente, desempate e correção posterior; usar dois IDs sintéticos. Provar resolvedor → escrita → leitura → cartão em emulador/navegador antes de migrar dados históricos.

Nível **P** para resolvedor e renderizador executados com motor de classificação dublado. Nível **T** para a cadeia integrada e a frequência real.
