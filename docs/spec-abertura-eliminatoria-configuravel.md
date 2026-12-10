# Rodada de abertura da eliminatória

Uma eliminatória pode começar por uma rodada de grupos que classifica pessoas e forma as duplas da chave. Ela é independente da classificatória anterior: `fmt2.classifAtiva=false` usa inscritos; `true` usa os classificados da fase anterior. Nome e ID do torneio não escolhem o caminho.

## Decisões persistidas

- `eliminatoria.openReiRainha` é o interruptor histórico da abertura. Quando está ligado sem regras explícitas, preserva Rei/Rainha de quatro pessoas e três jogos por pessoa. O nome do campo é legado; com `formationCategoryRules`, a geometria pode ser quatro, oito ou outro tamanho válido.
- `eliminatoria.formationCategoryRules` define, por categoria, `groupFormation`, `rounds`, repetição de parceiros e destino. Quatro pessoas/três jogos sem repetir parceiro são apresentadas como Rei/Rainha; oito são apresentadas como Super Oito; outras geometrias são grupos.
- `eliminatoria.formationQualificationCategoryRules` define quantas pessoas de cada grupo passam à chave. Sem ela, `reiRainhaCut` (2 ou 4) é o corte legado. As duplas são formadas por colocação dentro do grupo segundo `eliminatoria.formacao`.
- Com duas pessoas classificadas por grupo, a única dupla é 1º + 2º: a formação efetiva é sempre por performance. O corte por categoria prevalece sobre `reiRainhaCut` legado. O editor oculta a opção de equilíbrio quando todas as categorias classificam duas pessoas.
- O controle Performance/Equilíbrio aparece imediatamente depois de “Classificados por grupo” no bloco de sliders da abertura, apenas com corte par maior que dois. Um corte de dois oculta todo o controle: não há escolha esportiva a fazer. A formação é uma regra global da abertura e o editor a reapresenta junto aos cortes por categoria quando estes são personalizados.
- “Cruzar grupos” também aceita a abertura Rei/Rainha diretamente na eliminatória, sem classificatória principal, desde que a chave posterior seja simples e forme duplas por colocação. Salvar essa combinação válida promove a edição guardada ao formato ativo; a conferência esportiva completa permanece antes do sorteio.
- `eliminatoria.politicaDaChave` pertence à fase eliminatória que vem depois da abertura; `bye`, `repescagem` e `sobra_unica` são projetadas mesmo quando há classificatória anterior. A rodada Rei/Rainha não recebe essa política de chave.
- Desligar apenas `classifAtiva` preserva as regras e cotas da abertura. Desligar a abertura, desligar a eliminatória ou mudar para disputa individual limpa ambas. Uma fase classificatória principal desligada não conserva regras de rodízio ou cotas ativas próprias.

## Regra de aplicação por categoria

**Intenção aprovada pelo proprietário em 08/12/2026:** quando as vagas/inscrições são configuradas por categoria, os parâmetros da rodada Rei/Rainha também devem ser resolvidos por categoria. Uma categoria com 8 pessoas não pode herdar cegamente a configuração usada por categorias com 16 ou 32. O número de grupos deve decorrer da população efetiva daquela categoria e da geometria escolhida; por exemplo, quarteto Rei/Rainha implica 2, 4 ou 8 grupos para 8, 16 ou 32 pessoas. Uma regra geral pode servir de padrão, mas precisa ser resolvida separadamente para cada categoria, e exceções devem poder ser configuradas por categoria.

**Comportamento observado:** a abertura da eliminatória possui `formationCategoryRules` por categoria para formação, quantidade de jogos/rodadas, repetição de parceiros e destino, além de `formationQualificationCategoryRules` para cortes. A compilação aplica essas regras à fase intermediária. Na classificatória principal, `rotationCategoryRules` já fornece personalização por categoria para rodízios, enquanto a configuração geral de Rei/Rainha continua representada pelo ramo próprio `fmt2.parceria='rei_rainha'`. O resumo da tela calcula a quantidade de grupos a partir do número de inscritos em cada categoria; isso prova a contagem derivada, mas não prova que todos os demais parâmetros da fase principal sejam configuráveis individualmente.

**Lacuna a fechar:** expor e persistir a resolução por categoria também para Rei/Rainha da classificatória principal, em vez de depender de uma só geometria/configuração global. Ao reabrir, salvar, carregar template e compilar no servidor, cada categoria deve manter sua própria regra e quantidade calculada a partir do elenco efetivo. Não usar o número de vagas de uma categoria como se fosse o número de inscritos; distinguir capacidade configurada e população confirmada. A tela apresentada em 08/12 mostra 16, 16 e 32 pessoas: com quartetos e três jogos por pessoa, espera-se 4, 4 e 8 grupos, 12, 12 e 24 jogos, respectivamente. Essa conferência do resumo não valida por si só a materialização do sorteio.

## Execução e provas

`FORMAT2.compileToPhases` produz `[abertura, eliminatória]` sem classificatória anterior e `[classificatória, abertura, eliminatória]` com ela. A abertura é uma fase técnica `kind='classification'` dentro do fluxo da eliminatória. A fonte da abertura é inscrição ou fase anterior; a fase seguinte usa `source.type='previous_phase'` e corte por grupo. O servidor valida regras da abertura mesmo com `classifAtiva=false`, mas continua recusando regras da fase principal nesse estado.

`tests/elim-opening-configurable.test.js` cobre compilação, validação, sorteio, avanço e dois IDs sintéticos para quartetos, grupos de oito e outra geometria. `tests/category-rotation-sliders-browser.test.js` cobre a tela, a separação dos sliders e a preservação do corte ao alternar a classificatória anterior.
`tests/elim-reirainha-opening.test.js` também confere a política de chave nas três opções, com e sem classificatória anterior; seis duplas geram seis jogos com `bye` ou `sobra_unica`, e sete com `repescagem` no cenário sintético.
`tests/phase-grid-operation-estimate.test.js` cobre sete categorias com 120 participantes e corte de dois por grupo: 90 jogos na abertura e 29 na chave, incluindo os terceiros lugares configurados. Confere também que a organização vê a previsão da edição guardada enquanto o público vê o formato ativo até a promoção.

## Decisões ainda abertas

O critério esportivo de classificação e desempate desta nova rodada ainda não foi definido pelo organizador; esta mudança não escolhe um critério novo. O sorteio externo já pronto da composição dos grupos não tem fluxo de importação comprovado nesta especificação. Isso exige uma decisão e uma prova próprias antes de afirmar que o sistema reproduz um sorteio recebido de fora. A rodada de abertura ainda não oferece pontuação própria distinta da pontuação inicial do torneio.
