# Auditoria: mesclagem de categorias com jogo já concluído

Base: commit `d94d0ae1d`, 07/12/2026. Recorte: gerenciador legado, callable de mesclagem e núcleo compartilhado. Cenário sintético; não houve leitura nem alteração de torneio real.

## Intenção e estados distintos

Categorias usadas para inscrição, jogos e classificação devem conservar identidade e interpretação verificável. Mesclar duas categorias antes do sorteio, combinar seus elencos para jogos futuros e reclassificar resultados já publicados são operações esportivas diferentes. Se o produto permitir uma mudança retrospectiva, ela precisa de intenção explícita, consequências previstas e recibo; a presença de um botão de mesclar não aprova por si só esse efeito.

## Trilha observada

1. `js/views/tournaments-categories.js` oferece arrastar um cartão sobre outro para mesclar. O gerenciador bloqueia esse gesto e o botão de desfazer quando `_isCanonicalCategoryRoster(t)` é verdadeiro. `_confirmMergeCategories` pede confirmação do nome resultante; `_executeMerge` chama `mergeTournamentCategories` no servidor.
2. `functions-autodraw/index.js::mergeTournamentCategories` autentica a organização, relê o torneio na transação e exige que as duas categorias ainda existam. `_assertLegacyRosterMutationAllowed` bloqueia somente documentos com `canonicalRegistrationMigration.fingerprint`; esse handler não chama a guarda de primeiro sorteio. A porta tipada `functions/index.js::setTournamentCategoryDefinitions` tem outra guarda: `_categoryDefinitionsCanChange` e `_temPartesDeJogo` impedem a alteração depois de jogos. As duas operações têm alcance diferente.
3. O núcleo vendorizado `_categoryMutationsCore.merge` chama `_applyCategoryMerge`. Ele move categorias dos participantes, substitui `sourceCat` e `targetCat` em **todos** os jogos retornados por `_collectAllMatches`, inclusive jogos com vencedor, e troca também `t.standings[].category`. Registra `mergeHistory` para possível desmesclagem. Não distingue jogo futuro de resultado já publicado.
4. `_applyCategoryUnmerge` devolve participantes às categorias originais usando o mapa do histórico. Se a categoria mesclada tiver jogo concluído, `_categoryHasPlayedMatches` mantém o rótulo mesclado em `combinedCategories` e o jogo continua nessa categoria. Assim, desfazer não reconstitui o agrupamento histórico anterior: o elenco volta a A/B, enquanto o jogo anteriormente A permanece em AB.

## Prova dirigida

Executei o corpo real de `mergeTournamentCategories` com Firestore simulado e o núcleo real do cliente em VM, usando `combinedCategories:['A','B']`, duas pessoas com UIDs, um jogo `{id:'g1', category:'A', winner:'u1', score:'6-4'}` e uma linha de classificação em A. Sem marcador de migração canônica, a chamada retornou `changed:true` e chegou ao escritor substituído uma vez; antes da escrita, jogo e classificação já tinham categoria `AB`, preservando vencedor e placar. Depois executei o núcleo real de desmesclagem: o elenco voltou a A/B e `combinedCategories` passou a `AB,A,B`, mas o jogo continuou em AB.

Isso prova a mutação em memória e a ausência de guarda de sorteio nesse handler sob o envelope sintético; **não** prova que todas as partes físicas do torneio sejam gravadas corretamente, nem que a classificação final recalculada mude num caso real. O teste `tests/category-merge-entry-identity.test.js` passou com 6 asserções: cobre a chave das duplas e a ida/volta do elenco sem jogos. `tests/categorias-escrevem-no-fresco.test.js` passou, mas suas verificações são estruturais e não exercitam mesclagem após resultado. Nível **P** para núcleo e chegada à fronteira de escrita; **T** para persistência, publicação e leituras posteriores.

## Contrato a fechar

Definir separadamente: (a) mesclagem pré-sorteio de identidades e políticas por categoria; (b) combinação de categorias apenas para confrontos futuros; (c) correção retrospectiva autorizada dos fatos já publicados. A ficha/gerenciador deve mostrar qual delas está sendo feita e sua prévia. A porta de escrita precisa conferir jogos e partes físicas no documento fresco, como já faz a porta de definições tipadas, e devolver um recibo que identifique cada fato afetado. Para documentos históricos, não migrar por rótulo semelhante nem supor que `mergeHistory` reverte resultados: censar categorias, jogos, classificações, agenda, preços e inscrições antes de escolher uma migração. A prova de integração deve variar torneio sem sorteio, com jogo pendente, com placar, com fase posterior e com elenco canônico, incluindo desmesclagem.
