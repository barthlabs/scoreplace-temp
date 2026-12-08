# Auditoria: reparo da chave sem escopo de fase e categoria

Base: código local em 07/12/2026. Cenários sintéticos executados no motor do navegador, na cópia vendorizada da Function e no handler com Firestore simulado; nenhum torneio real foi consultado ou alterado nesta passagem.

## Contrato de domínio

Uma chave eliminatória pertence a uma **fase × categoria** (ou a uma disputa geral declarada). Reparar uma rodada ausente deve contar e ligar somente os confrontos desse escopo, preservando as ligações e resultados de todas as outras fases e categorias. O reparo precisa ser idempotente e deixar a chave resultante verificável antes da escrita.

## Porta e leitura observadas

`functions-autodraw/index.js::reconcileBracket` aceita organização **ou participante**, relê o torneio na transação e chama `_ensureFutureRounds(t, false, ...)`. Se esse ou outro reparo modificar o agregado, passa o objeto a `_gravaTorneio`. `js/views/bracket.js` pode pedir a reconciliação ao abrir a chave.

Em `js/views/bracket-logic.js` e `functions-autodraw/vendor/bracket-logic.js`, `_ensureFutureRounds` confirma apenas que a **fase corrente** é eliminatória. Depois filtra `t.matches` por `bracket` (exclui `lower`, `grand` e terceiro lugar), mas não por `phaseIndex` nem `category`. Constrói `roundsMap` só pelo número da rodada, calcula a quantidade de rodadas a partir de todos os jogos da primeira coluna, adiciona confrontos sem categoria e liga os jogos anteriores por posição no array. O teste `tests/reparo-chave-nao-sobrescreve-placar.test.js` inclui uma fase posterior, mas seu fixture tem apenas jogos da fase eliminatória em `t.matches`; não testa coexistência com jogos anteriores ou outra categoria.

## Provas dirigidas

Executei o helper real nos dois motores, com `rulesContractVersion:2` e relógio fixo. Controle: duas semifinais da fase 1, sem outros jogos, produziram uma final na rodada 2 e um terceiro lugar na rodada 2.

1. **Fases misturadas.** Acrescentei dois jogos da fase 0, `bracket:'group'`, na mesma rodada 1, deixando duas semifinais da fase 1. Ambos os motores passaram a contar quatro jogos na rodada 1, criaram **duas** partidas na rodada 2 e uma na rodada 3, todas com `phaseIndex:1`. Os dois jogos classificatórios receberam `nextMatchId` para a primeira partida da fase eliminatória. O terceiro lugar foi deslocado para a rodada 3. O armazenamento canônico comporta esse cenário: `bracket-model::_appendCanonicalColumn` diz que jogos classificatórios novos podem morar em `t.matches`, e `phases-engine` também concatena confrontos materializados nesse array.
2. **Categorias misturadas.** Numa fase eliminatória única, pus duas semifinais em A e duas em B, todas na rodada 1. O motor do servidor criou duas partidas sem `category` na rodada 2 e uma final também sem categoria na rodada 3; ligou a partida derivada de A e a derivada de B à mesma final. O terceiro lugar criado também ficou sem categoria. Cada categoria, isoladamente, precisaria de uma final própria na rodada 2.

Executei também o corpo literal de `reconcileBracket` com predicados reais de autoridade, núcleo real e transação/gravador simulados. Nos dois cenários, uma chamada do participante retornou `changed:true` e alcançou o gravador **uma vez**: no primeiro, os jogos da fase 0 já tinham `nextMatchId` para a fase 1; no segundo, as três partidas novas chegavam sem categoria. Os outros reconciliadores rodaram no mesmo handler, sem impedir esses efeitos.

Nível **P** para mutação do núcleo e chegada ao gravador simulado; **T** para persistência Firestore, navegador e efeitos posteriores. Não executei callable implantada nem censo atual; não afirmo que um torneio real tenha sofrido esse reparo.

## Contrato a fechar e prova de integração

Delimitar o reparo por fase e categoria antes de calcular colunas ou criar `nextMatchId`. Exigir que a topologia existente seja coerente com a configuração desse escopo; se houver jogos de outra fase/categoria, ignorá-los sem alterar suas ligações. Não derivar a categoria da posição no array e não criar final geral quando houver chaves separadas. Provar a operação no documento fresco, incluindo jogos já concluídos, duas categorias, fase classificatória ainda presente, BYE, terceiro lugar, dupla eliminatória e repetição do mesmo pedido; verificar partes físicas, recibo e nenhuma ligação cruzada. A interface de criação/edição deve representar se a eliminatória é geral ou separada por categoria, sem depender de nome ou ID do torneio.
