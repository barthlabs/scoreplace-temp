# Convite nativo sem hash e repetição da URL de abertura

Base: checkout `daadee0f3`, em 08/12/2026. Análise do código próprio e da versão instalada de `@capacitor/app` em `node_modules`, com sonda JavaScript em memória. Nenhum aparelho, convite real ou conta foi usado. A [auditoria dos arquivos de associação](auditoria-verificacao-links-apps.md) trata separadamente se o sistema operacional chega a entregar o link ao app.

## Trilha observada

`js/views/tournaments-sharing.js::renderInvitePage` gera o convite geral `https://scoreplace.app/?ref=UID`, sem hash. Em `js/deep-link.js`, `boot()` chama `App.getLaunchUrl()` a cada carregamento da WebView. Para URL do domínio com query e sem hash, `applyDeepLink()` executa `window.location.replace('/' + search)`, sem comparar o destino com a URL atual ou marcar a URL como consumida. O roteador e o login leem `ref` da query.

Na versão instalada de `@capacitor/app`, o plugin Android `getLaunchUrl()` devolve `bridge.getIntentUri()`, alimentado pelo intent de abertura; o plugin iOS devolve `ApplicationDelegateProxy.shared.lastURL`. Os trechos lidos não limpam esses valores após a chamada. Um reload da página, sem encerramento do processo nativo, pode portanto receber a mesma URL de abertura novamente. Esta é uma inferência da composição dos códigos, não uma medição em dispositivo.

## Prova dirigida

Executei `js/deep-link.js` duas vezes em VM, simulando dois carregamentos da mesma WebView nativa. `getLaunchUrl()` devolveu em ambos `https://scoreplace.app/?ref=convite-uid`; `location.replace()` atualizou a query sem trocar o processo do app. O módulo chamou `replace('/?ref=convite-uid')` **duas vezes**, inclusive quando `location.search` já era `?ref=convite-uid`. `node tests/tournament-claim-entry.test.js` passou, mas seu caso de abertura usa um hash `#tournament-claim/...`, não o convite geral sem hash. O experimento não prova que a WebView ou o sistema operacional efetivamente executem um ciclo infinito; demonstra ausência de condição de parada no ramo JavaScript sob uma URL de abertura persistente.

## Contrato e prova necessária

Uma URL de abertura deve ser aplicada no máximo uma vez por navegação efetiva. Se o convite já está representado pela rota/query atual, o cliente deve deixar o roteador consumi-lo sem recarregar; se houver nova URL, deve preservar rota e referência de forma idempotente. Testar cold start e warm start nos dois sistemas, convite geral com `?ref`, convite de torneio com `#tournaments/ID?ref`, link de reivindicação, app já aberto na mesma rota e reload após suspensão. Verificar que a referência gera no máximo a intenção social correta e que a tela fica estável. Não usar o ID do torneio ou do convidante como seletor de regra de navegação.
