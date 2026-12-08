# Correção de resultado em fase anterior após avanço

Leitura do checkout em 07/12/2026. Esta passagem separa a intenção registrada na tela da regra autoritativa do resultado. Trata qualquer torneio com fases sucessivas; nomes de eventos não selecionam comportamento.

## Contrato observado

`functions-autodraw/result-core.js::applyResult` recusa, em torneio `rulesContractVersion >= 2`, **qualquer** comando para um jogo cujo `phaseIndex` seja menor que `currentPhaseIndex`, antes de analisar ator, placar, consenso ou descendentes. Devolve `later-phase-already-started`. O teste existente `functions-autodraw/test-result-core.js` verifica essa recusa para correção direta e reabertura de um jogo da fase 0 quando a fase 1 é atual. Executei o mesmo núcleo com jogo da fase 1 e fase 2 atual: ambos os comandos foram recusados e o objeto permaneceu idêntico. A guarda preserva a chave já publicada, mas também impede correção que não trocaria classificados ou que apenas completaria informação de placar.

`js/views/bracket.js::_renderPhaseBracket` conserva `canEnterResult` ao exibir uma fase anterior de índice maior que zero; o comentário declara que organizador/árbitro podem corrigir e participantes podem propor. O teste `tests/fase-anterior-permite-correcao-com-consenso.test.js` afirma a presença desse caminho por inspeção do código, não por transação. Para a fase 0, o revelador costuma usar `_renderPhase0ReadOnly`; esta passagem **não** afirma que toda fase anterior mostra edição. `js/store.js` reconhece a recusa do servidor e mostra “Correção exige revisão da chave”. Assim, oferecer a ação na fase anterior e garantir que ela produza uma correção são contratos diferentes hoje.

O avanço de grupos pode guardar `phaseGroupStandings[índice]`, cuja ordem alimentou a fase seguinte; `capturePhaseGroupStandings` grava também pontuação e identidade disponível. Antes de avançar, o núcleo de resultado invalida `classifCongelada` do grupo afetado quando uma correção ocorre. Depois de mudar o índice global, a guarda acima impede a correção simples. Não concluir que o snapshot deveria ser apagado automaticamente: ele documenta a chave publicada. Falta um **comando de revisão** que decida e registre se o resultado anterior pode ser retificado preservando os classificados, se exige reconstruir apenas dependências ainda não jogadas ou se requer resolução manual de jogos já disputados.

## Prova e limite

- Núcleo real em memória: `rulesContractVersion:2`, `currentPhaseIndex:2`, jogo decidido com `phaseIndex:1`; payload de correção e `reopen-result` retornaram `ok:false`, `reason:'later-phase-already-started'`, sem mutação. Nível **P** para essa regra.
- Tela, mensagem e consumidor do snapshot: trilha localizada no código e testes de inspeção. Nível **T** para a composição. Não houve clique em navegador, callable, Firestore ou torneio real.
- `currentPhaseIndex` é global; a agenda intercalada pode instalar uma chave por categoria antes de incrementá-lo. A [auditoria de transição](auditoria-transicao-fases.md) mostra marcadores adicionais. Esta prova não avalia a guarda por categoria nem a regra de correção de cada porta intercalada.

## Contrato a fechar

1. Declarar quando a correção de um jogo da origem é permitida sem rever a etapa dependente. A decisão deve olhar elegibilidade e jogos publicados, não apenas o índice global.
2. Se a classificação/cota mudar, oferecer prévia dos classificados, confrontos, agenda, títulos e registros afetados, com comando e recibo próprios. Nenhum jogo já disputado muda por recálculo silencioso.
3. A tela deve mostrar o estado real da ação para cada fase e categoria: correção direta, revisão necessária ou bloqueio com motivo. Propostas de participantes não podem prometer aprovação que o servidor sempre recusará.
4. Provar com dois IDs sintéticos: placar parcial, correção sem troca de classificados, troca antes de jogos dependentes, troca após jogo dependente, desempate e avanço intercalado por categoria. Conferir snapshot histórico e resultado físico após retry.
