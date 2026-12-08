# Matriz da análise e combinações de categoria inexistentes

**Base examinada:** `18681878e` (08/12/2026). Funções reais da matriz e do preparo de atribuições executadas em VM com categorias sintéticas; sem navegador, Function ou inscrição real.

## Contrato e trilha

O organizador configura um conjunto de categorias com IDs estáveis. A matriz da Análise de Inscritos pode organizar pessoas por gênero e habilidade, mas soltar uma pessoa numa caixa só deve atribuir uma categoria que existe e é permitida no torneio, ou abrir uma decisão explícita de criação/configuração. A posição visual não cria por si uma definição persistida.

`_erAnalysisSkills` extrai habilidades das categorias configuradas. `_matrixInner` cria as caixas para essas habilidades nas colunas feminina, masculina e sem gênero, mesmo quando só uma das combinações foi definida. `_mxFindValidCat` procura primeiro categoria do gênero escolhido, depois uma mista/sem gênero; se não encontra, **monta um rótulo novo** juntando gênero e habilidade. `_erMxDrop` envia esse rótulo para `_erStageCategory`. Na rota canônica, `_erSaveCanonicalCategoryEdits` exige que `_canonicalCategoryIdForDisplay` encontre o ID; se não encontra, lança “categoria escolhida não existe na configuração atual” antes de chamar a Function.

Assim, a validação na gravação evita uma categoria canônica inventada, mas o gesto de arrastar pode criar um rascunho que não tem destino gravável. Para seleção múltipla, a interface ainda anuncia “Bloco atribuído ... Clique em Salvar para confirmar” usando o rótulo produzido; isto é leitura do ramo da UI, não execução do navegador.

## Prova dirigida

Extraí e executei `_erAnalysisSkills`, `_mxFindValidCat` e `_erSaveCanonicalCategoryEdits` do arquivo real com uma definição `{id:'fem-light',label:'Fem Light'}` e uma inscrição com `categoryId:'fem-light'`. A função de conversão de rótulo para ID reconhecia somente a definição existente.

| Definições sintéticas | Soltar na coluna masculina de habilidade Light | Resultado |
| --- | --- | --- |
| Somente `Fem Light` | `_mxFindValidCat` devolveu `Masc Light` | O preparo do salvamento canônico lançou “categoria escolhida não existe na configuração atual”. |
| `Fem Light` e `Misto Light` | Devolveu `Misto Light` | Destino já configurado, sem fabricação de rótulo. |
| `Fem Light` e `Masc Light` | Devolveu `Masc Light` | Destino correspondente configurado. |

A primeira linha prova a divergência no cliente antes de qualquer escrita. A função de preparo não chamou a Function; não se afirma que o servidor aceitaria o rótulo. Os testes existentes de categorias configuradas e de atribuição canônica verificam aspectos distintos, mas não essa combinação de coluna e definição ausente.

## Especificação a fechar

Definir como a matriz apresenta combinações ainda não configuradas: caixa informativa sem destino de drop, ação explícita para criar a categoria na ficha, ou outra política aprovada. A escolha precisa usar `categoryId` estável e indicar no momento do gesto se a combinação é válida; não apresentar um rótulo fabricado como atribuição salva ou pronta para salvar. Provar categorias só femininas, só masculinas, mistas, apenas gênero, customizadas e legadas, com uma pessoa e lote, inclusive reabertura e concorrência entre editar definições e salvar atribuições.
