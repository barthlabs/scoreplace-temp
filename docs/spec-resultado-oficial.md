# Resultado oficial, correção e derivados: contrato reconstruído

Leitura estática do código em 07/12/2026. Primeira passagem pelo lançamento de placar, consenso, correção, avanço, classificação, títulos e auditoria. O objetivo do produto é uma única cadeia de fatos: a pontuação escolhida na configuração da fase governa o jogo; o resultado confirmado governa classificação e chave; os derivados são recalculados ao corrigir o fato. Nome ou ID do torneio não decide nenhuma dessas regras.

## Cadeia observada

| Passo | Fonte/porta | Efeito e limite |
| --- | --- | --- |
| Entrada | `js/views/bracket.js` compõe o placar; `js/store.js::commitResultTx` chama `applyMatchResult`. | O cliente interpreta inputs e monta `payload`. A [auditoria da validação](auditoria-validacao-placar.md) reproduziu aceitação de set legado impossível e vencedor contraditório com os sets; a validação esportiva no servidor é parcial. |
| Autoridade | `functions-autodraw/result-core.js::authorize` lê `resultEntry` da fase; o ator é identificado por UID. | Organizador/coorganizador lança; jogador só se permitido e pertencente ao jogo; árbitro confirmado só se a fase permite e ele não joga. Disputa fica para organização. Não atribuir autoridade pelo nome exibido. |
| Consenso | `applyResult` distingue `pending`, `counter-pending`, `approve-pending`, `contest-pending`, `in-progress` e `applied`. | Set em progresso ainda não é vitória. Proposta de um lado exige confirmação do outro quando aplicável; contraproposta preserva a anterior; contestação não aceita placar novo. Resultado ao vivo tem caminho próprio. |
| Persistência | `functions-autodraw/index.js::_aplicaPlacarNaTransacao` lê torneio fresco, hidrata partes, aplica motor, reconcilia agenda/quadra/desempate/títulos e grava pelo boundary. | O jogo físico em `tournaments/{id}/matches/{matchId}` é a fonte canônica para torneios divididos. A mesma transação grava `scoreAudit`, recibo de operação e caixa de saída de notificação quando cabível. `firestore.rules` nega escrita direta do cliente na subcoleção de jogos. |
| Leitura após save | A callable devolve recorte do jogo; `commitResultTx` atualiza o card ou relê jogo físico, invalida cache e repinta a chave. | Confirmação da gravação e confirmação visual são eventos distintos. Se o jogo não pôde ser exibido, o cliente avisa e não deve convidar um segundo lançamento para corrigir apenas a tela. |
| Correção | `reopen-result`, `reset-match` e `revert-wo` exigem organização; correção de placar decidido passa por guarda de descendentes. | Jogo posterior iniciado/decidido bloqueia reabertura automática; não se apaga a árvore já jogada. Reabrir remove vencedor UID, placar, slots propagados, snapshots de classificação/desempate e títulos afetados. O histórico preserva a decisão anterior. |
| Fase anterior | `result-core.applyResult` recusa jogo com `phaseIndex < currentPhaseIndex` no contrato novo, antes de avaliar o placar; a tela pode oferecer edição em fases anteriores de índice maior que zero. | A [auditoria da fronteira](auditoria-correcao-fase-anterior-apos-avanco.md) reproduziu correção direta e reabertura recusadas. Revisão da classificação/chave publicada precisa de comando e critério próprios; a UI não deve prometer correção direta onde a porta autoritativa a recusa. |
| Chave preparada e chamada | A ativação por chamada pode mover o índice global para a fase seguinte quando todas as categorias têm chave instalada, mesmo sem resultado dos jogos classificatórios chamados. | A [prova com duas categorias](auditoria-ativacao-precoce-bloqueia-placar.md) terminou com dois placares pendentes e `later-phase-already-started` no primeiro lançamento. É composição de núcleos em memória; falta teste transacional. |
| Derivados | O motor atualiza classificação e avanço; `advanceTournamentPhase` materializa fase seguinte; `ScoreplaceTournamentTitles.resolve` calcula títulos após resultado. | Classificação e títulos são projeções dos fatos e da configuração. O avanço publicado cria dependências que podem bloquear correção simples, exigindo revisão explícita da chave. |

## Fila offline: contrato implementado e uso atual

`js/firebase-db.js::enfileirarPlacar`, a Rule de `resultQueue` e o gatilho `applyQueuedResult` implementam intenção offline com UID do autor, reautorização sobre torneio fresco e recibo para reentrega. Porém a busca de invocações no código do produto encontrou apenas a **definição** de `enfileirarPlacar`. `js/store.js::commitResultTx` não a chama após falha: retorna erro e pede nova tentativa. Comentários que dizem que essa fila é o fallback vigente estão defasados. A existência do gatilho e de seus testes não prova que o usuário consiga lançar sem rede. A decisão de produto entre “falha imediata” e “intenção pendente” precisa ser explícita, com status visível e teste de reconexão; não ativar a fila apenas por estar implementada.

## Resolução da regra de pontuação por partida

O jogo precisa carregar sua fase de origem como parte de sua identidade esportiva. O índice global `currentPhaseIndex` descreve o andamento do torneio; não pode reclassificar retrospectivamente um jogo antigo. A [auditoria de identidade da fase](auditoria-identidade-fase-jogo-sem-indice.md) encontrou leitores divergentes para o mesmo jogo sem `phaseIndex`: rótulo e W.O. podem seguir a fase corrente, enquanto a pontuação usa a fase inicial. Essa reprodução foi sintética e não demonstra ocorrência em torneio real.

