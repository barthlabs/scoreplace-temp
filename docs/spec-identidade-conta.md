# Identidade, autenticação e ciclo da conta: contrato reconstruído

Leitura estática do commit `51a84d428`, em 07/12/2026. Primeira passagem por cadastro, login, passkey, fusão, exclusão e referências de torneio. A identidade de uma pessoa é seu UID; e-mail, telefone, nome e provedor são credenciais ou atributos, não substitutos desse identificador. Esta passagem não consultou contas reais nem executou fusões ou exclusões.

## Fontes e comandos observados

| Área | Comportamento localizado | Limite |
| --- | --- | --- |
| Cadastro e estado privado | `initializeUserProfile` cria `users/{uid}` e `accountIdentity/{uid}` em transação; reserva nome de apresentação. As Rules negam criação direta do perfil e leitura/escrita direta de `accountIdentity`, verificações e claims. `getOwnIdentityStatus` devolve um resumo do próprio estado. | `identity-state-core.js` começa em `legacy`, marcado `auditOnly`; não impõe restrição nova por si só. Estados `migration`, `verified`, `restricted` e `duplicate_review` aparecem no núcleo, mas o fluxo de migração/recuperação completo ainda não foi reconstruído. |
| Login e recuperação | O aplicativo oferece provedores, senha por e-mail/celular e passkey web. `phonePasswordLogin` resolve conta por identificador, verifica a senha da credencial real no servidor e emite token do UID. `resolveMergedLogin` segue a cadeia de lápides; `resolveLoginRedirect` usa identificador verificado no token e mapa `loginRedirects` fechado ao cliente para recuperar login que criaria conta vazia. | Cada caminho que emite custom token precisa provar conta sobrevivente e estado válido no instante da emissão. Recuperação por e-mail e por SMS têm portas distintas; o fluxo de recuperação genérica não envia por WhatsApp. |
| Passkey | Chave pública e contador ficam em `passkeys`, fechada ao cliente. Cadastro exige sessão da conta, origem e verificação do aparelho; entrada web exige App Check, desafio e assinatura, queima transacional do desafio e atualização do contador. Há listagem e revogação. A WebView nativa não oferece passkey. | `concluirEntradaPorPasskey` lê o perfil dono da credencial e define `uidFinal = pd.mergedInto || cred.uid`; após verificar a assinatura, emite token para esse UID sem percorrer a cadeia nem verificar no trecho lido se o destino ainda existe/vive. `resolveMergedLogin` e `resolveLoginRedirect` usam `_userVivo.uidVivo`. Testar cadeia A→B→C, ciclo e alvo excluído. |
| Fusão de contas | Fusões gravam lápide `mergedInto`/`mergedAt` e mapa privado de redirecionamento; `userLifecycle/{uid}` coordena operações concorrentes. Dados e credenciais são transferidos por rotas de servidor, preservando UIDs históricos quando necessários. | `mergedInto` é campo de prova para emissão de token; Rule impede escrita direta. A auditoria integral de todas as referências após fusão, recuperação e reversão ainda está aberta. Não inferir identidade comum apenas de nome, foto ou contato não verificado. |
| Exclusão | `deleteAccount` obtém lock, relê a conta, bloqueia quem organiza torneio com terceiros ou possui jogo pendente, limpa vínculos, grava lápide mínima e apaga Auth por último. Uma tentativa interrompida após a lápide pode retomar somente a exclusão no Auth. A Rule proíbe apagar `users/{uid}` pelo cliente. | A intenção de bloquear jogo pendente depende de enxergar os jogos físicos. A guarda atual consulta documentos raiz de `tournaments` e passa `d.data()` a `delete-account-guard-core.js`, que examina `matches`, `rounds` e `thirdPlaceMatch` embutidos. Torneios novos nascem divididos (`_semPesados` inclui `matches`, raiz contém array vazio); a guarda não hidrata essas partes. Um jogo pendente nessa forma pode escapar da verificação. A limpeza de participante em `delete-account-tournament-core.js` também opera apenas no documento raiz; seu efeito sobre jogos físicos exige auditoria específica. |

