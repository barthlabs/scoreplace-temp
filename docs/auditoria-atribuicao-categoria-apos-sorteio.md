# Auditoria dirigida: atribuição de categoria depois do sorteio

Base: checkout `22d53d08b`, 07/12/2026. Capacidade examinada: salvar categoria/gênero pela Análise de inscritos em torneios com e sem recibo canônico. Não foram consultados torneios reais nem alterados dados do produto.

## Intenção e fato que congela a escolha

O organizador deve poder configurar categorias e administrar inscrições enquanto a mudança ainda não contradiz jogos e cobranças assumidos. Uma pessoa já materializada em confronto exige uma transição explícita que preserve a história esportiva; uma pessoa na espera ou uma reserva ainda não sorteada pode ter outro regime. O produto ainda precisa definir essa matriz por estado, em vez de inferir que toda atribuição é segura ou que toda edição posterior ao primeiro sorteio é proibida.

## Duas portas encontradas

| Elo | Elenco canônico | Elenco legado |
| --- | --- | --- |
| Escolha no cliente | `window._erSaveEdits` em `js/views/tournaments-enrollment-report.js:1693-1754` consulta `_isCanonicalCategoryRoster`; `_erSaveCanonicalCategoryEdits` envia ID de categoria, identidade estável e `operationId`. | O mesmo botão envia `applyEnrollmentAssignments` por `_callCF`, com UID/ID manual, categoria textual e marca de espera. |
| Servidor | `assignCanonicalPlaceholderCategoryBatch` em `functions/index.js:5940-5948` delega ao lote; `_applyCanonicalAssignmentBatch` (`:5674-5937`) relê torneio e inscrições, confere categoria, origem, gênero, pagamento e recibo. Em `:5707-5709`, `_categoryDefinitionsCanChange` **ou** `_temPartesDeJogo` recusam o lote após sorteio. | `applyEnrollmentAssignments` em `functions-autodraw/index.js:5581-5644` relê o torneio em transação, autoriza organização, encontra cada alvo e valida o rótulo contra `combinedCategories` quando essa lista existe. `_assertLegacyRosterMutationAllowed` (`:547-552`) bloqueia apenas torneio com recibo canônico; o handler não chama `_assertCategoryConfigBeforeDraw` (`:554-575`) nem `hasDrawnBracket`. |
| Resposta | `assignmentReceipts` liga `operationId`, hash, autor e resposta à transação. O cliente exige `resolvedEntries` e o mesmo ID de operação. | A transação recusa alvo ausente/ambíguo e devolve `resolvedEntries`, mas essa porta não recebe `operationId` nem grava recibo de repetição. |

A proteção de alterações da **definição** de categoria no legado existe em `_assertCategoryConfigBeforeDraw` e é usada em outras portas. Ela não implica proteção da **atribuição** a uma pessoa: são comandos distintos. A escrita comum `_gravaTorneio` possui outras guardas (ensaio, congelamento de jogos dispensados, cobrança), mas não foi localizada nela uma regra geral que associe categoria do inscrito ao jogo publicado. Isso não equivale a prova de persistência para todos os estados.

## Prova dirigida

Executei o corpo real de `applyEnrollmentAssignments` e seu resolvedor de alvo em VM. As dependências de leitura, autorização, transação e `_gravaTorneio` foram substituídas por stubs, de modo a observar **o objeto entregue ao escritor**. Entrada sintética: organização autenticada, torneio legado com `combinedCategories:['A','B']`, inscrição `athlete` em `A`, jogo já publicado em `A` e `_nJogos:1`. Pedido: mudar a inscrição para `B`.

O handler retornou `{ok:true,outcome:'assigned',resolvedEntries:1}` e entregou ao escritor a inscrição em `B`, mantendo o jogo em `A`. Isso prova a ausência de bloqueio no handler até essa fronteira, sob os stubs; **não prova que o escritor real, Firestore ou Rules persistam o estado**. O teste existente `tests/e13-atribuicao-legado-emulator.test.js` cobre atomicidade, limite e conflito de dupla, mas não o cenário pós-sorteio. A porta canônica é diferente: contém recusa explícita ao encontrar jogos físicos.

## Contrato alvo e provas pendentes

1. Definir por estado e alvo: inscrição confirmada já em confronto, inscrição confirmada ainda sem jogo, espera, reserva de vaga, fase futura, resultado/WO e categoria com obrigação de pagamento. Indicar qual comando corrige, reclassifica ou recusa cada caso; não aplicar automaticamente a mesma trava à espera sem decisão de produto.
2. Qualquer alteração permitida deve ter validação autoritativa e consequência explícita em jogo, agenda, classificação, pagamento e notificação quando esses fatos existirem. Se o jogo histórico permanecer em `A`, a interface precisa distinguir categoria atual da categoria daquele jogo.
3. Executar no emulador as duas portas com cenários sintéticos antes/depois do sorteio, jogo iniciado, espera e categoria paga, comparando raiz, partes físicas, inscrições, recibos e resposta. Repetir após falha de rede; a porta antiga não tem recibo de idempotência equivalente.
4. Tornar o comportamento independente de nome/ID do torneio e da origem do modelo, preservando os dados históricos até que uma migração específica seja aprovada.

Esta passagem chega ao nível **P dirigido** apenas no handler legado até a fronteira de escrita. A persistência e a política esportiva pós-sorteio continuam abertas; a reconstrução não substitui decisão do proprietário nem autoriza uma correção automática do código.
