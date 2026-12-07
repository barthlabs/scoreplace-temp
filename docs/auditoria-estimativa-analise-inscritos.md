# Auditoria dirigida: tempo na análise de inscritos

Base: checkout `79a0ecd8b` em 07/12/2026. Capacidade examinada: estimativa de partidas e tempo **por categoria** na análise de inscritos. Esta é uma passagem por uma função de `js/views/tournaments-enrollment-report.js`, não uma revisão integral das 6.681 linhas do módulo.

## Intenção e autoridades

O proprietário quer que a configuração esportiva e a agenda do organizador determinem jogos, duração e alertas de capacidade em qualquer torneio, independentemente do nome ou ID. A análise de inscritos pode antecipar uma carga provável, mas deve indicar as premissas e não se apresentar como plano validado. A proposta e a checagem de capacidade da agenda pertencem a `ScoreplacePhaseGridPlan.project`, `assessCapacity` e à publicação, conforme [agenda configurável](spec-agenda-configuravel.md).

## Trilha observada

| Elo | Código e comportamento |
| --- | --- |
| Entrada | `_renderCategoryTable` calcula `it.count` por categoria e chama `_suggestForCount(it.count, t)` (`js/views/tournaments-enrollment-report.js:855`). |
| Cálculo | `_suggestForCount` (`:153-230`) lê quantidade de inscritos, `t.format`, `gameDuration`, `courtCount`, `teamSize` e algumas chaves da Liga, além da quantidade esperada de sets da fase inicial. Não lê `t.fmt2`, `groupFormation`, `classificados`, `classifScope`, a agenda ou os jogos projetados. |
| Saída | A tabela imprime `sugg.format`, `sugg.matches`, `sugg.durationMin` e uma descrição (`:856-874`). O texto da tela chama o tempo de “orientativo” (`:842-848`); o comentário da função exclui chamada e aquecimento (`:157-160`). |
| Outro estimador da ficha | `js/views/create-tournament.js:5399-5427` chama `_f2ProjectCurrentPhases`, soma `projection.jobs` por fase e calcula o trabalho com `ScoreplacePhaseGridPlan.v2Duration`. Portanto há duas réguas de estimativa de alcance diferente. |

O ramo “Fase de Grupos” da análise usa `round(n/4)` grupos, seis jogos por grupo e dois classificados por grupo; depois soma `classificados - 1` jogos eliminatórios (`:218-225`). Essas são premissas fixas do cartão, não escolhas lidas da configuração atual. A estimativa de eliminação simples e outros formatos também parte de fórmulas próprias; não a confundir com jogos materializados.

## Prova dirigida

Executei `FORMAT2.defaultConfig('Tênis')`, alterei `groupFormation`, `grupos` e `classificados`, normalizei e compilei com o `js/views/format2.js` real. Extraí e executei a função `_suggestForCount` real em VM com funções de fase/sets controladas (`1` set esperado), mantendo os demais dados iguais: 16 inscritos, `format='Fase de Grupos + Eliminatórias'`, 30 minutos por set e duas quadras.

| Configuração compilada | Fonte eliminatória compilada | Cartão da análise |
| --- | --- | --- |
| 4 grupos; 2 classificados por grupo | `gruposCount=4`, `gruposClassified=2`, `rankTo=2` | 31 jogos; 480 minutos; “4 grupos de 4 (24 jogos) + elim (7 partidas)” |
| 2 grupos; 1 classificado por grupo | `gruposCount=2`, `gruposClassified=1`, `rankTo=1` | Os mesmos 31 jogos, 480 minutos e a mesma descrição. |

Isso prova que **esse cartão** não reage a duas decisões esportivas que o compilador distingue. Não prova o número real de jogos de nenhuma das duas configurações nem que a agenda autoritativa aceite ambos os planos. Também não demonstra mutação de torneio, erro no sorteio ou falha de publicação: `_suggestForCount` só retorna texto e números de apresentação.

## Contrato alvo e lacunas

1. A análise deve derivar sua estimativa dos mesmos fatos esportivos usados na projeção da ficha e pela agenda, ou declarar explicitamente as premissas fixas como cenário hipotético. Para uma configuração já definida, mostrar a carga daquela configuração; quando faltarem dados ou a quantidade de jogos for variável, mostrar intervalo/indeterminação em vez de um número com aparência exata.
2. Separar na interface “estimativa rápida da análise”, “projeção da configuração” e “capacidade/agenda validada”. Nenhuma estimativa rápida pode servir de aprovação de horário, quadra ou sorteio.
3. Uniformizar a unidade exibida: o comentário e cálculo usam `gameDuration` **por set**, enquanto a legenda da tabela diz “min/partida” (`:844`). Conferir a regra de duração por fase antes de alterar texto ou fórmula.
4. Prova futura: duas configurações com a mesma população e rótulo de formato, mas número de grupos/corte diferentes, devem gerar estimativas coerentes com `projection.jobs`; comparar classificatória e eliminatória separadamente, sets por fase, chamadas/aquecimento, quadras, BYEs e faixa de tempo. Testar o limite do cálculo antes do sorteio e o diagnóstico depois de jogos materializados.

Permanecem fora desta passagem os caminhos de montagem do elenco, elegibilidade por perfil, edição de categoria, verificação LetzPlay e gravações do mesmo módulo. A capacidade aqui chega ao nível **P dirigido** da escala de cobertura: a divergência foi reproduzida na função de apresentação; integração com planejador e navegador ainda não foi testada.
