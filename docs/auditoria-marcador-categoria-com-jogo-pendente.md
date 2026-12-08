# Marcador de categoria com jogo classificatório pendente

Leitura e reprodução local em 07/12/2026. O foco é a transição automática por resultado em agenda intercalada, independente de nome/ID de torneio. Os estados **chave oficial instalada**, **classificação encerrada** e **categoria materializada** precisam permanecer distintos.

## Trilha observada

`functions-autodraw/index.js::_materializeInterleavedReadyCategories` roda na transação de resultado da fase 0. Antes de conferir `pools` e `done`, há um ramo de recuperação para uma chave oficial já presente: se a quantidade e os IDs dos jogos oficiais coincidirem com os blocos de eliminação do plano e cada jogo tiver horário e número, ele grava `phaseCategoryMaterialized[category]` e passa à próxima categoria. Esse ramo não consulta os jogos classificatórios nem a regra de rodadas planejadas.

Na mesma transação de resultado, a guarda anterior a `applyResultFn` recusa novo resultado da fase 0 para categoria com esse marcador quando `phaseBracketPlanVersion !== 1`, devolvendo `category-bracket-already-published`. O marcador tem, portanto, efeito de bloqueio esportivo mesmo quando `currentPhaseIndex` global continua em zero. O plano preparado de versão 1 segue outra política de ativação por chamada e tem exceção explícita nessa guarda; não extrapolar este achado para essa porta.

## Prova dirigida

Executei o corpo real de `_materializeInterleavedReadyCategories` em VM com uma categoria sintética, plano intercalado de esquema anterior, um jogo classificatório decidido, outro pendente e um jogo oficial já instalado com ID, horário e número compatíveis com o plano. O resultado foi:

| Fato | Saída |
| --- | --- |
| Jogos classificatórios | 1 decidido, 1 pendente |
| Categorias retornadas como materializadas | `['A']` |
| `phaseCategoryMaterialized.A` | `{at: ..., count: 1}` |
| `currentPhaseIndex` | `0` |
| Guarda do próximo resultado em `A` | condição de `category-bracket-already-published` satisfeita |

O nível é **P** para o ramo de recuperação em memória e **T** para a composição com a guarda da callable de resultado. Não executei Firestore nem confirmei que um estado desse tipo foi persistido em torneio real. `tests/camis-category-advance.test.js` passa, mas seu caso de recuperação marca a chave após resolver todos os jogos da categoria. `tests/phase-bracket-prepared.test.js` e `tests/interleaved-capacity-result.test.js` também passam; não cobrem a combinação de chave já instalada com jogo classificatório ainda pendente neste ramo.

## Contrato a fechar

1. Declarar separadamente `prepared`, `installed/activated`, `classificationComplete` e `qualifiersFixed` por fase/categoria. Um marcador que bloqueia placar precisa representar um estado cuja classificação realmente pode ser congelada ou exigir uma decisão explícita de revisão.
2. No reparo de marcador, verificar o estado esportivo da categoria no documento fresco, inclusive jogos e rodadas planejadas. A contagem de jogos oficiais instalados prova integridade da chave existente, não conclusão da fase de origem.
3. Se uma chave oficial pode estar ativa antes do último resultado, permitir o tratamento controlado dos jogos pendentes sem reescrever silenciosamente vagas já publicadas; a política de correção/revisão deve ter recibo e autoridade definidos.
4. Provar em teste de transação: primeiro resultado → reparo de marcador → segundo resultado pendente, com e sem plano preparado, além de categoria diferente ainda em jogo. Conferir classificação, chave, índice global e resposta de erro em cada passo.

Esta auditoria amplia a [spec de transição](auditoria-transicao-fases.md) e a [conclusão de rodadas](auditoria-conclusao-precoce-fase-rodadas.md); não define a ordem visual da ficha do organizador.
