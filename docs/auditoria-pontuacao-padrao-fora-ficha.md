# Auditoria: pontuação padrão gravada fora da ficha única

Base: código local em 07/12/2026. Handler real executado com Firestore simulado, sem consulta ou alteração de torneio real.

## Contrato de domínio

A pontuação inicial e a pontuação própria de cada fase são decisões do organizador na criação/edição. O padrão do esporte pode preencher uma **proposta inicial**, mas abrir um placar não deve mudar a regra salva nem reinterpretar jogos já publicados. Qualquer correção após resultado exige revisão explícita dos fatos afetados, validação da regra inteira e recibo compreensível. A mesma configuração deve valer para qualquer torneio, sem seleção por nome ou ID.

## Duas portas observadas

- `js/views/bracket-ui.js` resolve a pontuação efetiva de um jogo. Se ela não é `sets`, o jogo é da fase 0 ou não tem índice (`!(m && m.phaseIndex)`) e o esporte tem padrão `sets`, o navegador usa esse padrão **imediatamente** no placar ao vivo e despacha `setDefaultTournamentScoring` sem esperar a resposta. O teste condicional não distingue pontuação ausente de `simple` escolhida explicitamente. A Function só autoriza organização; a tela pode tentar a chamada de outro ator, mas esta passagem não executou esse fluxo no navegador.
- `functions-autodraw/index.js::setDefaultTournamentScoring` autentica organização e relê o torneio em transação. Confere apenas `scoring.type === 'sets'`; se `t.scoring.type` já é `sets`, devolve `changed:false`. Caso contrário, copia o objeto recebido para `t.scoring` e chama `_gravaTorneio`. Não confere esporte, `fmt2`, fase, chave, resultados, estado `finished` ou limites de sets/games. A porta `updateTournamentConfiguration` da ficha recusa qualquer patch para torneio `rulesContractVersion >= 2` já encerrado; a callable do placar não compartilha essa guarda.

## Prova dirigida

Executei o bloco literal de `bracket-ui.js` com torneio sintético de Beach Tennis e `t.scoring:{type:'simple',target:7}`. O mapa real de `js/views/sport-rules.js` define padrão `sets` para essa modalidade; o teste injetou os mesmos campos essenciais. Para `phaseIndex:0`, o bloco mudou a pontuação **local** para `sets` e chamou a callable. Para `phaseIndex:1`, manteve `simple` e não chamou. Essa prova é do bloco isolado, não de abertura completa da tela nem de resposta assíncrona da Function.

Executei também o corpo literal da callable com `_isTournamentAdmin` real, leitura/transação e gravador simulados. Dois torneios sintéticos:

1. `status:'finished'`, um jogo da fase 0 já decidido por `7×3` e `t.scoring:{type:'simple'}`. Pedido da organização `{type:'sets',setsToWin:2,gamesPerSet:6}` retornou `changed:true` e alcançou o gravador uma vez com a pontuação nova, preservando o vencedor histórico. Não calculei como os leitores posteriores interpretariam esse placar.
2. `status:'open'`, sem jogos e com pontuação simples. Pedido `{type:'sets',setsToWin:-3,gamesPerSet:-2}` também retornou `changed:true` e alcançou o gravador com esses valores. Isso prova a ausência de validação semântica **nesse handler**; o escritor real pode aplicar outras transformações, não executadas aqui.

Os testes `tests/l7-default-scoring-cf-only.test.js` e `tests/formato-da-partida-por-fase.test.js` passaram (o segundo com 51 asserções). O primeiro só verifica por texto que a gravação saiu do navegador e foi para a Function; o segundo confirma a escolha de pontuação por fase nas entradas que cobre. Nenhum cobre um torneio já encerrado nem objeto de pontuação inválido enviado à callable. Nível **P** para bloco local e handler até gravador simulado; **T** para navegador completo, persistência real, leitura posterior e base histórica.

## Contrato a fechar

O padrão do esporte deve ser resolvido na criação/edição e persistido como decisão explícita antes de gerar jogos, ou aplicado somente como leitura provisória sem mudar o torneio. Se a organização precisar corrigir a regra depois, a operação deve analisar fases e jogos já materializados, recusar alteração incompatível ou apresentar revisão com consequências verificáveis. Validar o objeto inteiro no servidor, inclusive valores, combinações de tie-break e vantagem, e garantir que a regra efetiva da fase é a usada no placar. Provar abertura do placar por organização e participante, sucesso/falha da callable, torneio sem jogos, com chave, com resultado e encerrado, além de repetição e retorno à ficha. A proteção contra placar esportivamente inválido continua na [auditoria da validação do resultado](auditoria-validacao-placar.md).
