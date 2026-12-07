# Auditoria: token de push entre Web e app nativo

Base: commit `0897b1ad1`, 07/12/2026. Escopo: registro e envio FCM para o mesmo UID em duas superfícies. Tokens, usuário e aviso usados na prova são sintéticos. Nenhum perfil real, serviço FCM ou dispositivo foi acessado.

## Fronteira observada

`js/notifications.js` registra o token Web via Firebase Messaging e o token nativo via Capacitor Firebase Messaging. Ambos chamam `js/firebase-db.js::savePushToken`, que despacha `updateOwnPushToken` com `{token, platform}`.

`functions/index.js::updateOwnPushToken` exige autenticação, valida token e plataforma por `functions/push-token-core.js`, exige perfil existente e faz `tx.update` dos três campos escalares `fcmToken`, `fcmTokenPlatform` e `fcmTokenUpdatedAt` em `users/{uid}`. O comando não identifica instalação nem preserva tokens anteriores.

`functions-autodraw/index.js::sendPushNotification` relê o perfil quando um documento de aviso é criado e envia uma mensagem para **um** `fcmToken`. Usa `fcmTokenPlatform` para adicionar payload de notificação ao token nativo; Web recebe `data` sem esse payload para evitar duplicação. Em erro de token inválido ou não registrado, apaga `fcmToken` no perfil sem conferir se ele ainda é o token que falhou. Outros emissores, como o de troféus em `functions/index.js`, também leem o campo singular.

## Provas dirigidas

Executei o corpo real de `updateOwnPushToken` em VM com transação Firestore simulada, usando o normalizador real. Registrar `web-token-…` seguido de `ios-token-…` para o mesmo UID deixou no perfil apenas o token `native-ios`. Executei então o corpo real de `sendPushNotification` com um aviso sintético: a mensagem foi endereçada somente ao token iOS, com payload nativo. Inverter a ordem de registros trocaria o destino, pelo mesmo escritor escalar.

Numa segunda execução do corpo real de `sendPushNotification`, simulei este intercalamento: a Function leu o token antigo; antes de `getMessaging().send` falhar com `messaging/registration-token-not-registered`, uma sessão nova gravou outro token no perfil; o tratamento do erro apagou `fcmToken` sem comparação. O perfil terminou sem token, embora a nova sessão tivesse acabado de se registrar. `fcmTokenPlatform` permaneceu `native-ios`, agora sem o token correspondente.

Essas provas executam os handlers reais com dependências externas simuladas. Confirmam as escritas e a seleção do destinatário no código, mas não medem taxa de entrega, comportamento do sistema operacional, timing de produção, Rules nem dispositivos instalados.

## Contrato a fechar

O produto precisa decidir se push deve alcançar todas as instalações autorizadas do usuário ou somente a sessão mais recente; hoje a segunda ocorre por sobrescrita, sem uma escolha de produto explicitada na ficha ou nas preferências. Para múltiplas instalações, a fonte teria de identificar cada instalação e sua plataforma, permitir revogação/expiração por token, limitar cardinalidade e evitar duplicatas por evento. Para sessão única, a interface e as preferências precisam refletir essa limitação.

Independentemente da política de múltiplos dispositivos, a limpeza de um token inválido só pode retirar o token que falhou. Ela precisa conferir o valor/revisão atual no momento da escrita ou usar uma atualização condicional equivalente. A prova de regressão deve cruzar registro Web→nativo e nativo→Web, envio, renovação, token inválido e o intercalamento de substituição durante falha. Migrar perfis ou trocar o esquema de produção requer plano próprio; esta auditoria não o executa.
