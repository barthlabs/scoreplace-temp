# Bloqueio e denúncia: alcance observado da moderação

Leitura do commit `3494be2a8` em 07/12/2026. Esta auditoria descreve comportamento do Scoreplace, sem concluir conformidade com política de loja ou obrigação jurídica. Nenhuma conta ou denúncia real foi consultada.

## Bloquear uma pessoa

`updateOwnBlockedUser` aceita UID alvo e booleano, recusa a própria conta, confere a existência do alvo ao bloquear e grava `blockedUids` no perfil do solicitante por transação. O cliente atualiza a memória após a resposta e reidrata a lista de avaliações aberta. A Rule do perfil impede o navegador de alterar `blockedUids` diretamente.

O texto de confirmação diz que a pessoa não verá mais “avaliações e conteúdo” do autor. A única leitura de `blockedUids` encontrada no código de apresentação, fora da hidratação do próprio perfil, é `js/views/venues.js::_hydrateReviews`: a tela carrega até 50 avaliações do local e **depois** filtra as cujo `uid` está bloqueado. Essa tela recalcula sua média e contagem sobre o conjunto filtrado. `js/venue-db.js::loadReviews` não filtra no banco; `firestore.rules` permite leitura pública dos documentos `venues/{id}/reviews/{uid}`. O bloqueio não é consultado nas portas de amizade, avisos ou leitura direta das avaliações localizadas nesta passagem. Assim, o alcance implementado é ocultação visual de avaliações nessa tela, não proibição geral de acesso ou contato.

Contraexemplo sintético: executei a expressão exata do filtro de `_hydrateReviews` sobre duas avaliações, de UIDs `bloqueado` e `outro`, com `blockedUids: ['bloqueado']`. A lista renderizada ficou apenas com `outro`, mas as duas avaliações já tinham sido carregadas. A Rule do review contém `allow read: if true`. A execução prova o filtro do cliente; a autorização direta é leitura estática da Rule, não teste no emulador.

## Denunciar uma avaliação

`js/views/venues.js::_venuesReportReview` anuncia: “Nossa equipe analisa denúncias em até 24 horas” e repete o prazo após `VenueDB.reportReview` resolver. Essa função cria `reports/{id}` com `type: 'venue-review'`, IDs de local e avaliação, `reviewedUid`, `reporterUid`, nome do denunciante, `reason: ''`, `status: 'open'` e carimbo do relógio do cliente. A Rule exige apenas autenticação e `reporterUid` igual ao UID do token; não confere se o review existe, se pertence ao autor indicado, quais campos são permitidos, o motivo ou o estado inicial. Nenhum leitor ou transição de `reports/{id}` foi localizado em Functions, telas ou scripts próprios; os comentários indicam revisão pelo console/Admin SDK.

Portanto, o sucesso do `.add()` comprova que a denúncia foi gravada, mas não comprova triagem nem prazo de 24 horas. Pode existir operação manual fora do repositório; ela não foi verificada. A coleção é fechada para leitura, atualização e exclusão por clientes, de modo que o denunciante também não vê o estado posterior pela aplicação.

## Decisões pendentes de especificação

1. Definir se “bloquear” significa ocultar avaliações locais, ocultar todo conteúdo do UID, impedir contato/convites, ou uma combinação explícita. Cada efeito exige leitores e permissões correspondentes; o texto da interface deve refletir o alcance real.
2. Determinar se avaliações bloqueadas ainda devem influenciar média e contagem pessoais da tela e quais superfícies devem aplicar o mesmo filtro. Documentar que filtro de interface não impede acesso direto a um documento público.
3. Definir o contrato da denúncia: objeto verificável, campos permitidos, motivo opcional ou obrigatório, limites, deduplicação, carimbo do servidor, recibo, fila de revisão, estados e decisões auditáveis. Uma Rule que confere só `reporterUid` não valida esses fatos.
4. Verificar a operação humana efetiva antes de prometer “até 24 horas”; se o prazo for requisito do produto, ele precisa de medição, responsável e tratamento de atraso. Não inferir cumprimento do prazo a partir do status `open`.

## Provas e limites

Passou `functions/test-blocked-users-core.js` (6 casos). A reprodução do filtro executou código extraído da tela com dados sintéticos. O censo de usos de `blockedUids` e `reports` cobre o código próprio pesquisado neste commit; não cobre processos externos ao repositório. Rules foram inspecionadas estaticamente, sem emulador nesta passagem. Nenhum código de produto ou dado real foi modificado.
