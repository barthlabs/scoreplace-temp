# Auditoria: cota de classificados após renomear categoria

Base: `1795d5e9c` (07/12/2026). Escopo: identidade da categoria na decisão de quantos avançam de cada grupo. Nenhum torneio real foi lido ou alterado.

## Intenção e trilha observada

O corte por categoria é uma escolha esportiva do organizador. Renomear a categoria mantendo sua identidade não deveria trocar o número de classificados. A ficha grava `fmt2.qualificationCategoryRules` como `{category: rótulo, perGroup: número}`. `FORMAT2.compileToPhases` copia essas regras para `phase.source.qualificationCategoryRules`; `qualificationForCategory` procura igualdade textual e, sem regra correspondente, devolve a fase com o corte geral (`js/views/format2.js:1186-1202,1217-1226`). `phases-engine.js::selectQualifiers` faz a mesma seleção por categoria ao materializar a próxima fase (`js/views/phases-engine.js:2544-2560`).

O validador da edição geral chama `FORMAT2.qualificationError` quando há cotas; ele exige uma regra para cada categoria elegível (`functions-autodraw/index.js:6987-6991`, `js/views/format2.js:1228-1255`). Já `setTournamentCategoryDefinitions` permite editar definições antes do primeiro sorteio, preserva IDs de categoria e grava apenas `categoryDefinitions`, `combinedCategories`, `enrollmentRigor` e, quando necessário, reservas/inscrições. No corpo examinado não remapeia `fmt2.qualificationCategoryRules`, não recompila `phases[]` e não chama `qualificationError` (`functions/index.js:7018-7105`). Preço e limite presos ao rótulo antigo bloqueiam a operação; cotas não aparecem nessa guarda. Assim, a proteção da ficha geral não cobre necessariamente a porta específica de definições.

## Prova dirigida

Executei `FORMAT2.defaultConfig`, `compileToPhases`, `qualificationError` e `qualificationForCategory` reais em Node. Configuração sintética: dois grupos, corte geral de 2, `{Azul:1,Vermelha:2}`, população hipotética de 8 por categoria. Antes da renomeação, `qualificationError` devolveu vazio e `qualificationForCategory('Azul')` devolveu cota 1. Mantendo a regra e mudando só a lista visível para `['Verde','Vermelha']`, `qualificationError` devolveu “Informe de 1 a 128 classificados por grupo para cada categoria que avança.”, mas a fase compilada ainda continha a regra `Azul:1`; `qualificationForCategory('Verde')` devolveu o corte geral 2, sem `perGroupQuota`.

Isso prova a dependência textual e a divergência entre leitura e validação no núcleo. A inspeção da callable identifica um caminho que pode persistir os campos divergentes, mas não executei a transação Firestore, a ficha no navegador nem a materialização final da chave. Não afirmo que uma renomeação concreta tenha ocorrido em produção.

## Contrato a fechar

1. A cota deve apontar para a identidade estável da categoria. Na interface, mostrar o rótulo atual; no motor, resolver o mesmo ID antes de selecionar o corte. Para documentos antigos, a associação entre rótulo e ID exige migração inequívoca e revisão de órfãos, sem adivinhar por semelhança.
2. Renomear pela ficha geral ou pela porta de definições deve validar e atualizar, numa operação coerente, a intenção `fmt2`, a fase compilada e as demais políticas por categoria antes de gravar. Uma categoria já sorteada exige a proteção da fase publicada.
3. Prova de integração: criar duas categorias com IDs estáveis e cotas distintas, renomear uma sem preço ou limite associado, reabrir as duas telas, avançar grupos sintéticos e comparar as vagas antes/depois. Repetir com rótulo legado órfão, cliente antigo, duas fases e dois IDs de torneio sem usar o nome como seletor.
