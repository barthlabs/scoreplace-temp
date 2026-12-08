# Próximo jogo entre torneios: horário publicado e representação do instante

Passagem dirigida em 08/12/2026, com jogos sintéticos e sem alteração de produto. A escolha do “Seu próximo jogo” cruza torneios; a ordem deve depender do compromisso esportivo e do instante, não da representação recebida do Firestore.

**Reclassificação após rastrear escritores:** os caminhos normais de agenda examinados em [horário sem fuso na porta de edição](auditoria-horario-sem-fuso-agenda.md) produzem string ISO. Não foi localizada uma porta atual que grave objeto Timestamp em `m.scheduledAt`. O contraexemplo abaixo prova uma divergência de robustez se esse objeto chegar, mas não demonstra defeito corrente em agenda publicada. A porta genérica aceita texto de data sem fuso; essa lacuna de escrita tem evidência mais direta.

## Caminho e intenção localizados

`js/views/dashboard.js` reúne jogos pendentes do próprio atleta em `noResult` e `upcoming`, chama `_dashboardUpcomingCards` e mostra o primeiro em “Seu próximo jogo”. `_dashboardSelectNextMatch` escolhe primeiro o jogo de menor `m.round` em cada torneio e, só depois, compara os representantes entre torneios. `_dashboardNextMatchCompare` ordena lados definidos com horário, lados definidos sem horário, lado pendente com horário e lado pendente sem horário. Dentro da mesma classe usa o horário, depois rodada, número e ID. `ScoreplaceNextMatch.knownSide` reconhece marcadores de vaga ainda indefinida. O teste `tests/dashboard-proximo-jogo-agendado.test.js` cobre a precedência de rodada dentro de um torneio, horário ISO entre torneios e cartões extras.

O comparador faz `new Date(m.scheduledAt).getTime()`. A própria dashboard tem `_tsMs` para Timestamp/segundos/ISO em resultados; `_dashboardScheduledRoundLabel` aceita `toMillis` e `seconds`; a chave aceita Timestamp no horário agendado. A conversão simples do comparador, portanto, não segue os formatos já tratados pelos leitores vizinhos.

## Reprodução do desvio

Executei `ScoreplaceNextMatch` e o bloco real dos comparadores da dashboard em VM. Dois jogos com lados definidos, mesma rodada e torneios diferentes tinham horários de 23/10/2026 às 10h e às 11h, ambos no fuso `-03:00`:

| Representação do jogo das 10h | Primeiro escolhido |
| --- | --- |
| Objeto com `seconds`, `nanoseconds` e `toMillis()` | Jogo das 11h (ISO) |
| String ISO do mesmo instante | Jogo das 10h |

`new Date` produziu `Invalid Date` para o objeto, fazendo o jogo das 10h cair na classe “sem horário”. O teste existente passou (13 cenários), mas seus jogos agendados usam ISO; não cobre a representação Timestamp. Não afirmo que todas as escritas atuais usem Timestamp: a prova estabelece o comportamento **se** uma partida chegar nessa forma, que outros leitores já aceitam.

## Contrato a preservar

- Um instante agendado deve ter o mesmo valor e prioridade em ISO, `Date`, Timestamp com `toMillis` ou `seconds`, e número com unidade definida. Valores inválidos devem ser classificados explicitamente como sem horário, sem conversão silenciosa para outra data.
- Preservar a regra de não ultrapassar rodada anterior do **mesmo torneio**, mas comparar os representantes de torneios distintos por prontidão e instante normalizado. Prazo de rodada e estimativa publicada precisam de rótulo próprio; não são intercambiáveis por inferência.
- Usar a mesma normalização nos cartões, na escolha do próximo jogo e no destino da navegação. Testar o mesmo cenário em ordem de entrada invertida e em cada representação aceita.

Nível **P** para comparação e seleção em memória. Nível **T** para coleta do feed, origem de `scheduledAt` e pintura no navegador. Sem Firestore, dispositivo ou agenda real. A investigação de ordenação entre fases de um mesmo torneio permanece separada: `m.round` pode ter escopo de fase e exige prova da topologia materializada antes de propor mudança.
