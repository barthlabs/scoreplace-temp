# Torneio sem categorias e rigor da inscrição

Leitura do checkout em 07/12/2026, após `09d64b4c2`. A possibilidade de uma disputa geral, sem categorias, é requisito do modelo configurável; um ranking futuro é exemplo, não seletor de código. Esta auditoria separa **nenhuma categoria definida no torneio** de **uma inscrição ainda sem categoria em torneio categorizado**.

## Fronteiras observadas

| Etapa | Comportamento localizado |
| --- | --- |
| Criação | `functions-autodraw/tournament-create.js` grava `categoryDefinitions:[]` quando não há rótulos declarados, com comentário explícito para não inventar “Geral”. |
| Inscrição canônica | `functions/canonical-enrollment-core.js::decide` aceita pedido sem `categoryIds` em rigor `casual` ou `moderate`, atribuindo a sentinela interna `__uncategorized__`. No `moderate`, marca `pending_review`. Em rigor `official`, o mesmo pedido passa a `registration-category-bridge-core.js::categoryIdsFromTypedIds`, que exige definições tipadas e categoria explícita. |
| Tela de inscrição | `js/views/tournaments-enrollment.js` bloqueia inscrição oficial sem categoria e informa que a organização deve configurar categorias. A porta administrativa de participante também exige categoria para a inscrição comum em rigor oficial; há exceção para inclusão manual da organização no núcleo. |
| Sorteio e exibição | `functions-autodraw/draw-core.js` usa `['']` como escopo único quando `combinedCategories` está vazio em uma validação de grade. `js/views/tournaments-categories.js::_getTournamentCategories` devolve `[]` para definições canônicas vazias e `_assignUncategorizedToWeakest` não atribui categoria quando não há categorias válidas. `js/views/bracket-logic.js::_generateNextRound` usa categoria `null` quando a lista está vazia. Esses ramos mostram suporte parcial à disputa geral, não uma prova de sorteio completo de torneio sem categorias. |

O mesmo valor `__uncategorized__` representa hoje tanto a inscrição em uma disputa geral quanto uma pessoa ainda sem classificação em um torneio que possui categorias. O documento do torneio permite distinguir os contextos na leitura, mas um consumidor que olhe apenas o registro de inscrição não sabe a intenção. Isso importa para mensagens de pendência, preço/limite, criação posterior de categorias, formação de duplas e migração; não autoriza criar uma categoria esportiva chamada “Geral” por conveniência técnica.

## Prova dirigida

Executei `canonical-enrollment-core.decide` com torneio sintético aberto, `categoryDefinitions:[]`, `combinedCategories:[]`, um UID novo e `categoryIds:[]`:

| Rigor | Resultado em memória |
| --- | --- |
| `casual` | `outcome:'enrolled'`, registro confirmado com `categoryId:'__uncategorized__'` e `validationState:'approved'`. |
| `moderate` | `outcome:'enrolled'`, registro com `categoryId:'__uncategorized__'` e `validationState:'pending_review'`. |
| `official` | Exceção: `a inscrição canônica exige definições tipadas de categoria`. |

Nível **P** apenas para o decisor puro nessas três entradas; **T** para criação, UI, Function, sorteio e leitores. Não houve navegador, transação, sorteio, pagamento ou torneio real nesta passagem. A resposta de `decide` não prova que toda porta de inscrição aceite os dois primeiros resultados até a persistência.

Passagem posterior em 07/12/2026: a [auditoria de conclusão da fase](auditoria-conclusao-precoce-fase-rodadas.md) executou o sorteio inicial do núcleo do servidor para oito UIDs sintéticos sem categorias. Seis jogos da primeira rodada foram materializados em `t.matches`, portanto há prova **P** de sorteio em memória nesse cenário. A mesma passagem encontrou conclusão precoce depois da primeira de três rodadas planejadas, também reproduzida com uma categoria. Isso ainda não prova o fluxo completo de inscrição até avanço/encerramento, nem altera as questões de rigor oficial e sentinela acima.

## Contrato a fechar

1. Declarar se rigor `official` pode existir em torneio sem categorias. Se puder, critérios oficiais aplicáveis à pessoa/disputa geral precisam ser configurados e validados sem exigir uma categoria fictícia. Se não puder, criação/edição devem recusar essa combinação antes de abrir inscrições e explicar a restrição.
2. Distinguir no contrato de leitura “disputa geral” de “categoria ainda não atribuída”. A sentinela interna não pode virar rótulo, elegibilidade ou motivo de espera por inferência. Ao adicionar categorias a um torneio já inscrito, exigir transição explícita com prévia, recibo e preservação das inscrições.
3. Usar a mesma regra de escopo em inscrição, limite geral, preço, sorteio, classificação, agenda, duplas, resultados, títulos, template e reabertura. A ausência de categorias não pode produzir tabela vazia nem inventar uma divisão.
4. Provar criação → inscrição → sorteio → classificação → avanço/encerramento para torneio sem categorias nos três rigores, inclusive com disputa individual e duplas, e comparar com torneio categorizado que tem uma pessoa sem categoria pendente.
