# Promover uma linha antes da eliminatória

**Base examinada:** `43aef4651` (08/12/2026). Execução do predicado real da interface e de `buildPhaseBrackets` com grupos sintéticos; nenhuma transação ou torneio real foi executado.

## Intenção e cadeia atual

A transição pode distribuir classificados por linhas paralelas. O organizador escolhe se a melhor equipe da linha inferior sobe para a superior; a escolha é de mérito e deve deixar claro quem muda de linha e o efeito sobre confrontos. Em `js/views/phases-engine.js`, `_advanceMultiPhase` calcula as populações por `selectQualifiers`, oferece o painel quando `_phasePromoteHelps(lines)` é verdadeiro e `_promoteAsked` ainda não existe. O painel em `js/views/tournaments-draw-prep.js` afirma que promover deixa **todas as linhas pares** e com adversário. Ao confirmar, `setPhasePromotion` grava `_promoteLines` como 1 ou 0 na próxima fase; `buildPhaseBrackets` consome o valor na materialização.

## Contraexemplo sintético

O predicado `_phasePromoteHelps` não conta uma linha de tamanho 1 como ímpar: usa `size > 1 && size % 2 === 1`. Para linhas **3/2**, oferece a promoção porque vê um ímpar antes e zero depois, embora a transformação seja **4/1**. O controle 25/25 oferece corretamente 26/24; 2/3 não oferece, pois resultaria 3/2. O erro está na promessa do painel para a fronteira com duas equipes na linha inferior, não em um nome de torneio.

Executei `buildPhaseBrackets` real com cinco competidores sintéticos, ranking A–E e duas linhas. Sem promoção, `byDest` foi Ouro `[A,B,C]` e Prata `[D,E]`, com partida D × E na Prata. Com `_promoteLines:1`, ficou Ouro `[A,B,C,D]` e Prata `[E]`; o motor criou na Prata um jogo E × `BYE (Avança Direto)` (`isBye:true`). Assim a alternativa oferecida não cumpre a explicação “todas as linhas ficam pares → todo mundo tem adversário”. Não se conclui que a promoção seja sempre ruim: ela elimina a folga da Ouro, mas transfere a situação para uma linha unitária. A política para linha unitária e o texto honesto da escolha precisam de decisão de produto.

`node tests/phase-promote-line.test.js` passou 15 verificações e `node tests/duas-portas-um-classificado.test.js` passou. Eles cobrem 4/4, 35/35 e identidade da dupla, mas não confrontam o par 3/2 com a promessa da tela. A prova atual é do predicado e do motor em memória; não confirma que uma configuração publicada produziu 3/2, que a callable aceitou o clique em transação ou que um usuário viu o BYE.

## Contrato a fechar

Definir, para cada população de linhas, se oferecer promoção exige que todas as linhas resultantes tenham adversário, se uma linha unitária é uma opção admissível, ou se a tela deve mostrar explicitamente o BYE. A prévia e o motor devem calcular a mesma distribuição e os mesmos confrontos. Validar a escolha contra o estado fresco na porta que a grava, inclusive depois de correção de classificação ou avanço concorrente; o predicado só no navegador não fecha esse contrato. Testar 1/3, 2/3, 3/2, 3/3 e linhas com mais de dois destinos, além de dois IDs sintéticos com a mesma configuração.
