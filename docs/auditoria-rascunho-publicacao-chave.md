# Rascunho e publicação da chave

Base: leitura do código local em 07/12/2026, após `ab7444c21`. O rascunho é um estado de operação do torneio, não um formato esportivo próprio. Esta passagem não acessou torneios reais nem executou Firestore.

## Contrato observado

| Etapa | Fonte e efeito | Proteção localizada |
| --- | --- | --- |
| Gerar primeira chave em revisão | `drawRound` aplica escolhas e gera times, jogos e agenda em memória. Para `stagedDraw` ou competição por times, preserva no torneio o estado anterior mais um marcador `pendingDraw`; grava `draft` completo em `privateDraws/initial` na mesma transação. | O marcador público tem tipo, contagens, data e origem, sem confrontos. `firestore.rules` nega leitura e escrita direta do cofre; `getPendingInitialDraw` relê o torneio e exige UID da organização. |
| Ajustar agenda do rascunho | `setPendingInitialSchedule` relê o cofre, exige a lista completa dos jogos, confere IDs, dia obrigatório e presença de quadra/horário válidos, numera os jogos e aumenta `scheduleRevision` no cofre. | A agenda continua privada; excedente pode ser visto na prévia, mas o gate de publicação recusa extrapolar a janela efetiva. Conferir em teste se toda quadra escolhida pertence ao torneio e não conflita com outro jogo. |
| Publicar ou anular | `resolvePendingDraw` relê torneio e cofre em transação, autoriza organização e revalida quitação/censo de cobrança. Anular retira marcador e cofre. Publicar exige cofre íntegro, confere a janela da agenda, aplica os campos do `draft` à raiz/partes, define visibilidade e só notifica se a chave puder ser pública. | Cobrança e janela são verificadas com o estado fresco. O conteúdo do rascunho é o que vira chave; não há novo sorteio ao publicar. |
| Rodada automática em revisão | O ramo `stagedDraw` guarda `rounds`, classificação e históricos em `pendingDraw` sem escrever a rodada como chave; `resolvePendingDraw` aplica esse pacote ao publicar. | É outra forma de rascunho, distinta do cofre da primeira chave; exige contrato de compatibilidade próprio. |

## Lacuna de vínculo com a configuração

O corpo de `updateTournamentConfiguration` examinado não contém um bloqueio explícito por `pendingDraw`. Sua trava estrutural usa `hasDrawnBracket`, que retorna verdadeiro quando há `matches`, `rounds` ou `groups` materializados; o primeiro rascunho guarda esses dados no cofre e conserva o torneio anterior. A função de geração copia para `draft` campos de jogos, elenco, histórico e fase, mas não grava ali uma assinatura de `fmt2`, categorias, regras de avanço, número/duração de quadras ou outra revisão da configuração efetiva. O marcador também não traz essa assinatura. No caminho de publicação localizado, há revalidação explícita de cobrança e agenda, mas não foi localizada uma comparação geral entre a configuração esportiva atual e a que gerou o `draft`.

Isto estabelece uma **lacuna de prova e de contrato**: uma edição válida para o torneio antes da chave pode ocorrer enquanto há rascunho, e ainda é preciso demonstrar que o pacote privado não fica incompatível com ela. A leitura estática não prova que uma publicação incorreta ocorreu; outras invariantes de escrita e formatos específicos podem impedir casos particulares. O teste precisa atravessar a Function de edição e a publicação com o mesmo documento sintético.

## Contrato alvo verificável

1. Gerar rascunho registra a revisão/fingerprint dos **insumos que determinam confrontos e agenda**, separada de nome, visibilidade e arte. Uma mudança nesses insumos enquanto o rascunho existe deve exigir anulação e nova geração ou uma transformação explícita, validada e auditada. Não congelar correções de apresentação sem motivo esportivo.
2. Publicar relê a configuração e o elenco autoritativos e compara com a base do rascunho antes de materializar jogos. Revalidar apenas a janela e a cobrança não demonstra equivalência da regra esportiva. O comando deve falhar fechado com motivo revisável quando a base mudou.
3. A agenda editada no cofre é uma revisão do mesmo rascunho, não um novo sorteio. Publicar conserva os IDs, confrontos, quadras, horários e números de jogo aprovados, sujeito à janela e às restrições atuais.
4. Cobrir primeira chave e rodada posterior separadamente; proteger também os caminhos automáticos e os rascunhos históricos sem assinatura, com recusa ou reconciliação explícita. Documentos legados não recebem uma fingerprint inventada por inferência de nome ou ID de torneio.

## Prova necessária

Com IDs sintéticos distintos: gerar rascunho, inspecionar somente o marcador público e o cofre via porta autorizada, alterar cada insumo esportivo por `updateTournamentConfiguration`, tentar publicar, anular e gerar novo rascunho; repetir com mudança apenas de nome/visual. Testar agenda revisada, pagamento alterado, elenco alterado, fase futura, rodada automática e retry concorrente. Conferir transações, Rules e avisos no emulador. Os testes atuais de UI e inspeção de fonte demonstram controles e caminhos específicos, não essa matriz de concorrência.

Nesta passagem passaram `tests/l7-pending-draw-cf-only.test.js`, `tests/pending-draw-review-controls.test.js` e `tests/publicar-sorteio-nao-sobrescreve-resultado.test.js`. São testes locais de fonte e interface simulada; nenhum executou a sequência edição → publicação no Firestore.
