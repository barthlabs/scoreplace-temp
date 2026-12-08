# Rodada manual de fase posterior além do plano

Leitura do checkout em 07/12/2026. O cenário trata uma classificatória incremental posterior, com rodadas em `phaseRounds[i]`. Quantidade de rodadas e fase atual devem vir da configuração do organizador e do estado esportivo, independentemente do nome do torneio.

## Portas observadas

`phases-engine.phaseComplete` exige, para `phaseRounds[cur]`, que o número de rodadas alcance `phases[cur].rounds` e que os jogos materializados estejam resolvidos. O teste `js/views/phase-brick4.test.js` cobre duas rodadas planejadas: depois da primeira, fase incompleta; depois da segunda resolvida, completa. A proteção contra **conclusão prematura** existe neste armazenamento.

`functions-autodraw/index.js::closePhaseLeagueRound`, por sua vez, aceita `phaseIdx` do pedido, procura o slot, confere organização e jogos da última rodada, mas não compara `phaseIdx` a `currentPhaseIndex`, não confere que a fase é classificatória incremental corrente, não confere `status:'finished'` e não limita `maxR` ao total `phases[phaseIdx].rounds`. Chama `_phaseGenNextLeagueRound(t, phaseIdx)`, que acrescenta uma rodada ao slot sem fazer essas verificações. `force` pode dispensar a conclusão da última rodada; não precisa estar ativo para o caso abaixo.

## Contraexemplo dirigido

Materializei, em memória, uma fase posterior incremental com oito pessoas e duas rodadas planejadas. Gerei e resolvi as duas; `phaseComplete` retornou `true`. Depois coloquei `currentPhaseIndex:2` e chamei o gerador real para a fase 1: ele criou uma **terceira rodada** em `phaseRounds[1]`, mantendo o índice em 2.

Executei em seguida o corpo real de `closePhaseLeagueRound` num harness de callable com torneio fresco sintético, organizador autorizado e gravador substituído. Pedido `{phaseIdx:1, force:false}` retornou `ok:true`, deixou três rodadas para duas planejadas e chamou o gravador uma vez. Nível **P** para motor e corpo da callable até a fronteira do gravador; não houve plano de escrita completo, transação Firestore, Rules, agenda real nem publicação. A ausência das guardas foi confirmada também no corpo da função, sem extrapolar para outras portas automáticas.

Este é um problema diferente da [rodada extra da fase posterior pela porta legada](auditoria-rodada-extra-fase-posterior.md): aquela opera `t.rounds` da fase inicial; esta usa o slot posterior correto, mas aceita uma fase histórica e ultrapassa o plano.

## Contrato a fechar

1. “Encerrar a rodada atual” precisa identificar o torneio e a fase correntes no documento fresco. Índice vindo do cliente é condição de concorrência a conferir, não autoridade para escolher outra fase.
2. O número configurado é teto da geração ordinária. Extensão deliberada deve ser decisão e comando separados, com novo total persistido antes de gerar jogo, agenda revista e recibo; nenhuma rodada já publicada pode ser refeita.
3. Antes de gerar, verificar fase classificatória incremental, torneio não encerrado, última rodada decidida ou política explícita de pendências e ausência de avanço para fase seguinte. Provar que o gerador e o fechamento consultam a mesma revisão do plano.
4. Testar no emulador fase atual em 1, fase avançada em 2, total atingido, `force`, retry, dois IDs sintéticos e torneio dividido. Conferir `phaseRounds`, resultados físicos, agenda, histórico e notificação.
