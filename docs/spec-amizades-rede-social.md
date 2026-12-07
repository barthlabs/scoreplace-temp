# Amizades, convites e acesso social: contrato reconstruído

Leitura estática do código em 07/12/2026. Primeira passagem pela relação social, descoberta de pessoas, reconfirmação histórica e uso da amizade como permissão de leitura. Amizade entre duas contas é um fato próprio do produto; convite de amizade, convite de torneio, presença social e bloqueio de conteúdo têm ciclos distintos. Esta passagem não acessou perfis reais nem rodou transações Firebase.

## Fontes e estados observados

| Conceito | Fonte e comando | Regra e limite |
| --- | --- | --- |
| Relação | `friendships/{pairId}` usa par de UIDs ordenado. `functions/amizade-authority-core.js::decidir` define `pending`, `accepted`, `rejected`, `legacy_unverified` e ausência. Cinco callables chamam `amizade-service.js::aplicar`. | O UID do ator vem da autenticação; alvo é resolvido para conta viva. Quem envia não aceita o próprio convite. Convite cruzado vira `accepted`; recusa permite novo convite; cancelar apaga pendência; qualquer parte pode remover amizade aceita. |
| Prova de acesso | `friendAccess/{uid}/accepted/{friendUid}` é projeção dirigida, nas duas direções, escrita na transação da relação. `firestore.rules::statsVisibleToCaller` consulta sua existência para `statsVisibility='friends'`. | `users.friends` não é prova. Rules impedem escrita cliente em `friendships`, `friendAccess` e nos quatro campos de cache social. A prova é específica dos recursos cuja Rule chama `statsVisibleToCaller`; outras telas podem usar só filtro local. |
| Cache de interface | `users.friends`, `friendRequestsSent`, `friendRequestsReceived`, `friendRequestsSentAt` são projeções atualizadas pela transação de amizade. `js/views/explore.js` as usa para organizar listas; dashboard, locais e presença também leem `friends`. | Falha de tela/carga pode atrasar a apresentação, mas não deve conceder leitura. Reconciliar cache com relação canônica é operação do servidor, não `arrayUnion` do cliente. |
| Convite e aviso | `acceptFriendRequests` impede **novo envio** quando desligado, com verificação dentro da transação. Após o commit, o serviço tenta gravar notificação. | A relação pode mudar mesmo que a notificação falhe. “Convite enviado” deve significar relação `pending`, não e-mail ou push entregue. A preferência não decide aceitar, recusar ou remover relação existente. |

| Legado | `planejarBackfill` não promove arrays antigos, mesmo recíprocos, a acesso: cria `legacy_unverified` ou quarentena. `listLegacyFriendships` lista apenas pares do próprio UID; reconfirmação passa por `sendFriendRequest`. | Arrays antigos eram graváveis por terceiros; reciprocidade não prova consentimento. Reconfirmação ou adjudicação com evidência independente é necessária para `accepted`. Não restaurar acesso por um cache antigo. |
| Fusão/exclusão | `amizade-lifecycle.js` reescreve par, projeções e caches; `userLifecycle` e a fase da migração bloqueiam corridas. Há busca de projeções órfãs e pós-condição sobre UID morto. | A varredura genérica de perfil não pode simplesmente trocar UID em `pairId` nem ignorar subcoleções. Retry precisa descobrir sobras depois de falha parcial. |
| Bloqueio de conteúdo | `updateOwnBlockedUser` altera `users/{uid}.blockedUids` do próprio usuário via Function; leitores como `venues.js` usam a lista. | No trecho lido, o bloqueio não muda o estado de `friendships` nem revoga `friendAccess`. Isso pode ser coerente com “ocultar conteúdo”, mas seu alcance por recurso precisa ser especificado; não tratar bloqueio como desfazer amizade automaticamente. |

A [auditoria do aviso de convite](auditoria-aviso-convite-amizade.md) encontrou uma divergência adicional: a tela torna o convite acionável por `read:false`, sem consultar `pending`, e marca o aviso lido antes da resposta da Function. Cancelamento e aceite não reconciliam o aviso anterior. A Rule de acesso ainda exige a projeção de amizade aceita; o problema observado é o estado da decisão apresentado ao usuário e a possibilidade de perder o botão após falha.

## Contratos verificáveis

1. **Relação canônica por UID.** Um par tem uma relação, com ator, destinatário, estado e transições explícitos; identidade viva é revalidada no commit.
2. **Permissão derivada de aceite.** Acesso a recurso “só amigos” consulta prova escrita pelo servidor a partir de `accepted`. Estado pendente, recusado ou legado não concede acesso, mesmo que algum cache mostre a pessoa.
3. **Convite e comunicação separados.** A mudança da relação é atômica com projeções e caches; aviso é efeito posterior, com estado de entrega próprio. Não prometer entrega por causa do sucesso da relação. Um aviso lido não prova decisão aplicada; botões de aceite e recusa dependem da relação pendente dirigida ao leitor, inclusive após cancelamento e retry.
4. **Privacidade por recurso.** `statsVisibility`, presença, locais, descoberta e bloqueio precisam de matriz recurso → dono → público → amigo aceito → bloqueado → Rule → filtro de UI. “Só amigos” na tela não substitui uma Rule de leitura.
5. **Ciclo de vida.** Fusão e exclusão não deixam amizade, projeção ou cache referenciando UID morto. Reconstrução do cache parte do cânone; arrays legados não viram prova.

## Provas ainda necessárias

- Rodar emulador com duas contas e um terceiro: convite, aceite, recusa, cancelamento, remoção, convite cruzado, conta fundida e corrida de exclusão; verificar relação, duas projeções, quatro caches e Rules após cada estado.
- Conferir todos os recursos que exibem “amigos” ou `visibility='friends'` contra suas Rules. A [spec de presença](spec-presenca.md) já registra que a Rule atual permite leitura a qualquer autenticado enquanto a tela filtra amigos; esta relação segura não fecha sozinha aquela lacuna.
- Definir o significado de `blockedUids` por recurso e provar seu efeito. O trecho de `updateOwnBlockedUser` altera somente a lista do próprio perfil, não a relação de amizade.
- Medir reconciliação de avisos perdidos após commit e verificar se repetição de callable produz notificação duplicada ou apenas atualiza o mesmo documento.
- Provar o ciclo do aviso acionável após cancelamento, falha de aceite, convite cruzado e reenvio. O ID atual por tipo/origem/destino reutiliza o mesmo documento em tentativas distintas.

## Evidência desta passagem

Foram lidos trechos de `functions/amizade-authority-core.js`, `amizade-service.js`, `amizade-lifecycle.js`, `functions/index.js`, `js/firebase-db.js`, `js/views/explore.js`, `dashboard.js`, `venues.js` e `firestore.rules`. Passaram `functions/test-amizade-authority-core.js` (75), `test-amizade-ciclo-de-vida-uid.js` (163), `test-amizade-writers-unicos.js` (19), `tests/amizade-ui-rollback.test.js` (17) e `functions/test-blocked-users-core.js`. Esta passagem não executou emulador nem auditou linha a linha todos os consumidores. O histórico do comentário de código explica o desenho atual; não comprova por si só o estado dos dados em produção.
