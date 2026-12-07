# Preferências de presença, GPS e registros já ativos

Leitura do commit `228592d20` em 07/12/2026, sem dados reais. Esta auditoria aprofunda [a spec de presença](spec-presenca.md) e separa intenção da tela, preferência salva e comportamento de cada registro social.

## O controle de check-in automático

O perfil oferece “Auto check-in ao chegar no local (usa GPS)” e explica: ligado registra automaticamente em local preferido; desligado sugere. `js/views/auth.js` salva o booleano `presenceAutoCheckin` por `updateOwnPresencePreferences`, que valida o tipo e o persiste. `js/presence-geo.js` cita a chave nos comentários, mas a decisão executável não a lê: depois de localizar um local preferido, consulta presenças ativas; se houver plano para o horário e modalidade, chama `autoRegister`; sem plano, chama `suggest`.

Executei em VM o trecho de decisão retirado de `js/presence-geo.js`, com callbacks e registro substituídos por observadores sintéticos:

| Preferência | Estado no local | Chamada observada |
| --- | --- | --- |
| `presenceAutoCheckin: false` | Plano válido, com modalidade | `autoRegister` |
| `presenceAutoCheckin: true` | Sem plano | `suggest` |

O resultado prova a escolha desse ramo, não o disparo real de GPS nem a persistência Firestore. A leitura de `presenceAutoCheckin` no código próprio foi inventariada: aparece na carga e gravação do perfil e em comentários do módulo de GPS; não foi localizada como condição executável da decisão. O plano funciona hoje como autorização implícita para check-in direto, sem que o texto do toggle explique essa regra.

## Desligar ou silenciar não apaga presença existente

`presenceVisibility:'off'` e `presenceMuteUntil` impedem novos registros pelos caminhos de UI/GPS examinados. A callable `updateOwnPresencePreferences` altera apenas campos de `users/{uid}`. Não cancela `presences/{id}` já salvos. `loadForFriends` e o listener filtram `cancelled` e `endsAt`; a tela usa `visibility` gravada no **próprio documento**. Esses leitores não relêem a preferência atual do autor. A Rule `presences/{id}` permite leitura por qualquer conta autenticada.

Assim, um check-in ainda ativo com `visibility:'friends'` pode continuar aparecendo aos amigos depois de o autor escolher “Ninguém” ou silenciar. O texto do perfil diz “Enquanto silenciado, suas presenças não são criadas e você não aparece para amigos”; a segunda parte não decorre dos caminhos inspecionados. A exposição direta a outras contas já está descrita em [spec-presenca.md](spec-presenca.md) e independe dessa preferência.

## Decisões pendentes de especificação

1. Definir o significado de `presenceAutoCheckin`: permissão necessária para qualquer registro GPS sem confirmação, preferência apenas para locais sem plano, ou outro contrato. Definir se um plano equivale a autorização antecipada e comunicar isso na tela.
2. Definir o efeito de “Ninguém” e silenciamento sobre check-ins e planos existentes: cancelar, ocultar imediatamente nas leituras autorizadas, ou continuar até a expiração, com texto explícito. A decisão deve valer para múltiplos dispositivos e acesso direto, não só para uma tela.
3. Separar a política de visibilidade de cada registro da preferência padrão para novas presenças. Se a preferência posterior tiver precedência, todos os leitores e a autoridade de leitura precisam observar a mesma versão.
4. Testar matriz com plano/no plano, toggle ligado/desligado, GPS concedido/negado, mute, `off`, check-in existente e reabertura do app. Um teste de preferência salva não prova comportamento do GPS.

## Provas e limites

O contraexemplo executou o ramo real de decisão em memória; Rules, callable e leitores foram inspecionados estaticamente. Passaram `functions/test-profile-presence-core.js` e `tests/auto-presence-venue.test.js`; este último verifica outro fluxo, de presença operacional no torneio. Não houve teste no emulador, acesso a dados reais, alteração de código de produto ou publicação.