Contrato requerido:

1. Todo jogo novo recebe `phaseIndex` explícito ao ser criado, inclusive em cada parte física do torneio dividido. Todas as portas autoritativas validam e preservam esse vínculo.
2. Um único resolvedor determina a fase e a pontuação efetiva. Resultado, placar ao vivo, W.O., dashboard, classificação, súmula, correção e mensagens usam o mesmo resultado do resolvedor.
3. A configuração de pontuação da fase é a fonte efetiva. Uma fase pode herdar um valor padrão somente quando sua configuração persistida não o sobrescreve; o fallback deve ser determinístico e documentado. A falta de `phaseIndex` não autoriza inferir a regra pela fase atualmente ativa.
4. Para jogos legados sem vínculo demonstrável, o sistema não inventa uma fase. A leitura identifica a ambiguidade e preserva o registro; qualquer política operacional para resolver ou continuar com esse jogo é uma decisão ainda pendente.
5. Resolver a regra não substitui a validação esportiva: o servidor reconstrói sets, desempates, vencedor e UIDs a partir do payload e valida tudo contra a regra resolvida antes de produzir efeitos.

Aceite verificável: dois documentos com IDs e nomes diferentes, a mesma configuração e jogos com os mesmos `phaseIndex` resolvem a mesma pontuação; avançar `currentPhaseIndex` não altera a pontuação, rótulo ou regra de W.O. de jogo existente. O cenário de legado sem índice precisa produzir o estado ambíguo especificado, sem fallback para fase 0 ou para a fase corrente. Cobrir isso em chamada direta, aprovação de proposta, placar ao vivo, correção, W.O., dashboard e súmula, tanto no agregado quanto em partes físicas.

## Requisitos verificáveis

- **RES-01 — Uma regra de pontuação.** O resultado só é aceito se satisfizer a regra efetiva da partida e da fase, no servidor, para entrada manual, ao vivo, relógio ou outro cliente.
- **RES-01a — Regra fixa antes do jogo.** O padrão do esporte pode propor a configuração, mas [abrir o placar](auditoria-pontuacao-padrao-fora-ficha.md) não pode gravar outra pontuação no torneio depois de jogos ou encerramento sem uma revisão explícita e validada. A callable atual não compartilha as guardas da ficha.
- **RES-02 — Uma autoridade.** O mesmo comando e ator recebem a mesma decisão sobre um documento fresco, independentemente da tela ou versão do cliente; concorrência e repetição usam recibo estável.
- **RES-03 — Consenso explícito.** Pendente, contraproposta, contestação, aprovação e resultado final são estados distintos; a UI não apresenta pendente como oficial.
- **RES-04 — Correção com dependências.** Corrigir ou reabrir invalida todos os derivados afetados e preserva trilha de auditoria; descendente jogado impede desfazer silenciosamente.
- **RES-05 — Exibição fiel.** A tela mostra o jogo físico confirmado ou informa que a exibição ainda não foi confirmada, sem pedir novo lançamento do mesmo fato.
- **RES-06 — Offline verdadeiro.** Se o produto oferecer intenção offline, a tela deve separar “salvo no aparelho”, “entregue”, “aplicado” e “recusado”, com idempotência e recuperação após reinício.
- **RES-07 — Identidade estável da fase.** A regra esportiva e a interpretação operacional de uma partida usam o mesmo vínculo persistido com a fase de origem; avançar o estado global não altera a identidade de partidas existentes. Dados sem vínculo demonstrável são ambíguos até resolução autorizada.

## Próximas provas necessárias

A [matriz dos derivados do resultado](contrato-derivados-resultado-oficial.md) distingue alterações no mesmo commit, outbox e gatilhos posteriores. Ela registra também que uma falha no desempate automático deixa `phaseTieAutoError` enquanto o resultado pode ser gravado; não tratar esse estado como classificação pronta.


1. Completar a [matriz configuração → payload → validação → vencedor](auditoria-validacao-placar.md), cobrindo sets parciais, tie-break, W.O. e formatos por fase. A leitura e a reprodução já demonstraram que a validação esportiva no servidor é parcial; o comentário do `result-core.js` atribui interpretação ao cliente.
2. Rodada completa desde um jogo de cada topologia até classificação, avanço, título e correção, inclusive grupos, fase intercalada e torneio dividido; cruzar a identidade da fase com pontuação, W.O., rótulo e súmula. O teste de playthrough atual cobre topologias selecionadas, sem Firestore.
3. Teste de concorrência com dois autores, repetição do mesmo `operationId`, perda da resposta da callable e correção seguida de notificação; comparar jogo físico, recibo, auditoria, classificação e tela.
4. Decisão e teste da experiência offline, porque a fila está implementada mas não conectada ao `commitResultTx` atual.

## Evidência deste corte

Trechos lidos de `functions-autodraw/result-core.js`, `functions-autodraw/index.js`, `js/store.js`, `js/views/bracket.js`, `js/firebase-db.js` e `firestore.rules`. Passaram `functions-autodraw/test-result-core.js` (93 asserções), `test-result-playthrough.js` (19), `tests/queued-score-idempotency.test.js` e `tests/operation-queue-protocol.test.js`. Os dois últimos provam partes do contrato de recibo/protocolo da fila, não que a tela a invoque. Não houve escrita em torneio real nem mudança no comportamento do produto.
