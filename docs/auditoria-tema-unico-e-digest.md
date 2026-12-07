# Aparência única: aplicativo, perfil e e-mail

Leitura do código local em 07/12/2026, após `9f3595970`: `js/theme.js`, `js/store.js`, `js/views/auth.js`, `css/style.css`, `functions/profile-preferences-core.js`, `functions/index.js`, `functions/digest-core.js` e testes. Não houve consulta de perfis reais, envio de e-mail nem execução de Function implantada.

## Decisão e estado observado

O proprietário extinguiu a escolha entre temas do aplicativo e definiu uma aparência azul. O runtime fixa `data-theme='dark'` como chave interna da paleta azul; `window._themeOrder=['dark']`. Os seletores da topbar e do perfil não estão na interface. A Rule impede escrita direta de `users/{uid}.theme`; a Function `updateOwnInterfacePreferences` continua como porta de edição desse campo.

Executei `js/theme.js` em VM com `localStorage.scoreplace_theme='light'`: o atributo pintado foi `dark`. Passaram `tests/so-existem-dois-temas.test.js` (160 verificações), `tests/tema-um-emoji.test.js` (4) e `functions/test-profile-preferences-core.js` (13). Essas provas sustentam a aparência única **do app**, não a retirada de toda semântica antiga de tema de perfil, e-mail e documentação.

## Divergência entre perfil e digest

`functions/profile-preferences-core.js` ainda aceita `theme:'light'` e `theme:'dark'`; `updateOwnInterfacePreferences` grava a escolha no perfil autenticado. O envio do digest relê `profile.theme` e seleciona a paleta clara se encontrar `light`. Executei as funções reais de normalização e `_digestPalette`: `light` gerou página `#eef2f7` e cartão branco; `dark` gerou página `#0f172a` e cartão `#111827`. Portanto duas pessoas podem receber apresentações diferentes do mesmo tipo de e-mail apesar de nenhuma conseguir escolher tema na UI atual. Um cliente antigo ou chamada direta à Function ainda pode alterar a escolha; perfis antigos podem conservá-la.

Isso não prova erro de legibilidade no e-mail: clientes de e-mail podem impor cores próprias, e a paleta clara tem regras de contraste específicas. A questão de produto é se o e-mail deve seguir a identidade azul única ou ter uma preferência de apresentação **própria e explícita**, distinta de um tema removido do app. O código atual mantém o vínculo implícito com `profile.theme`.

## Testes e instruções históricas em conflito

`tests/e2e/navigation.spec.js` ainda exige que `_toggleTheme` alterne quatro temas e que `scoreplace_theme='light'` sobreviva ao reload como `data-theme='light'`. A primeira função não é oferecida pelo runtime atual, e o VM mostrou que a segunda expectativa contradiz a pré-pintura atual. `docs/manual-test-checklist.md` também manda clicar no botão e percorrer quatro temas. Esses artefatos são testes/instruções históricas desatualizadas; não devem ser usados como critério de aprovação do design system novo. Os seletores CSS `[data-theme="light"]` podem permanecer como compatibilidade inerte; sua existência isolada não oferece escolha ao usuário.

## Contrato e prova pendentes

1. Formalizar a aparência única do app e o papel da chave interna `dark`, inclusive em web e app nativo. Evitar que uma preferência legada ressuscite a opção visível.
2. Decidir a política do digest: paleta única coerente com a marca ou escolha independente e compreensível para e-mail. Conferir acessibilidade em clientes que substituem cores, sem herdar silenciosamente `profile.theme`.
3. Reconciliar a Function, campos legados, testes E2E e checklist após a decisão. Uma migração de perfis antigos requer censo e política de compatibilidade; não apagar `theme` em massa por inferência deste código.
4. Testar app com perfil `light` legado e chamada direta à Function, e renderizar e-mails em clientes representativos. Comparar cores, contraste e recibo de preferência.

Esta auditoria não altera produto, perfil ou e-mail.
