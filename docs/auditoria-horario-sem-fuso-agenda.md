# Horário de jogo sem fuso na porta de edição

Passagem dirigida em 08/12/2026. Examina o contrato do instante publicado, sem chamar a Function nem ler torneio real.

## Produtores e fronteira de escrita

Os caminhos normais examinados escrevem `scheduledAt` como ISO com fuso: `js/views/schedule-organizer.js` entrega `slot.iso` ou `new Date(...).toISOString()`; `js/views/schedule-poll.js` resolve proposta para ISO e usa `toISOString()` na marcação direta; `js/views/bracket.js` produz ISO para estimativa. A porta do rascunho inicial em `functions-autodraw/index.js::setPendingInitialSchedule` converte a entrada para string e exige `Date.parse` finito, preservando a string.

A callable genérica de edição de agenda em `functions/index.js` também faz `String(j.scheduledAt)` e aceita qualquer texto para o qual `new Date(at).getTime()` seja válido. O mesmo `at` é colocado em `it.scheduledAt` e gravado em `jogo.scheduledAt` ou na raiz conforme o armazenamento. Não há, no trecho examinado, exigência de offset nem canonicalização para ISO. O cliente atual enviar ISO não torna essa invariante garantida na fronteira do servidor.

## Contraexemplo de interpretação

O texto `2026-10-23T10:00:00` passa na condição `new Date(at).getTime()` usada pela porta. Executei essa expressão em Node com dois fusos:

| Fuso do processo | Instante calculado para o mesmo texto |
| --- | --- |
| `TZ=UTC` | `2026-10-23T10:00:00.000Z` |
| `TZ=America/Sao_Paulo` | `2026-10-23T13:00:00.000Z` |

A diferença é de três horas na data testada. Como a porta persiste o texto sem fuso, um leitor que use `Date.parse` ou `new Date` pode atribuir outro instante conforme o ambiente. Não executei a callable nem provei que a UI atual envia esse texto; o contraexemplo demonstra a aceitação pela condição e a ambiguidade do valor preservado. A auditoria anterior de [`Timestamp` no comparador](auditoria-proximo-jogo-timestamp.md) foi reclassificada: os produtores correntes localizados emitem strings ISO, de modo que aquela sonda é de robustez/compatibilidade, sem evidência de ocorrência atual.

## Contrato a fechar

- `scheduledAt` publicado representa um instante. Toda porta de escrita deve exigir horário com offset explícito ou converter uma escolha local usando o fuso **declarado do torneio**, então persistir uma representação canônica única.
- Proibir datas sem fuso, texto dependente de idioma e conversões implícitas de objeto. Documentar a compatibilidade dos registros históricos antes de migrar ou rejeitar leituras antigas.
- Separar horário publicado, estimativa e prazo da rodada pelo `scheduledKind` e pela fonte apropriada. O mesmo instante deve ordenar da mesma forma em chave, TV, dashboard e operação.
- Prova de aceitação: a porta recusa `2026-10-23T10:00:00` sem fuso, aceita `2026-10-23T10:00:00-03:00`, persiste instante normalizado e os leitores em fusos diferentes mostram o mesmo momento local do torneio.

Nível **P** para a ambiguidade do parser executada em dois fusos; **T** para validação e persistência da callable, extraídas do código. Sem emulador, navegador ou censo de registros históricos.
