# Versão do texto e proveniência do aceite da conta

Leitura do commit `509d70661` em 07/12/2026. A auditoria trata de rastreabilidade técnica do aceite, sem afirmar validade ou invalidade jurídica. Nenhuma conta real foi lida.

## Contrato implementado

As rotas públicas `#terms` e `#privacy` montam o conteúdo a partir de `js/i18n-pt.js` e `js/i18n-en.js`. `js/views/terms-acceptance.js` define `_CURRENT_TERMS_VERSION = '1.0'`; `functions/profile-terms-core.js` define `CURRENT_TERMS_VERSION = '1.0'` separadamente. `acceptOwnTerms` grava no perfil `acceptedTerms: true`, horário do servidor, versão literal e, no modo histórico, `acceptedTermsGrandfathered: true`. A requisição não leva hash, idioma ou identificador do texto apresentado. O modal confirma a leitura persistida de `acceptedTerms`, mas não confere qual conteúdo estava na tela.

`_needsTermsAcceptance` pede novo aceite quando existe uma versão salva **explicitamente diferente**. Se falta `acceptedTermsVersion`, qualquer outro sinal de aceite basta para passar. O modo `grandfather` exige evidência de uso do perfil, mas não exige ausência de aceite anterior nem ausência de versão anterior. No login, quando o gate pede aceite, `auth.js` testa essa evidência e chama `acceptCurrentTerms(true)` antes de mostrar o modal. Após a gravação da versão atual, o gate é reavaliado.

## Contraprova sintética do caminho de atualização

Executei `_needsTermsAcceptance` do arquivo real no VM e `hasGrandfatherEvidence` do módulo real com perfil fictício `{acceptedTerms:true, acceptedTermsVersion:'0.9', preferredSports:['Tênis']}`:

| Passo | Resultado |
| --- | --- |
| Gate com `0.9` e cliente `1.0` | Pede aceite (`true`) |
| Evidência de uso para `grandfather` | Aceita (`true`) |
| Gate após gravar `acceptedTermsVersion:'1.0'` | Dispensa modal (`false`) |

Esse cenário reproduz a condição e o resultado dos núcleos. A passagem efetiva pelo login foi verificada por leitura da sequência em `js/views/auth.js`; não executei navegador autenticado nem Function com Firestore. O servidor, por sua vez, permite `mode:'grandfather'` para o perfil com essa evidência, sem testar se a versão anterior era diferente. Portanto, simplesmente incrementar a versão não garante que uma conta antiga ativa veja e confirme o novo texto.

Outros casos executados: perfil com `acceptedTerms:true` mas **sem versão** não pede aceite; alterar hipoteticamente o texto sem alterar `1.0` também não muda a resposta do gate, porque ele só lê os campos do perfil e a constante de versão.

## Mudança histórica observável

No commit `47cd84ca79` de 15/10/2026, `privacy.section2Body` mudou nos dois idiomas para incluir o processamento de foto de lista externa pelo Google Cloud Vision; a data exibida na política mudou para 15/10/2026. O diff desse commit não alterou as constantes de aceite, que continuam `1.0` no commit examinado. O fato mostra que o conteúdo público e o identificador gravado podem avançar separadamente. Se essa alteração exigia novo aceite é uma decisão de produto e revisão especializada, não conclusão desta auditoria.

## Decisões pendentes de especificação

1. Definir um artefato imutável por revisão de termos e política, em cada idioma, e a relação entre esse artefato, a versão anunciada ao cliente e a versão aceita no servidor. Data solta no cabeçalho não basta para identificar o conteúdo.
2. Definir quando uma mudança de conteúdo requer nova confirmação. O modo `grandfather` deve ter condição própria para lacunas históricas e não apagar uma diferença de versão que o gate acabou de reconhecer.
3. Preservar no recibo a origem `explicit` ou `grandfather`, versão, horário do servidor e referência ao texto/idioma aplicável. O valor `acceptedTerms:true` isolado não demonstra qual texto foi aceito.
4. Testar o fluxo completo de retorno após mudança de versão com conta que tem evidência de uso, conta sem evidência, aceite legado sem versão e falha de gravação. Os testes existentes do gate isolado não cobrem a segunda checagem após o caminho de `grandfather`.

## Verificação e limite

Passaram `functions/test-profile-terms-core.js` (5 casos) e `tests/gate-de-termos-nao-carimba-conta-nova.test.js` (24 asserções). O contraexemplo acima executou o gate real e o núcleo de evidência, com dados sintéticos. O diff histórico foi inspecionado localmente. Não houve mudança de código, dados ou publicação.
