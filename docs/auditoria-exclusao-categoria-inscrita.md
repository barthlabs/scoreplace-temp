# Auditoria: excluir categoria com inscrição ativa

Base: commit `49092741f`, 07/12/2026. Escopo: categoria antes do primeiro sorteio, com inscrição canônica ativa. Caso sintético; nenhum torneio real foi lido ou alterado.

## Intenção e ambiguidade

Renomear, excluir uma categoria vazia e extinguir uma categoria usada são operações distintas. A última afeta inscrições e possivelmente preço, vaga, dupla, agenda e comunicação. O produto ainda precisa definir se ela é oferecida ao organizador, qual confirmação exige e como apresenta a mudança às pessoas afetadas. A regra “categoria com jogo já produzido não muda” está protegida nas portas canônicas examinadas; isso não resolve o caso anterior ao sorteio.

## Portas e comportamento observado

`js/views/tournaments-categories.js` calcula o número de participantes por categoria a partir do elenco e só mostra o botão “Excluir categoria” quando a contagem é zero. Seu handler chama `deleteEmptyTournamentCategory` e exibe “Mova os participantes antes de excluir” quando o servidor devolve `occupied`.

Em torneio com `canonicalRegistrationMigration.fingerprint`, `functions-autodraw/index.js::deleteEmptyTournamentCategory` segue outro ramo: verifica que a categoria pode mudar antes do sorteio e que preço/limite por rótulo não ficaram ligados a ela, mas **não** exige ausência de inscrições. `_categoryDefinitionsForLabels` lê todas as inscrições e chama `category-removal-core.plan`; `_writeCategoryRemoval` retira as inscrições da categoria e cria ou reativa `__uncategorized__` para quem ficou sem outra categoria. A callable tipada `functions/index.js::setTournamentCategoryDefinitions` aplica o mesmo núcleo. A edição geral `updateTournamentConfiguration` também pode chegar a esse planejador; seu ramo específico de exclusão via `excludedCategories` recusa retirar uma categoria ainda atribuída. Logo, a consequência depende da porta e da intenção transportada, não só da categoria.

`category-removal-core.plan` bloqueia inscrição com campos financeiros não nulos, preserva registro retirado no histórico, mantém outra categoria ativa da mesma pessoa e recusa operações que excedam o teto de escritas. Essas guardas reduzem perda de fatos, mas não dão ao organizador uma prévia de quem ficará sem categoria.

## Prova dirigida

Executei o núcleo real `functions/category-removal-core.js::plan` com uma inscrição sintética `uid:alex`, `categoryId:'b'`, `status:'confirmed'`, sem cobrança. O plano devolveu uma atualização `b → withdrawn`, motivo `category_removed`, e a criação de `__uncategorized__` também com `status:'confirmed'`. Repeti com `paymentState:'awaiting_payment'`; o núcleo recusou a remoção pedindo acerto financeiro.

O teste existente `tests/e14-category-emulator.test.js` especifica que `deleteEmptyTournamentCategory` com uma inscrição confirmada retorna `deleted` e grava a sentinela sem categoria. `tests/category-removal-core.test.js` cobre o planejador; `tests/categorias-escrevem-no-fresco.test.js` confere a chamada e as guardas por texto. Nesta passagem executei apenas os testes locais sem emulador. A prova do núcleo não certifica a transação, a UI real, a notificação à pessoa ou a coerência de todas as referências de agenda e regras esportivas após a remoção.

## Contrato a fechar

Definir uma intenção explícita para “excluir vazia” e outra para “extinguir categoria usada”. Para a segunda, preparar prévia com quantidade, identidades afetadas, destino de cada inscrição e dependências de preço/limite/agenda/dupla; exigir decisão consciente antes de gravar e emitir recibo que permita verificar a alteração. Cada porta deve aplicar a mesma política de domínio para a mesma intenção. A sentinela `__uncategorized__` preserva inscrição, mas não é categoria esportiva elegível; a ficha e o participante precisam saber que falta uma atribuição antes do sorteio. Essa decisão de produto não é inferida automaticamente do teste que preserva dados.
