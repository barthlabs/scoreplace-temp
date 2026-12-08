# Contagem do resumo por estado da inscrição

Base: commit `f8ddb32c9`, 08/12/2026. Passagem dirigida pelo produtor de `tournaments_summary` e pela projeção canônica do elenco. Usei somente quatro inscrições sintéticas, sem Firestore ou torneio real.

## Fontes observadas

`functions-autodraw/tournament-summary-reconcile.js::buildProjectionReadOnly` confere `registrationCount`, lê `registrations` e passa a coleção para `tournament-summary-core.js::helpersComInscricoes`. Seu `canonicalCounts` exclui apenas `withdrawn`: `pending` e `waitlisted` entram em `people`, que alimenta `participantsCount` e `competitorsCount` do resumo. A verificação de tamanho da coleção prova que todos os documentos foram lidos; não prova que todos ocupam vaga.

O adaptador compartilhado `src/domain/registration-roster.ts::rosterFromRegistrations`, usado por `canonical-registration-boundary-core.js::verifiedRoster` para construir `participants`, inclui somente `status:'confirmed'`. Portanto, o resumo canônico e o elenco esportivo têm unidades diferentes sob os mesmos rótulos de participantes/competidores. Em torneio sem restrição à organização, `memberUids` tem escopo ainda mais amplo, pois mantém contas pendentes e em espera para entrega do torneio; não define vaga competitiva.

## Prova dirigida

Executei `verifiedRoster`, `canonicalCounts`, `helpersComInscricoes` e `buildSummary` com IDs canônicos válidos e uma inscrição de cada estado: `confirmed`, `pending`, `waitlisted`, `withdrawn`. A fronteira aceitou a fotografia; o elenco materializado teve **1** pessoa confirmada; `canonicalCounts` devolveu **3**; o resumo publicou `participantsCount:3` e `competitorsCount:3`, mas `participantUids` continha somente a conta confirmada. O teste existente `tests/count-competitors.test.js` passou com 24 asserções e cobre confirmadas mais retirada, não pendente/espera. `functions-autodraw/test-tournament-summary-reconcile.js` passou, mas sua fixture usa recibo canônico com zero inscrições.

Isso prova divergência no núcleo para uma fotografia válida de quatro estados. Não prova quantos torneios reais a exibem nem se uma tela específica chama todos esses três campos sob o mesmo texto; é preciso conferir cada apresentação.

A passagem seguinte confirmou que `competitorsCount` chega ao rótulo **Inscritos** da dashboard quando a tela lê o resumo. No documento completo, `_countCompetitors` inclui espera deliberadamente; o [destaque de sorteio](auditoria-destaque-sorteio-espera.md) mostra por que esse total inclusivo não pode ser reutilizado como se fosse número de confirmados aptos. A escolha do significado público de “Inscritos” permanece uma decisão de produto a explicitar.

## Contrato alvo verificável

1. Cada número publicado declara sua unidade: inscrições registradas, confirmadas que ocupam vaga, pendentes, espera, reservas e times são medidas distintas. O número rotulado como competidores deve seguir a política esportiva de vagas e o mesmo estado que produz o elenco, ou receber outro nome e apresentação explícita.
2. Uma fotografia com `confirmed`, `pending`, `waitlisted` e `withdrawn` precisa produzir contagens separadas e coerentes em resumo, ficha, lista e dashboard. `registrationCount` é recibo de integridade física, não total de competidores.
3. O reconciliador deve conferir a completude da fonte e a semântica de status antes de publicar, inclusive dupla com dois registros, conta manual e pagamento pendente. Provar atualização e frescor com emulador, sem usar o resumo para autorizar sorteio ou inscrição.

Nível **P** para núcleo e produtor puros com dados sintéticos. Nível **T** para gatilhos, apresentação e persistência; não houve teste integrado em Firebase.
