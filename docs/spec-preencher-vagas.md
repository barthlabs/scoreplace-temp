# Preencher as vagas com placeholders

## Intenção

No painel “Inscritos e vagas”, o organizador pode adicionar uma quantidade manual de reservas ou pedir **Preencher as vagas**. O segundo comando completa somente o déficit até a capacidade configurada, usando o mesmo comportamento para qualquer torneio. Ele não inscreve pessoas, não gera uma classificação e não decide a categoria de uma reserva geral.

Se há capacidade por categoria (`maxParticipantsByCategory` ou `maxParticipantsPerCategory`), cada reserva nova recebe o `categoryId` correspondente. Sem limites por categoria, vale `maxParticipants` e a reserva fica sem categoria. Limites por categoria exigem categorias canônicas, capacidade positiva para cada uma e ausência de reservas gerais não atribuídas. Quando também há limite total, a soma dos limites por categoria não pode excedê-lo. Configuração ambígua falha antes de escrever.

## Contagem e persistência

O servidor relê o torneio e o elenco canônico dentro da transação. Pessoas confirmadas e reservas ocupam vagas; lista de espera e standby não. Dupla ocupa duas vagas. A identidade estável (`uid` ou `manualParticipantId`) evita contar duas vezes a mesma reserva projetada em `participants` e `placeholderReservations`. Nomes iguais com identidades diferentes continuam sendo pessoas ou reservas diferentes. Entradas confirmadas sem identidade não podem ser usadas para calcular déficit automaticamente.

A callable existente `addTournamentPlaceholders` aceita `fillToCapacity:true` sem `quantity`; o modo manual continua aceitando `quantity`. Cada transação adiciona no máximo 200 reservas. O cliente repete lotes enquanto houver déficit. Ao completar, um segundo clique retorna `added:0` sem escrita. O comando exige migração canônica e torneio ainda sem sorteio; não modifica partidas publicadas. O resumo `competitorsCount` é gravado junto das reservas e confere com a resposta no modo automático.

As reservas continuam em `placeholderReservations`, fora de `registrations`. As categorizadas levam `categoryId`, rótulo atual e `categories`; as gerais levam `genericPlaceholderReservation:true`. Leitores de elenco e análise reidratam ambas. A atribuição de categoria de uma reserva geral continua sendo operação separada. Entradas legadas incompletas são preservadas na escrita manual, mas impedem contagem automática até correção.

## Prova e limites

`tests/fill-placeholder-capacity.test.js` cobre identidade, dupla, espera, limites por categoria e geral, colisão de nomes e lotes. `tests/fill-placeholder-callable.test.js` executa o corpo real da callable com transação simulada para verificar retry, escrita, idempotência, categorias e bloqueios. `tests/fill-placeholder-projections.test.js` confere a projeção cliente da categoria e a reabertura sem duplicatas; `tests/l7-placeholders-cf-only.test.js` protege a rota manual e o resumo. Essas provas não substituem uma execução no emulador Firestore ou no navegador com dados reais. Não houve publicação nem migração de dados nesta mudança.
