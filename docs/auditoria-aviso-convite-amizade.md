# Convite de amizade: relação e aviso acionável

Leitura do commit `1e6cfc667` em 07/12/2026. Usei apenas UIDs sintéticos. A relação de amizade e a notificação são documentos diferentes; esta auditoria não consulta contas reais nem executa transações Firestore.

## Comportamento observado

`functions/amizade-authority-core.js::decidir` aceita `enviar` e cria `pending`; `cancelar` remove esse estado; `aceitar` exige `pending` e destinatário diferente de quem enviou. `functions/amizade-service.js::aplicar` muda relação, projeção de acesso e caches na mesma transação. A notificação é gravada **depois** pelo callable `sendFriendRequest`, com ID determinístico `friend_request__origem__destino` e `read:false`. Se a gravação do aviso falhar, `notificar` registra a falha e a operação de amizade continua.

`cancelFriendRequest` e `rejectFriendRequest` mudam a relação, mas não reconciliam esse documento de notificação. O aceite também não marca como resolvido o aviso `friend_request` recebido. A tela `js/views/notifications-view.js` mostra “Aceitar” e “Recusar” quando `n.type === 'friend_request' && isUnread`, sem consultar o estado da relação. Ao clicar em qualquer botão, chama `_acceptFriend` ou `_rejectFriend` **e imediatamente** `_markNotifRead`, sem esperar o resultado. `_markNotifRead` dispara a gravação de `read` sem aguardar a Promise. As operações em `js/views/explore.js` revertem o cache otimista se a Function falhar, mas não desfazem a leitura do aviso.

Os convites de co-organização e arbitragem já têm cálculo de pendência na mesma tela; isso evidencia que o problema é específico do tratamento de amizade, não uma limitação geral do componente de aviso. A nota do próprio código em `notifications-view.js` reconhece que `friend_request` não dispõe desse cálculo.

## Contraexemplos e alcance

Executei a máquina de estados real com `uid_A` e `uid_B`: `enviar(A→B)` produziu `pending`; `cancelar(A→B)` produziu documento ausente; `aceitar(B←A)` depois do cancelamento devolveu `failed-precondition`. Repetir o aceite após um aceite bem-sucedido também devolveu `failed-precondition`. Pelo encadeamento estático dos callables, o aviso não lido criado no primeiro envio permanece; a tela ainda oferece os dois botões e o clique o marca lido antes de receber a recusa do servidor. Uma falha transitória durante um convite **ainda pendente** produz a mesma marcação antecipada e retira os botões no próximo render, embora a decisão continue pendente.

Essa execução prova as transições do núcleo puro. A permanência do aviso e a gravação de leitura decorrem da inspeção das portas e da UI; não são medição de produção nem prova de transação/emulador. O aviso é histórico e pode continuar listado, mas seus controles e seu estado de decisão precisam refletir a relação atual.

## Contrato a fechar

1. A relação `friendships/{pairId}` é a autoridade para saber se um pedido ainda exige resposta. `read` expressa leitura do aviso, não aceite, recusa nem pendência.
2. Botões de decisão só aparecem para convite `pending` dirigido ao leitor. Cancelamento, recusa, aceite, convite cruzado, fusão e exclusão devem retirar a ação pendente dos avisos afetados. Definir se o aviso histórico permanece como resolvido e qual texto/estado mostra.
3. Marcar aviso de ação como resolvido/lido após confirmar a transição aplicada, ou oferecer outro caminho estável de resposta se a leitura puder ser independente. Falha da Function não deve consumir a única ação visível.
4. Reenvio após recusa precisa distinguir o novo pedido do aviso antigo: o ID determinístico atual sobrescreve `createdAt` e redefine `read:false`. Definir se cada tentativa tem identidade própria e qual política de deduplicação vale para retry do mesmo envio.
5. Testar no emulador a sequência envio → cancelamento → clique antigo; envio → falha de aceite → retry; aceite por outra superfície; convite cruzado; recusa → novo envio. Conferir relação, prova de acesso, caches, aviso e botões após cada passo.

Nenhum código de produto, dado real ou publicação foi alterado nesta passagem.
