# Rodada de abertura da eliminatória

Uma eliminatória pode começar por uma rodada de grupos que classifica pessoas e forma as duplas da chave. Ela é independente da classificatória anterior: `fmt2.classifAtiva=false` usa inscritos; `true` usa os classificados da fase anterior. Nome e ID do torneio não escolhem o caminho.

## Decisões persistidas

- `eliminatoria.openReiRainha` é o interruptor histórico da abertura. Quando está ligado sem regras explícitas, preserva Rei/Rainha de quatro pessoas e três jogos por pessoa. O nome do campo é legado; com `formationCategoryRules`, a geometria pode ser quatro, oito ou outro tamanho válido.
- `eliminatoria.formationCategoryRules` define, por categoria, `groupFormation`, `rounds`, repetição de parceiros e destino. Quatro pessoas/três jogos sem repetir parceiro são apresentadas como Rei/Rainha; oito são apresentadas como Super Oito; outras geometrias são grupos.
- `eliminatoria.formationQualificationCategoryRules` define quantas pessoas de cada grupo passam à chave. Sem ela, `reiRainhaCut` (2 ou 4) é o corte legado. As duplas são formadas por colocação dentro do grupo segundo `eliminatoria.formacao`.
- `eliminatoria.politicaDaChave` pertence à fase eliminatória que vem depois da abertura; `bye`, `repescagem` e `sobra_unica` são projetadas mesmo quando há classificatória anterior. A rodada Rei/Rainha não recebe essa política de chave.
- Desligar apenas `classifAtiva` preserva as regras e cotas da abertura. Desligar a abertura, desligar a eliminatória ou mudar para disputa individual limpa ambas. Uma fase classificatória principal desligada não conserva regras de rodízio ou cotas ativas próprias.

## Execução e provas

`FORMAT2.compileToPhases` produz `[abertura, eliminatória]` sem classificatória anterior e `[classificatória, abertura, eliminatória]` com ela. A abertura é uma fase técnica `kind='classification'` dentro do fluxo da eliminatória. A fonte da abertura é inscrição ou fase anterior; a fase seguinte usa `source.type='previous_phase'` e corte por grupo. O servidor valida regras da abertura mesmo com `classifAtiva=false`, mas continua recusando regras da fase principal nesse estado.

`tests/elim-opening-configurable.test.js` cobre compilação, validação, sorteio, avanço e dois IDs sintéticos para quartetos, grupos de oito e outra geometria. `tests/category-rotation-sliders-browser.test.js` cobre a tela, a separação dos sliders e a preservação do corte ao alternar a classificatória anterior.
`tests/elim-reirainha-opening.test.js` também confere a política de chave nas três opções, com e sem classificatória anterior; seis duplas geram seis jogos com `bye` ou `sobra_unica`, e sete com `repescagem` no cenário sintético.

## Decisões ainda abertas

O critério esportivo de classificação e desempate desta nova rodada ainda não foi definido pelo organizador; esta mudança não escolhe um critério novo. O sorteio externo já pronto da composição dos grupos não tem fluxo de importação comprovado nesta especificação. Isso exige uma decisão e uma prova próprias antes de afirmar que o sistema reproduz um sorteio recebido de fora. A rodada de abertura ainda não oferece pontuação própria distinta da pontuação inicial do torneio.
