# Fuso do torneio não governa toda a janela operacional

Passagem dirigida em 08/12/2026, com torneios sintéticos. O fuso de um evento já é resolvido por configuração/local, mas partes da agenda continuam ancoradas em São Paulo. Não houve leitura de torneio real nem alteração de produto.

## Autoridades e consumidores

`functions-autodraw/agenda-core.js::resolverFuso` prioriza `timeZone` declarado no torneio, depois coordenadas/endereço e, por último, cidade/fuso do organizador; um valor declarado inválido é recusado. `instanteDoSlot` converte dia e hora de parede nesse fuso para um instante. `js/views/venue-geo-core.js` implementa o correspondente no cliente. O formulário de criação consulta esse resolvedor a partir do local e do perfil, mas esta passagem não encontrou um controle de edição direta do campo `timeZone` na ficha.

Em contraste, `js/views/schedule-poll.js::_schJanelaTorneio` transforma `scheduleWindow.days[].startTime/endTime` em instantes usando `_ms(ymd,hm)`, que acrescenta `-03:00` fixo. `js/views/schedule-organizer.js` calcula o dia local operacional em `America/Sao_Paulo`. `functions-autodraw/index.js::_scheduleLocalDay` também fixa São Paulo ao validar dia e janela do rascunho inicial. `functions/index.js::_scheduleDayInSaoPaulo` usa o mesmo fuso na guarda `requiredDay` da edição de agenda. Assim, a escolha do fuso do evento não atravessa todos os leitores e guardas.

## Provas dirigidas

Executei o resolvedor do servidor, o corpo real de `_schJanelaTorneio` e `_pendingInitialScheduleExceedsWindow` com uma janela declarada para 04/09/2026 das 19h às 20h e jogo às 19h15 no fuso do evento:

| Fuso declarado | Instante do jogo | Janela gerada pelo cliente | Resultado da guarda do rascunho |
| --- | --- | --- | --- |
| `America/Sao_Paulo` | `22:15Z` | `22:00Z–23:00Z` | Dentro (`false`) |
| `America/Manaus` | `23:15Z` | `22:00Z–23:00Z` | Fora (`true`) |

O resolvedor de Manaus aponta corretamente `23:00Z` para 19h; a janela permanece uma hora antes. Portanto uma escolha local válida pode ser recusada pelo caminho do rascunho. Em uma segunda sonda, 04/09/2026 às 23h15 em Manaus virou `05/09 03:15Z`; o helper real da guarda de `requiredDay` em `functions/index.js` retornou `2026-09-05`, embora o dia do evento seja `2026-09-04`. A sonda executou helpers e validação em memória, não a transação inteira.

Os testes existentes `functions-autodraw/test-agenda-core.js` (41 asserções) e `functions-autodraw/test-pending-overflow-window.js` passaram. O primeiro prova a conversão de Manaus no núcleo de agenda; o segundo cobre publicação de janela excedida sob o fuso fixo. Nenhum liga as duas regras com janela de evento fora de São Paulo, como no contraexemplo.

## Contrato a especificar e verificar

1. A configuração persistida deve indicar a identidade do fuso usada para todo dia e horário civil do torneio. Resolver por local/perfil pode preencher um padrão, mas a decisão efetiva precisa permanecer estável e visível ao organizar a agenda.
2. `scheduleWindow.days`, `requiredDay`, propostas de jogadores, estimativa, publicação do rascunho, edição posterior, TV, dashboard e operação devem converter e comparar dias pelo **mesmo fuso do torneio**. O instante gravado continua canônico, com offset/UTC explícito.
3. Em dados históricos sem fuso próprio, decidir e registrar a compatibilidade antes de substituir `-03:00`; não reinterpretar automaticamente horários que já foram publicados e jogados.
4. Provar por integração São Paulo, Manaus e uma zona com mudança sazonal, inclusive faixa perto da meia-noite, troca de dia e reabertura da agenda.

Nível **P** para resolvedor, janela e guarda do rascunho compostos em VM, e para o helper de dia da edição; **T** para ligação completa das callables, formulário e persistência. Sem emulador, navegador ou censo histórico.
