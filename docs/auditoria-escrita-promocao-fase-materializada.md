# Escrita da decisão de promoção entre fases

**Base examinada:** `ae85d61dd` (08/12/2026). Corpo real de `setPhasePromotion` executado em VM até um gravador simulado; não houve transação Firestore ou navegador.

## Contrato a proteger

Promover a melhor equipe da linha inferior é uma decisão sobre os classificados que entrarão na próxima chave. A decisão deve ser válida para as linhas do estado fresco, antes de materializar confrontos dependentes dela. Repetir a mesma decisão deve ter recibo coerente; mudar a decisão após jogos publicados exige uma operação de revisão que explique os efeitos esportivos. O nome ou ID do torneio não altera essas pré-condições.

## Caminho observado

`_advanceMultiPhase` no navegador calcula linhas com `selectQualifiers` e usa `_phasePromoteHelps` para decidir se mostra o painel. `_setPhasePromotion` envia apenas `{tournamentId,promote}`. Na Function, `setPhasePromotion` lê o torneio fresco, valida autenticação/administração e existência de `phases[currentPhaseIndex+1]`, atribui `_promoteLines` como 1 ou 0, marca `_promoteAsked:true` e chama `_gravaTorneio`. O corpo não consulta `_phasePromoteHelps`, os classificados frescos, `hasDrawnBracket`, `pendingDraw`, `phaseCategoryMaterialized` ou jogos da próxima fase. A regra de elegibilidade fica somente na interface examinada.

## Prova dirigida

Executei o corpo literal da callable com `_leTorneio` e `_gravaTorneio` simulados, registrando o agregado entregue ao gravador:

| Estado sintético | Resultado do handler |
| --- | --- |
| Próxima eliminatória sem jogos, `promote:true` | `_promoteLines:1`, `_promoteAsked:true`, `changed:true`, uma escrita simulada |
| Mesma decisão já marcada | `changed:true`, uma nova escrita simulada |
| `currentPhaseIndex:0`, próxima fase marcada em `phaseCategoryMaterialized`, jogo com `phaseIndex:1` | `_promoteLines:1` entregue ao gravador com o jogo existente |
| Mesmo jogo e decisão anterior `_promoteLines:0` | A troca para 1 foi entregue ao gravador sem revisão dos confrontos |

O índice global em zero com jogo da fase 1 é uma possibilidade do motor por categoria, descrita em [transição entre fases](auditoria-transicao-fases.md). Esta prova mostra o que o **handler** tenta gravar; `_gravaTorneio` real, proteção de fatos congelados, commit, cliente e Rules não foram executados juntos. Não afirmar que um jogo real foi alterado nem que o banco aceitou a troca.

`node tests/decisoes-fase-cf-only.test.js` confirma estruturalmente autorização, transação e ausência de snapshot no payload, mas não exercita esses estados. A [auditoria do painel e motor](auditoria-promocao-linha-unica.md) já demonstrou que 3/2 é oferecido como “tudo par” apesar do resultado 4/1 com BYE. A callable tampouco revalida essa condição antes do gravador.

## Decisão e prova pendentes

Definir quando a promoção é permitida, inclusive fase por categoria já instalada, e o significado de repetir ou alterar a decisão. O servidor precisa reconhecer o estado esportivo fresco e devolver recusa ou uma revisão explícita antes de mudar a política que gerou jogos. Provar com dois IDs sintéticos, pré e pós-materialização, decisão repetida, classificação corrigida entre leitura do painel e clique, transação e recibo.
