# Consentimento, documentos públicos e denúncias: contrato reconstruído

Leitura estática do código em 07/12/2026. Primeira passagem pelo aceite de termos, publicação de termos/política e denúncia de conteúdo. Descreve comportamento de software; não conclui conformidade jurídica. Aceite da conta, aceite da taxa de torneio, preferências de privacidade e denúncia são fatos diferentes.

## Fontes e fluxos observados

A [auditoria de bloqueio e denúncia](auditoria-bloqueio-denuncia-conteudo.md) detalha o alcance do filtro de avaliações, a leitura pública que permanece e a promessa de triagem em 24 horas sem execução interna localizada. Revisão manual fora do repositório ainda não foi verificada.

A [auditoria da versão do aceite](auditoria-versao-aceite-termos.md) mostra uma alteração histórica do texto público sem alteração da versão `1.0` e reproduz o caminho em que uma conta com aceite de versão anterior recebe `grandfather` para a versão atual antes de ver o modal.

| Fato | Fonte e porta | Comportamento e limite |
| --- | --- | --- |
| Documentos públicos | `js/views/terms.js` e `privacy.js` renderizam textos de `js/i18n-pt.js`/`i18n-en.js` nas rotas públicas `#terms` e `#privacy`. | Há datas de atualização exibidas no código; não há neste corte prova de revisão jurídica atual nem vínculo automático entre o conteúdo exibido e a versão de aceite. |
| Aceite explícito da conta | `js/views/terms-acceptance.js` exige checkbox, chama `FirestoreDB.acceptCurrentTerms(false)` e relê `users/{uid}` antes de resolver sucesso. `functions/index.js::acceptOwnTerms` grava `acceptedTerms`, data e versão `1.0` por UID autenticado. | O modal aparece no login quando `_needsTermsAcceptance` não acha sinal de aceite ou encontra versão salva explicitamente diferente. Falha de gravação mantém o modal para nova tentativa. O leitor aceita também sinais legados como data ou versão isolada; isso é compatibilidade de leitura, não prova de clique explícito. |
| Reconhecimento histórico | A mesma callable aceita `mode='grandfather'` apenas com evidência de uso do perfil segundo `profile-terms-core.js`. `auth.js` também tenta esse caminho ao detectar uso anterior. | `acceptedTermsGrandfathered` distingue o carimbo. Os campos de uso mostram atividade, não o ato de marcar a caixa; não chamar esse estado de aceite explícito. Metadados de Auth podem ser usados quando o perfil não pôde ser lido, conforme o trecho examinado. |
| Termos da taxa do torneio | `functions-autodraw/tournament-billing-service.js` usa catálogo/versão/hash próprios e `acceptTournamentFeeTerms`. | A aprovação financeira do organizador pertence ao contrato de cobrança, separado do aceite de conta. Uma versão não substitui a outra. Ver [spec de cobrança](spec-cobranca.md). |
| Denúncia de avaliação | `js/venue-db.js::reportReview` cria `reports/{id}` com referência de local/avaliação, UID do denunciante, motivo e estado `open`. A Rule permite criar quando `reporterUid` coincide com `request.auth.uid`; leitura, edição e exclusão são fechadas ao cliente. | O trecho de Rule não valida alvo, tipo, motivo, tamanho nem status. O cliente limita motivo a 500 caracteres, mas essa validação não vale para chamada direta ao Firestore. Não foi localizada neste corte uma fila de triagem ou transição de status por Function; o comentário aponta revisão via console/Admin SDK. |

## Contratos verificáveis

1. **Documento versionado.** O produto deve identificar exatamente qual texto e idioma foram apresentados quando cada conta aceitou, com versão ou hash estável e data. Alterar conteúdo material exige decisão explícita sobre novo aceite e a compatibilidade de registros antigos.
2. **Proveniência do aceite.** `explicit` e `grandfather` permanecem distinguíveis em leitura, auditoria e comunicação. Sinal legado de um campo isolado não se converte silenciosamente em prova de clique.
3. **Porta única de escrita.** Só a conta autenticada registra o próprio aceite; o servidor decide versão e relógio. A UI só conclui após confirmação persistida.
4. **Denúncia íntegra.** Uma denúncia precisa de autor autenticado, objeto referenciado, tipo, motivo limitado, estado, triagem e efeitos posteriores auditáveis. O alvo não recebe poder para ler/alterar a denúncia; o denunciante deve ter recibo proporcional ao que foi de fato gravado.
5. **Preferências distintas.** Aceitar termos não concede automaticamente publicidade de presença, estatísticas ou contato. Essas escolhas continuam nos contratos de cada recurso.

## Lacunas e provas seguintes

- Conferir mudança de conteúdo nos dois idiomas versus `CURRENT_TERMS_VERSION` no servidor e `_CURRENT_TERMS_VERSION` no cliente; a igualdade literal de `1.0` hoje não comprova que o texto da versão seja imutável.
- Testar primeiro login, segunda entrada sem aceite, retorno com perfil ilegível, campo de aceite parcial e mudança de versão. O fluxo de `grandfather` depende de evidência indireta e precisa de política de produto explícita para contas históricas.
- Criar matriz de denúncia por tipo de conteúdo: existência do objeto, autor, limite de campos, duplicação, estado e resposta operacional. A Rule atual restringe apenas o UID do denunciante na criação, segundo a leitura realizada.
- Auditar canais de revisão, prazo de tratamento e eventual remoção/ocultação de conteúdo antes de afirmar que a funcionalidade de moderação está completa.

## Evidência deste corte

Trechos lidos de `functions/profile-terms-core.js`, `functions/index.js::acceptOwnTerms`, `js/views/terms-acceptance.js`, `auth.js`, `terms.js`, `privacy.js`, `js/venue-db.js::reportReview`, `firestore.rules::reports` e `js/router.js`. Passaram `functions/test-profile-terms-core.js` (5), `tests/gate-de-termos-nao-carimba-conta-nova.test.js` (24) e `tests/sentry-privacy-filter.test.js` (53); nenhum exercita a fila de denúncias no emulador. Não foram inspecionados dados de usuários, console de moderação ou textos legais integrais em cada idioma; nenhuma conclusão jurídica decorre desta spec.
