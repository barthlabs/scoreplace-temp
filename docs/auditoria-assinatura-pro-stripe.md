# Auditoria: checkout e renovação da assinatura Pro

Base: commit `b8d925959`, 07/12/2026. `functions-stripe` é um codebase separado para a assinatura Pro da conta; não é o fluxo Stripe da taxa de torneio em `functions-autodraw/tournament-billing-service.js`. O README diz que Pro está pausado e que a fonte foi recuperada de um deploy antigo; **não verifiquei** estado, versão ou uso atuais na nuvem. Nenhuma cobrança real, credencial ou conta foi acessada.

## Intenção e fronteiras

Uma assinatura deve pertencer à conta que iniciou a compra, ao preço permitido para Pro e a uma assinatura Stripe identificada. Um evento de pagamento precisa produzir no máximo uma concessão para seu ID, mesmo que o handler receba o mesmo evento de novo. A assinatura da conta não substitui `billingSettlement` de um torneio; nenhuma delas deve liberar a outra por nome ou ID de evento.

## Código observado

`js/store.js::_startProCheckout` envia `{userId, priceId}` à função HTTP `createCheckoutSession`. `functions-stripe/index.js::createCheckoutSession` verifica método e presença dos campos, mas não lê identidade autenticada nem compara `priceId` com uma lista/configuração de preços Pro do servidor. Encaminha ambos à criação da sessão Stripe. A restrição CORS ao domínio da aplicação não vincula o corpo HTTP à identidade do pagante.

O webhook verifica assinatura da requisição pelo segredo Stripe. Para `checkout.session.completed`, `pro-checkout-core.js::isProCheckoutSession` exige `mode:'subscription'`, ausência de `metadata.kind` e algum UID em `client_reference_id` ou `metadata.userId`; não comprova que a sessão foi criada por esta porta ou com o preço Pro esperado. O handler então grava `plan:'pro'`, cliente, assinatura e expiração no documento desse UID. Eventos posteriores procuram o usuário pelo `stripeSubscriptionId` e comparam também `stripeCustomerId`, o que protege contra uma fatura de outra assinatura no mesmo cliente.

Para `invoice.paid`, o handler calcula `max(planExpiresAt, agora) + 30 dias` e faz `userDoc.ref.update`. Não há recibo por `event.id` nem transação que correlacione um evento único à extensão. `customer.subscription.deleted` e `invoice.payment_failed` mudam `plan`/`subscriptionStatus`, sem registrar posição temporal do evento neste trecho; ordenação e compensação de eventos não foram provadas.

## Provas dirigidas

Executei os corpos reais dos dois handlers em VM, substituindo apenas HTTP, Firestore, relógio e Stripe por objetos sintéticos. Um POST com `userId:'uid-from-body'` e `priceId:'price-from-body'`, sem contexto de autenticação, retornou 200 e encaminhou esses valores para `checkout.sessions.create`. A prova mostra ausência de vinculação no handler; não demonstra que um preço arbitrário exista ou que Stripe cobraria por ele.

Enviei duas vezes ao webhook o **mesmo** evento sintético `invoice.paid` com `id:'evt_one'`, `customer:'cus_s'`, `subscription:'sub_s'` e usuário correspondente. Partindo de `planExpiresAt:'2027-01-01T00:00:00.000Z'`, o primeiro processamento gravou `2027-01-31T00:00:00.000Z`; o segundo gravou `2027-03-02T00:00:00.000Z`. Ambos responderam 200 e houve duas escritas. A verificação de assinatura foi simulada como sucesso; não houve chamada real ao Stripe.

`tests/pro-checkout-core.test.js` confere isolamento de sessões avulsas e correlação de assinatura/cliente nos eventos posteriores, mas não exercita identidade/preço do checkout nem reenvio de `invoice.paid` no handler. O teste `tests/deploy-functions-stripe-only.test.js` cobre alvo de deploy, não semântica financeira.

## Contrato a fechar

O servidor deve derivar o UID de autenticação verificada e escolher o preço Pro de configuração confiável; um body de navegador não deve escolher o beneficiário ou qualquer preço. Sessão, assinatura e usuário precisam de vínculo verificável no webhook, preservando compatibilidade de sessões históricas apenas com regra explícita. `invoice.paid` deve ser idempotente por evento/fatura em escrita atômica com o direito concedido; status e expiração precisam de política para eventos fora de ordem, cancelamento e falha de pagamento. Antes de qualquer alteração ou deploy, confirmar o estado real do Pro e os documentos históricos afetados. Esta auditoria altera somente specs e skill.