A [comparação das portas de destino de login](auditoria-destino-vivo-login.md) reproduz A→B→C, alvo ausente e alvo marcado como excluído. Ela distingue a resolução de lápides de uma confirmação completa de conta viva e delimita a lacuna da entrada por passkey.

A [auditoria da exclusão em torneio dividido](auditoria-exclusao-torneio-dividido.md) demonstra com UID e jogo sintéticos que a guarda muda de resposta quando o jogo físico é hidratado. Ela também separa a limpeza da raiz, a anonimização das inscrições e a limpeza ainda não localizada dos jogos físicos.

A [auditoria da fusão nas referências de torneio](auditoria-fusao-referencias-torneio.md) localiza uma condição inversa: quando o UID absorvido só aparece numa subcoleção, a varredura dessa subcoleção é pulada pela decisão baseada na raiz. A prova distingue esse caminho de torneios cujo `memberUids` ainda contém o UID.

## Contratos que precisam ser fechados

1. **UID vivo como destino.** Qualquer login por credencial vinculada ou lápide deve resolver a cadeia inteira, detectar ciclo e confirmar destino vivo antes de emitir token; a regra vale igualmente para passkey e provedores.
2. **Exclusão compatível com torneio dividido.** Guard e limpeza devem ler o contrato canônico de partidas/inscrições, não apenas arrays legados da raiz. A pessoa só avança depois de resolver a participação com W.O. e a titularidade de torneio com terceiros; fatos históricos permanecem anonimizados sem corromper resultados de outros.
3. **Estado de identidade.** Definir quando `legacy` muda de estado, qual prova autoriza transições e quais capacidades são afetadas. O estado privado hoje é descrito como auditoria, não bloqueio geral; não atribuir poder que ele ainda não exerce.
4. **Credenciais e recuperação.** Cada telefone/e-mail tem procedência e posse verificável; falhas de recuperação não revelam existência de conta por forma de resposta. Passkey é alternativa web enquanto a origem nativa não sustenta esse método.
5. **Ciclo e referências.** Merge, exclusão, revogação e redirecionamento precisam de recibos, idempotência, retomada e matriz de coleções derivadas. O teste de um helper de limpeza no documento raiz não prova integridade de torneio dividido.

## Requisitos verificáveis

- **IDE-01 — Identidade estável.** UID é a chave de pessoa; nome, categoria, contato e método de entrada não alteram a referência dos fatos esportivos.
- **IDE-02 — Login para conta viva.** Toda emissão de token deriva de credencial/prova válida e termina em UID vivo, inclusive após fusões encadeadas.
- **IDE-03 — Exclusão íntegra.** Guardas conferem jogos físicos e responsabilidade organizacional antes de mutar; limpeza preserva resultados alheios e remove dados pessoais em todas as representações.
- **IDE-04 — Estado privado.** Provas e ciclo de vida só são escritos pelo servidor; resumo ao usuário expõe apenas o necessário e não promove automaticamente um estado de auditoria a permissão.
- **IDE-05 — Revogação.** Métodos de entrada e tokens perdem validade conforme a conta é fundida, excluída ou revogada; passkeys podem ser listadas e removidas pelo dono.

## Verificação desta passagem

Passaram `functions/test-identity-state-core.js` (6), `functions/test-delete-account-guard.js` (28), `tests/login-redirect.test.js` (16), `tests/passkey-recusa-o-que-tem-que-recusar.test.js` (63), `tests/delete-account-canon.test.js` (51), `tests/delete-account-tournament-transaction.test.js`, `tests/login-um-caminho-so.test.js` (31), `tests/identity-state-server-only.test.js` e `tests/passkey-nao-promete-o-que-nao-cumpre.test.js` (26). Esses testes não exercitam exclusão com jogos guardados nas partes canônicas nem passkey apontando para uma cadeia de fusões. As duas lacunas são inferências da leitura cruzada do código, ainda sem teste de integração. Não houve mudança no comportamento do produto.
