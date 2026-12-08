# Arquivos de associação dos links dos apps no artefato web

Base: checkout `4954f5b0f`, em 08/12/2026. Auditoria do build local, sem consultar o site publicado, as lojas ou aparelhos. A intenção é que links `https://scoreplace.app/#tournaments/ID` abram o app instalado e continuem abrindo a web quando o app não estiver disponível. O sistema operacional depende dos arquivos de associação publicados sob `/.well-known/`.

## Trilha de publicação observada

As fontes `.well-known/apple-app-site-association` e `.well-known/assetlinks.json` existem na raiz do repositório. iOS declara `applinks:scoreplace.app` em `ios/App/App/App.entitlements`; Android declara `https` e `scoreplace.app` no intent filter de `android/app/src/main/AndroidManifest.xml`. `js/deep-link.js` recebe a URL via `@capacitor/app` e encaminha o hash ao roteador.

O destino de produção declarado é Firebase Hosting, com `hosting.public:'www'` em `firebase.json`; `scripts/deploy-hosting.sh` publica o artefato gerado por `npm run build:hosting`. `vite.config.mjs::LEGACY_ASSETS` não inclui `.well-known`, `publicDir` está desligado, e `tools/build-www.js --hosting` copia uma lista adicional de arquivos que também não inclui esses dois. `scripts/check-hosting-artifact.js` exige vários recursos, mas não os arquivos de associação.

## Prova dirigida e alcance

`npm run build:hosting` terminou com exit 0 e 33 verificações do gate passaram. Em seguida, ambos os arquivos estavam presentes na raiz e ausentes de `www/.well-known/`. `firebase.json` não declara rewrite ou redirect específico para eles. Portanto **este build local aprovado não contém os arquivos necessários no diretório que o Hosting publica**. Isso não prova o conteúdo hoje servido no domínio: uma publicação anterior ou configuração externa pode diferir. Também não prova verificação do domínio pelo iOS/Android ou qual certificado assina o app distribuído.

`docs/deep-linking.md` ainda descrevia GitHub Pages como publicador; essa premissa ficou obsoleta com a migração para Firebase Hosting. O arquivo `assetlinks.json` contém um fingerprint, mas esta passagem não comparou esse valor com o certificado da Play Store. A afirmação histórica de que seria a chave de upload deve ser verificada no painel de assinatura antes de concluir o estado da associação Android.

## Contrato a fechar

O build de Hosting deve levar os dois arquivos de associação da fonte versionada ao caminho exato `www/.well-known/`, sem transformá-los, e o gate deve conferir presença e conteúdo. O pacote Capacitor não precisa usá-los para decidir a rota, mas a publicação web precisa servi-los antes da validação do link pelo sistema operacional. A prova integrada deve conferir respostas HTTP, tipo de conteúdo, associação no aparelho e abertura de um convite real em instalação de loja, tanto com app instalado quanto sem app. A correção do pipeline requer revisão própria antes de editar código; esta auditoria não alterou o build nem publicou o site.
