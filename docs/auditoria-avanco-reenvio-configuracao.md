# Auditoria: avanço de fase reenvia configuração da tela

Base: `a60202a53` (07/12/2026). Escopo: `phaseChoices` no comando `advanceTournamentPhase`. Nenhum torneio real foi consultado ou alterado.

## Contrato pretendido e caminho observado

As rodadas classificatórias e a política da chave são decisões configuradas na ficha única. Avançar a fase deve usar o torneio fresco e, quando existir uma decisão nova de transição, registrar apenas essa escolha com validação e contexto. O cliente monta `phaseChoices` com `bracketResolution` e `classificationRounds: phase.rounds` para **todas** as fases de sua cópia local, em dois caminhos de `advanceMultiPhase` (`js/views/phases-engine.js:4020-4044,4115-4125`). Esses campos podem, portanto, ser um eco da configuração já salva, e não uma escolha feita naquele clique.

`advanceTournamentPhase` relê o torneio dentro da transação, decide se a fase pode avançar e então percorre `phaseChoices` por índice. Para cada fase existente, aceita qualquer `bracketResolution` textual de até 32 caracteres e substitui `rounds` por `classificationRounds` inteiro entre 1 e 30 (ou pelo alias legado `swissRounds`); não compara os valores recebidos com a configuração fresca, não restringe ao índice da fase atual e não verifica se houve mudança deliberada. Isso ocorre antes de calcular as entradas e materializar a próxima fase (`functions-autodraw/index.js:7813-7883`). A política `bracketResolution` é ignorada pelo construtor atual da eliminatória simples, que usa `politicaDaChave` (`js/views/phases-engine.js:2249-2254`); sua persistência ainda não equivale a uma escolha efetiva da chave.

## Prova dirigida e limite

Executei o bloco `phaseChoices.forEach` extraído literalmente de `functions-autodraw/index.js`, com documento fresco sintético `phases=[{kind:'classification',rounds:5},{kind:'elimination',rounds:1}]` e payload de cliente `[{classificationRounds:3,bracketResolution:'arbitrary'},{classificationRounds:4}]`. A saída ficou `rounds=[3,4]` e `bracketResolution:'arbitrary'` na primeira fase. A prova estabelece que o bloco substitui configuração por um eco divergente de qualquer índice com valores que passam seus filtros locais. Não executei autenticação, decisão de pendências, transação, gravação, materialização nem concorrência real. O código da UI normalmente ecoa seus próprios valores; a divergência exige tela desatualizada ou cliente que envie outra lista.

`tests/advance-decisions-contract.test.js` valida `classificationRounds` no contrato de decisões de sorteio, mas não é teste desta lista `phaseChoices` do avanço. `tests/l7-advance-phase-cf-only.test.js` confere a presença da tradução do alias no código, não a recusa de eco antigo. A [auditoria da transição](auditoria-transicao-fases.md) cobre a elegibilidade esportiva e a publicação, não esta mutação de configuração.

## Verificação de conclusão antes da mutação

Na leitura de 07/12/2026, a ordem no corpo da callable é: `_phasePendingDecision.decide(t, phaseCompleteFn(t), ...)` em `functions-autodraw/index.js:7842-7850`; depois `phaseChoices.forEach` substitui `t.phases[index].rounds` em `:7865-7877`; não há segunda chamada de `phaseCompleteFn(t)` antes de `materializePhaseFn`. O navegador envia os números de todas as fases da cópia local (`js/views/phases-engine.js:4118-4124`).

Executei `phases-engine.phaseComplete` real em Node com três fases sintéticas e `currentPhaseIndex:1`. A fase posterior tinha uma rodada em `phaseRounds[1]`, um jogo decidido e `phases[1].rounds:1`: o leitor retornou `true`. Ao alterar apenas `phases[1].rounds` para `2`, como o bloco de `phaseChoices` aceita, o mesmo leitor retornou `false` (`actual:1`, `planned:2`). Assim, uma escolha divergente aplicada **após** a decisão de pendências torna falsa a premissa usada para permitir o avanço. A prova executou o leitor real e a ordem foi inspecionada no handler; não executei o handler completo, materialização, commit ou concorrência. Ela não demonstra que o navegador normalmente envia uma escolha divergente; tela antiga ou outro cliente são condições do contraexemplo.

## Invariantes a fechar

1. Separar no comando de avanço **configuração já persistida** de **nova decisão de transição**. O servidor deve calcular a primeira do torneio fresco; uma decisão nova deve declarar a fase-alvo, o motivo, valores permitidos e a revisão esperada ou outra pré-condição suficiente. Um eco de todas as fases não deve substituir configuração fresca.
2. Validar a semântica de `classificationRounds` conforme o tipo e estado da fase e preservar o número que já gerou jogos. Decidir como tratar `bracketResolution` histórico depois de confirmar todos os consumidores, sem promovê-lo a segunda política da chave.
3. Provar em emulador: tela A lê cinco rodadas, outra edição autorizada muda a decisão antes de materializar, A tenta avançar com eco de três; comparar recusa/recibo, fase persistida, jogos e auditoria. Repetir para fase posterior, retry, alias legado e dois IDs sintéticos. Não inferir uma regra pelo nome do evento.
4. Se uma mudança de rodadas for admitida no mesmo comando de avanço, calcular conclusão e pendências **depois** de aplicar e validar a nova configuração sobre o documento fresco. A decisão precisa respeitar jogos já materializados e sua origem; conferir novamente somente no navegador não fecha a corrida.
