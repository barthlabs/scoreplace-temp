# Auditoria: encerramento esportivo após fechamento por inatividade

Base: `d8833bef4` (07/12/2026). Escopo: transição entre a varredura de abandono, a finalização esportiva e a reabertura. Leitura do código local, sem consultar ou alterar torneios reais.

## Intenção e trilha observada

A decisão registrada em `functions/abandon-core.js` e no teste `tests/torneio-abandonado.test.js` distingue **jogou e parou** de **concluiu esportivamente**: o primeiro caso deve sair da operação e preservar a classificação aberta, sem pódio, título ou troféu. A tela explica que a organização pode reabrir, informar datas e concluir normalmente.

`functions/abandon-run.js::runAbandonSweep` escreve `status:"finished"` e `autoClosed:true` no abandono, sem `finishedAt` nem `titleAwards` nesse update. `functions-autodraw/index.js::finishTournament` relê o torneio em transação, mas retorna `{ok:true,changed:false}` assim que encontra `status === 'finished'`; só depois desse retorno resolve desempates, calcula títulos e grava `finishedAt`. Portanto, **uma chamada direta de finalização de um torneio autoencerrado não executa a finalização esportiva**. Esse é o resultado lógico dos ramos lidos, não uma observação de produção ou uma execução integrada da callable.

`js/views/tournaments.js` mostra apenas **Reabrir Torneio** quando `_isAutoClosed(t)`, então o caminho oferecido pela interface é reabrir primeiro. `reopenTournament` retira as cinco marcas `autoClosed*` e muda o estado para `in_progress` ou `open`, mas não verifica que a origem era abandono. A [spec de ciclo de vida](spec-ciclo-vida-torneio.md) já documenta o contraexemplo oposto: chamar essa Function em um torneio concluído oficialmente preserva `finishedAt` e `titleAwards` após mudar o estado. Os dois sentidos mostram que `status` sozinho não identifica a transição autorizada.

## Contrato a fechar

1. Distinguir no modelo o fechamento operacional por inatividade do encerramento esportivo concluído. `autoClosed` é hoje o discriminador de leitura, mas o gate de `finishTournament` não o usa. A ação de finalizar deve ter precondições esportivas verificadas sobre resultados frescos, independentemente do caminho de navegação.
2. Para sair do abandono, exigir no servidor a origem correta e datas válidas; preservar jogos e placares. Se a organização precisar finalizar diretamente um torneio que ficou parado mas já tem todos os resultados, definir se a ação permitida é reabrir e finalizar ou uma transição única. Em ambos os casos, títulos, classificação, `finishedAt`, avisos e projeções devem representar o mesmo fato.
3. Idempotência deve distinguir **já finalizado oficialmente** de **parado por inatividade**. O recibo `changed:false` não pode significar as duas coisas sem comunicar o motivo ao cliente.
4. Provar no emulador as rotas `ativo → finalizado`, `ativo → abandono → reaberto → finalizado`, `ativo → abandono → tentativa de finalizar` e `finalizado → tentativa de reabrir`, com resultados completos e pendentes. Comparar raiz, partes, títulos, aviso, tela e permissão nas Functions. Não migrar documentos reais com base só nesta leitura.

## Evidência e limite

Trilha localizada em `functions/abandon-core.js`, `functions/abandon-run.js`, `functions-autodraw/index.js::finishTournament`/`::reopenTournament`, `js/views/tournaments.js` e `tests/torneio-abandonado.test.js`. O primeiro retorno de `finishTournament` precede literalmente o resolvedor de títulos. A prova desta passagem é **T** (trilha estática entre escritores, gate e leitor), não **P**: não executei a callable com Firestore nem a varredura no emulador. Os testes locais existentes cobrem as partes separadas, mas não a composição dessas transições.
