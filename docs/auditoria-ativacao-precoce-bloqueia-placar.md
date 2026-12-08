# Ativação operacional da eliminatória antes do último placar

Leitura do checkout em 07/12/2026. O cenário trata uma chave oficial preparada por configuração, ativada quando jogos são chamados à quadra. Categorias e IDs sintéticos são somente casos de prova.

## Três fatos que não são equivalentes

1. `_prepareOfficialPhasePlan` guarda geometria e IDs da chave; as vagas podem continuar `TBD`.
2. `_activateOfficialPhasePlanOnCall` copia a chave da categoria para `t.matches` quando todos os jogos classificatórios do escopo foram **chamados ou decididos**. O predicado aceita `courtCalledAt` sem `winner`. Marca `phaseCategoryMaterialized[category]` e `operationalAtByCategory[category]`.
3. Após ativar todas as categorias, a mesma função muda `currentPhaseIndex` para a fase seguinte. `result-core.applyResult`, em `rulesContractVersion >= 2`, recusa qualquer jogo com `phaseIndex` anterior ao índice global, antes de avaliar o placar.

O handler de resultado contém uma exceção explícita à guarda `category-bracket-already-published` quando `phaseBracketPlanVersion === 1`. Essa exceção permite que a classificatória continue recebendo resultados enquanto o índice global permanece na origem. `_reconcileOfficialPhasePlan` protege uma vaga de classificado se o jogo eliminatório correspondente já foi chamado/iniciado/decidido; `tests/phase-bracket-prepared.test.js` cobre esse bloqueio. Essa proteção de vaga não desfaz a recusa anterior de `result-core` quando o índice global avançou.

## Contraexemplo dirigido

Executei os corpos reais de `_activateOfficialPhasePlanOnCall` (extraído de `functions-autodraw/index.js`) e `result-core.applyResult` em memória. O torneio sintético tinha contrato v2, fase 0 classificatória, fase 1 eliminatória, categorias `A` e `B`, um jogo classificatório em cada categoria chamado à quadra e **sem resultado**, plano oficial v1 com um jogo de eliminatória por categoria, agenda com blocos contíguos e `currentPhaseIndex:0`.

| Operação | Índice global | Jogos classificatórios pendentes | Resultado |
| --- | ---: | ---: | --- |
| Ativar `A` pela chamada | 0 | 2 | `A` materializada |
| Ativar `B` pela chamada | 1 | 2 | `B` materializada |
| Lançar o primeiro placar de `A` | 1 | 2 | `later-phase-already-started`; objeto sem mutação |

Nível **P** para a composição dos dois núcleos em memória. O teste `tests/phase-bracket-prepared.test.js` passou, mas só ativa a primeira de duas categorias antes de preencher resultados; `tests/camis-category-advance.test.js` também passou para a outra porta de avanço por resultados. Nenhum desses testes certifica a sequência acima. Na porta de chamada, o plano já existente é reconciliado na fronteira `_gravaTorneio`, **após** a ativação e antes do plano de escrita; só um plano ausente pode ser retomado antes. Esta prova inicial não executou essa fronteira, o handler inteiro, transação, Firestore nem censo de torneios reais. O plano sintético foi reduzido ao contrato que a função de ativação consome, sem afirmar que todos os campos de um documento de produção teriam essa forma.

## Repetição no fixture de chave oficial

Reexecutei `tests/phase-bracket-prepared.test.js` com uma sonda **em memória**, sem modificar o teste no repositório. Usei seu plano e grupos oficiais de duas categorias, acrescentei `rulesContractVersion:2` e um organizador sintético, e simulei todas as partidas classificatórias chamadas, ainda sem vencedor. Após ativar `Feminino`, o índice permaneceu `0`; após `Masculino`, tornou-se `1`, com **24 jogos classificatórios pendentes**. Em cada etapa, `_reconcileOfficialPhasePlan` passou sobre o estado antes/depois, a mesma reconciliação que `_gravaTorneio` chama antes de planejar a escrita. `result-core.applyResult` recusou o primeiro placar com `later-phase-already-started` sem mutar o objeto. Essa segunda prova reduz a dependência de um plano mínimo artificial, mas ainda não executa o handler completo de chamada, o plano de escrita, Firestore nem Rules. O fixture original não fixa `rulesContractVersion`, por isso a sonda o declarou explicitamente; sem contrato v2, a guarda por índice não representaria o caminho analisado.

## Contrato a fechar

- Ativação de jogos, qualificação esportiva e posição global precisam de estados distintos por fase e categoria. O último `courtCalledAt` não demonstra que o último `winner` existe.
- Definir quando o índice global pode avançar e como a porta de resultado identifica a fase esportiva ainda aberta. A política precisa preservar vagas já chamadas, inclusive correção de placar que muda classificado, sem bloquear o primeiro placar de um jogo da origem.
- Executar a sequência completa em transação com duas categorias: última chamada antes de placar → resultado da origem → consolidação/ativação das vagas. Repetir com uma categoria, categoria intercalada, chave parcialmente chamada, W.O., retry e cliente antigo. Conferir jogos físicos, marcador, snapshot e recibos.
