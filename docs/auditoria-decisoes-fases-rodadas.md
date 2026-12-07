# Auditoria das decisões de fases e rodadas

Leitura do código em 07/12/2026, no commit `6ff7fd0ec`. Este documento separa a
especificação declarada pelo proprietário, o comportamento encontrado e o que
ainda precisa ser demonstrado. Ele não define a ordem nem o desenho final do
editor do organizador: o fluxo anterior foi rejeitado e será redesenhado com o
proprietário no design system.

## Invariantes do produto

1. O organizador combina decisões de classificatória, rodadas, formação de
   grupos e duplas, confrontos, classificação, avanço, eliminatória e pontuação
   por fase. Cada decisão tem uma fonte persistida e é tomada uma vez.
2. A mesma configuração e o mesmo estado de entrada produzem as mesmas regras,
   independentemente do ID ou nome do torneio. Sorteios aleatórios podem formar
   elencos diferentes, mas não selecionar outro algoritmo, limite ou título.
3. Uma classificatória pode formar novos grupos em cada rodada. É necessário
   declarar quando isso ocorre, como os integrantes são escolhidos e qual
   classificação alimenta a rodada seguinte.
4. Uma eliminatória pode começar com uma rodada de entrada. É necessário
   declarar seus participantes, confrontos, critérios de avanço e destino das
   duplas na chave. Essa capacidade não é sinônimo de Rei/Rainha: Rei/Rainha é
   uma das possíveis formas dessa rodada.

## Contratos encontrados

| Decisão | Fonte observada e consumidores | Estado comprovado e limite |
| --- | --- | --- |
| Existência das fases | `fmt2.classifAtiva` e `fmt2.eliminatoria.ativa` são normalizados e compilados por `js/views/format2.js` em `phases[]`; `tests/phase-controls-opt-in.test.js` exercita ligar e desligar. | Há fonte configurável. Desligar uma fase conserva escolhas internas para eventual religamento; só as fases ativas devem dirigir jogos. |
| Pareamento em rodadas classificatórias | `fmt2.classificationPairing` compila para `classification.pairing`, com `ranking_clusters` ou `free_draw`, tamanho do cluster e política de repetição. `js/views/format2-ui.js` expõe a escolha. | Clusters dinâmicos reorganizam o pareamento por classificação; isso **não prova** formação geral de novos grupos persistidos a cada rodada. |
| Grupos Rei/Rainha por rodada | O caminho incremental guarda `t.rounds[].monarchGroups[]`; `js/views/phases-engine.js` os lê na classificação e na transição. | Há reagrupamento por rodada nesse formato específico. Falta caracterizar as demais estruturas e declarar uma política geral de reagrupamento escolhível pelo organizador. |
| `groupAlternation` | `js/domain/group-alternation.js` habilita fila e distribuição de grupos de oito nas quadras; depende de `scheduleWindow.interleavedPlan.groupAssignments`. | **Não é** a decisão de trocar integrantes de grupo entre rodadas. O nome parecido não deve ser reutilizado para a nova capacidade. |
| Rodada inicial Rei/Rainha antes da chave | `fmt2.eliminatoria.openReiRainha` compila em duas fases quando não há classificatória, ou três quando há. `_parReiRainhaMaisElim` em `js/views/format2.js` compartilha a formação e muda a origem entre inscrições e classificados. `tests/elim-reirainha-opening.test.js` cobre compilação e formação de duplas por grupo. | A variante Rei/Rainha está implementada e tem teste dirigido. A capacidade geral de rodada inicial com outros tipos de confronto e roteamento ainda não está demonstrada. |
| Destino após classificação | `eliminatoria.lineAssignment`, `lineRankRanges`, `bestNextByGroup` e `source.mapping` são compilados em `js/views/format2.js` e consumidos por `buildEntrantsByDest` em `js/views/phases-engine.js`; `tests/line-rank-ranges.test.js` cobre faixas. | Há seleção de profundidade, faixa e linha em casos definidos. Falta uma matriz de combinações com a rodada inicial, incluindo BYE, empate e qualificação por categoria. |
| Pontuação da eliminatória | `fmt2.eliminatoria.scoring` compila para a fase eliminatória; ausência herda o formato inicial. `tests/formato-da-partida-por-fase.test.js` cobre as duas leituras. | Há configuração por fase; a rodada inicial de formação usa o formato inicial no caminho Rei/Rainha atual. Essa relação precisa ser explícita na futura interface. |
| Tabela fixa A–H | `fmt2.rotationTable='fixed_eight_ah'` compila para a classificatória, é copiado pelo template e seleciona `buildFixedEightTable`; os testes `rotation-table-config`, `moveer-rotation` e `moveer-tournament-draw` cobrem o recorte. | Novo caminho por configuração no commit `6ff7fd0ec`. A compatibilidade histórica `rotationTemplate='moveer-2026'` ainda é injetada por ID até verificar o documento real e migrar com segurança. |

