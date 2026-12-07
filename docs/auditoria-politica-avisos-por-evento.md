# Política dos avisos por evento e destinatário

Base: leitura estática de `623b623cb` em 07/12/2026, com execução isolada de `js/notification-catalog.js`. Este recorte acompanha eventos escritos pelo servidor na outbox até a caixa pessoal e a fila de e-mail. Não consulta entregas reais nem substitui o censo de todos os produtores.

## Caminho observado

`functions-autodraw/index.js::deliverScoreNotification` lê `notificationOutbox`, suprime torneios de teste/silenciados, escreve avisos em `users/{uid}/notifications` e itens em `notif_email_queue`, depois marca o evento `dispatched`. A chave por evento e UID estabiliza a reentrega do mesmo aviso. A caixa respeita `notifyPlatform`, mas não aplica `notifyLevel`; o e-mail aplica `_notifLevelOk(profile.notifyLevel, item.level || 'fundamental')`. O campo `level` salvo na caixa pode variar por `matchUids`; o e-mail usa o nível único do evento. `js/views/notifications-view.js::_renderNotifCard` escolhe ícone e cor pelo catálogo e ignora `n.level` para a cor.

| Evento | Fato/produtor | Nível e apresentação localizados | Divergência ou limite |
| --- | --- | --- | --- |
| `poll` | `createDrawPoll` e `reopenDrawPoll` escrevem outbox na transação que abre/reabre a enquete. | Catálogo: `fundamental`; ambos os produtores: `important`. A caixa mostra cor fundamental pelo catálogo; e-mail usa `important`. | Quem escolheu somente avisos fundamentais recebe o item na caixa se `notifyPlatform` estiver ativo, mas o e-mail é filtrado. A tela e o item persistido discordam. |
| `result`, `match-pending-approval` | Proposta/confirmação de placar após a transição, consolidação e releitura do jogo. | Catálogo: `fundamental`; a caixa grava fundamental para `matchUids` e importante para os demais. A outbox e o e-mail usam fundamental para todos. | A cor do cartão fica fundamental também para quem não joga; `notifyLevel=fundamentais` não impede o e-mail de acompanhamento ao organizador que não joga. `_scoreNotificationRecipients` inclui jogadores e organização, não espectadores arbitrários. |
| `liga_sub_declined`, `liga_sub_accepted`, `liga_sub_superseded` | Decisão sobre convite de substituição na transação do grupo. | Outbox: fundamental. Os três tipos não constam do catálogo; a tela cai no ícone `🔔` e cor geral. | O aviso factual existe, mas sua apresentação perde a semântica registrada. `liga-sub-result` é outro tipo catalogado; não é alias desses três. |
| `match-disputed`, `match-reset`, `wo-reverted` | Disputa ou reabertura do jogo produz outbox com nível fundamental. | Os três tipos não constam do catálogo; a tela cai no ícone `🔔` e cor geral. | A ação pode exigir atenção imediata, mas o cartão não exibe o nível persistido. |

O teste `tests/notification-authority-catalog.test.js` cobre os 57 tipos do catálogo contra a porta genérica e uma pequena lista de tipos exclusivos do servidor. Ele **não** enumera todos os tipos que as Functions produzem. Os quatro tipos catalogados fora da porta genérica (`friend_request`, `friend_accepted`, `contact_phone_set`, `referee_invite`) têm declaração explícita como server-only no teste; ausência na allowlist do navegador não é defeito por si. Os seis tipos de outbox acima não entram nessa comparação porque não estão no catálogo.

## Contrato a fechar

1. Para cada fato, registrar tipo estável, origem autoritativa, destinatários, nível por papel, canais, supressões e recibo. A configuração do organizador define mensagens voluntárias e regras de comunicação permitidas; não pode transformar um fato inexistente em aviso factual.
2. Resolver o nível **por destinatário antes de filtrar cada canal**. Persistir esse nível no aviso e na fila; a tela deve renderizar o nível persistido, com fallback do catálogo apenas para itens legados sem nível. A política de nível para `poll` precisa ser escolhida uma vez e aplicada no catálogo e nas duas Functions.
3. Declarar todo tipo produzido internamente no catálogo ou em um registro compartilhado, sem abrir esses tipos automaticamente à callable genérica do cliente. Provar a paridade de produtores e apresentação em teste.
4. Definir se `notifyLevel` rege também a caixa pessoal e quais avisos obrigatórios são exceção. Hoje o nome da preferência sugere um filtro geral, mas as portas aplicam políticas diferentes. Mudança exige decisão de produto e migração de itens/clientes históricos.

## Prova e limites

Execução em VM do catálogo confirmou: `poll=fundamental`; os seis tipos de substituição/disputa/reabertura da tabela estão ausentes. As condições de filtragem e gravação foram conferidas em `functions-autodraw/index.js` e `js/views/notifications-view.js`. Nenhum emulador, provedor de e-mail, navegador ou torneio real foi exercitado neste recorte. Nenhuma conclusão de entrega efetiva ou de preferência histórica dos usuários foi inferida.
