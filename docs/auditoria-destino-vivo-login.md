# Destino de login após fusão ou exclusão de conta

Base: leitura estática do commit `14f18a8bf` em 07/12/2026 e execução sintética de `functions/user-vivo-core.js`. Esta passagem compara **a escolha do UID de destino** nas três portas de redirecionamento. Não executa WebAuthn nem emite token real.

| Porta | Prova de origem e escolha do destino observadas | Limite |
| --- | --- | --- |
| `resolveMergedLogin` | Exige sessão da conta absorvida, `mergedInto` e `mergedAt` no perfil de origem; usa `_userVivo.uidVivo` para percorrer a cadeia e recusar ciclo, destino ausente ou mais de dez saltos. | Não há, nesse trecho, verificação de `deleted` no destino ou `getUser` do Auth antes de `createCustomToken`. |
| `resolveLoginRedirect` | Usa e-mail verificado/telefone do token e mapa privado `loginRedirects`; percorre a cadeia com `_userVivo.uidVivo` e consulta `admin.auth().getUser(target)` antes do token. | `_userVivo` aceita um perfil final marcado `deleted`; o teste de Auth é uma proteção adicional desta porta, não um predicado único compartilhado por todas. |
| `concluirEntradaPorPasskey` | Valida origem/desafio, lê credencial, verifica assinatura, queima desafio e avança contador. Para o UID, lê somente o perfil de `cred.uid`, recusa `deleted:true` nessa **origem** e escolhe `String(pd.mergedInto || cred.uid)`. | Não percorre A→B→C, não relê B e não verifica se B existe, está marcado excluído ou tem conta no Auth antes do token. Os controles criptográficos provam posse da passkey; não demonstram que o UID escolhido ainda é o destino correto. |

## Contraexemplos locais

Com perfis sintéticos `A:{mergedInto:'B'}`, `B:{mergedInto:'C'}`, `C:{}`, a expressão de escolha da passkey resulta em `B`, enquanto `uidVivo(A)` resulta em `C`. Com `A→B` e B ausente, a passkey ainda escolhe `B`, enquanto o resolvedor devolve `null`. Com B marcado `deleted:true`, **ambos** escolhem `B`: o resolvedor atualmente interpreta como vivo qualquer documento final que exista e não tenha outro `mergedInto`. Estes resultados são execução do núcleo e da expressão de escolha com dados sintéticos; não constituem prova de login bem-sucedido, pois assinatura, Auth e Firebase não foram exercitados.

## Contrato a fechar

1. Toda porta que emite sessão para conta fundida resolve uma cadeia inteira, recusa ciclo/ausência e confirma o estado da conta final no perfil **e** na autoridade de autenticação. O mesmo predicado precisa servir passkey, provedor, senha por telefone e recuperação, respeitando a prova específica de cada método.
2. Definir semanticamente “conta viva”: documento existente sem `mergedInto`, `deleted` ou `deletedAt`, mais estado válido no Auth. `_userVivo` hoje resolve lápides, mas seu nome não garante sozinho essas condições; alterar o núcleo exige auditar os chamadores que o usam para busca e exibição, não apenas login.
3. A origem da passkey pode ser uma lápide legítima se sua credencial ainda é válida; o destino final e a revogação após fusão/exclusão precisam de regra explícita. Preservar desafio, assinatura, contador e rastreabilidade do redirecionamento.
4. Testar A→B→C, destino ausente, destino excluído, ciclo, fonte excluída e corrida entre validação e emissão de token no ponto autoritativo. Teste de `_userVivo` sozinho não prova a Function nem o Auth.

## Limite da prova

`tests/login-redirect.test.js` já cobre cadeia no redirecionamento comum, enquanto os testes de passkey localizados não cobrem essa cadeia na entrada. Não foram alterados código, credenciais ou contas. A revisão integral de todas as portas de login e recuperação continua aberta.