## Divergências entre configuração e execução

| Comportamento | Seleção atual | Decisão que deveria governar | Limite da correção |
| --- | --- | --- | --- |
| Agenda projetada com início por categoria, quadras de abertura, seis quadras obrigatórias e ordenação especial | ID em `js/domain/phase-grid-plan.js` (`moveerStart`, `moveerAnchorCourts`, `suggestProjected`) | Janelas por categoria, quadras disponíveis e reservas de abertura persistidas no plano de agenda; regras de precedência validadas pelo planejador. `scheduleWindow.categoryWindows` já representa parte das janelas. | Não copiar horários ou nomes de categorias para um novo torneio por identidade. Antes de retirar o ramo antigo, verificar seu estado persistido e conservar a agenda oficial existente. O teste `moveer-tournament-draw.test.js` ainda espera agenda diferente ao trocar ID. |
| Nomes de títulos e segundo lugar no ranking | ID em `js/views/tournament-titles.js`; `js/store.js` também condiciona a exibição de `titleAwards` ao ID. | Política de títulos por fase, categoria e colocação, com nomes persistidos; a exibição deve ler os prêmios efetivamente concedidos. | Não inferir política de premiação a partir de sexo ou texto da categoria. Preservar títulos já concedidos e decidir como eventos antigos recebem política explícita. |
| Desempate pelo segundo lugar em ranking individual | ID em `functions-autodraw/index.js`, que escolhe `next.source.mapping`. | Política de colocações premiadas/qualificadas da fase, a mesma que alimenta desempate e títulos. | Desempate, encerramento e premiação precisam ler a mesma fonte; remover apenas a condição do ID criaria resultados divergentes. |
| Importação de chave externa oficial | ID mais UID autorizado em `functions-autodraw/index.js`. | Porta administrativa própria com autorização, manifesto e validação de formato, separada das regras comuns de torneio. | Não generalizar essa operação por simples troca do ID: ela tem guarda de segurança e pré-condições específicas. |

## Critérios de aceite para as duas capacidades novas

- Reagrupamento: dois torneios sintéticos com a mesma configuração, mas IDs e
  nomes diferentes, formam grupos por rodada com a mesma política; cada rodada
  guarda composição, confrontos, resultados e versão da regra. A classificação
  acumulada continua inequívoca após uma pessoa mudar de grupo.
- Entrada na eliminatória: a configuração escolhe origem dos participantes,
  formação dos confrontos, corte e destinos. Um teste atravessa configuração,
  sorteio, placar, classificação da rodada inicial e construção da chave. A
  variante Rei/Rainha existente deve continuar funcionando.
- Alteração após sorteio: uma regra que já materializou jogos não muda
  silenciosamente; o editor mostra a decisão guardada e o servidor valida o
  estado antes de aceitar mudança.
- Igualdade por configuração: os consumidores web, Function, template, agenda,
  títulos e regulamento não deduzem regra pelo nome ou ID do evento.

## Verificação desta leitura

Passaram localmente `elim-reirainha-opening`, `line-rank-ranges`,
`phase-controls-opt-in`, `tournament-titles` e `format-intent-validation`.
Esses testes cobrem as variantes citadas, não a combinação completa dos
critérios de aceite acima. A auditoria de outros módulos do Scoreplace segue
aberta.
