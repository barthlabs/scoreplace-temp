# Auditoria: relógio do evento e janela operacional

Base: `0ee8cd71d` (07/12/2026). Escopo: o cartão de contagem regressiva de eventos com agenda definida pelo organizador. Esta passagem não altera o produto nem examina torneios reais.

## Decisão e fontes

O organizador informa as datas gerais da fase e, dentro delas, escolhe os dias e horários em que haverá jogos. São decisões distintas: `_estimatedGameDays` limita os dias selecionados ao intervalo da fase, mas `_readEstimatedGameHours` deixa cada dia ter `startTime` e `endTime` próprios (`js/views/create-tournament.js:126-153,462-506`). A gravação preserva `startDate`/`endDate` e `scheduleWindow` como campos diferentes (`js/views/create-tournament.js:7411-7419,7588-7601`). `category-window-core.validate` exige que cada dia esteja entre as datas da fase; não exige igualdade entre as horas gerais e as horas operacionais (`functions-autodraw/category-window-core.js:27-40`).

O classificador `_isConcentratedTournament` identifica agenda operacional por `scheduleWindow.days` (`js/views/bracket.js:10873-10891`). O cartão chama `_concentratedTournamentCountdownEvent` no painel e no detalhe, mas essa função calcula o próximo marco por `_tournamentScheduledWindow`, que lê `startDate`/`endDate` e `phases[]` via `_tournamentDateRange` (`js/views/tournaments-utils.js:1633-1692`, `js/store.js:16835-16870`). Portanto a presença da agenda é decidida por uma fonte e o horário anunciado por outra.

## Prova dirigida

Executei as duas funções reais extraídas de `tournaments-utils.js` em memória, com `now=2026-10-22 10:00` (horário local). Nos três casos, `scheduleWindow={mode:'organizer',days:[{day:'2026-10-22',startTime:'12:00',endTime:'18:00'}]}`. Não houve seleção por nome ou ID.

| Datas gerais | Resultado do cartão |
| --- | --- |
| 22/10 09:00–22:00 | `tournament-end`, 22:00: anuncia fim embora os jogos só comecem às 12:00. |
| 22/10 12:00–18:00 | `tournament-start`, 12:00. |
| Ausentes | `null` no helper isolado; este caso não satisfaz o validador do modo organizador, portanto não é prova de documento criável. |

O primeiro e o segundo são duas configurações válidas para os campos examinados. A mesma janela de jogos produz marcos diferentes porque as datas gerais mudaram. Isto prova divergência semântica do cartão; não prova que a agenda materializada esteja errada. O teste existente `tests/evento-concentrado-regressiva.test.js` usa horas gerais iguais às extremidades da agenda e não cobre a divergência.

## Contrato a fechar

É preciso distinguir no produto **prazo da fase/torneio** de **início e fim da operação de jogos**. Se o cartão se apresenta como relógio do torneio inteiro, o marco derivado de `startDate`/`endDate` deve ser rotulado como tal e não explicado como janela operacional. Se promete o início ou fim dos jogos agendados, deve derivar o marco de `scheduleWindow.days` (e resolver dias sem jogos e múltiplas fases), com testes em painel e detalhe. A escolha do rótulo e da prioridade entre esses dois relógios ainda não foi aprovada pelo proprietário; não inferir a resposta do nome de um torneio nem do comentário existente no código.

Prova futura: um torneio com fase mais ampla que os dias de jogos, outro com duas fases e janelas distintas, mudança de horário diário após reabrir a ficha, e painel/detalhe com o mesmo marco. Validar criação e edição no servidor antes de afirmar integração.
