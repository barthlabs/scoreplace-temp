# Procedência do import LetzPlay: extensão, conta e acervo compartilhado

Leitura do commit `efd5defd5` em 07/12/2026. A extensão é uma forma de coletar histórico externo; não torna um resultado oficial do Scoreplace. Esta auditoria acompanha a entrada do autoimport até o documento pessoal e a escrita derivada no acervo compartilhado. Não acessa conta real, LetzPlay, navegador com extensão nem Firestore em produção.

## Cadeia e autoridades observadas

| Fronteira | Código e comportamento | O que a prova alcança |
| --- | --- | --- |
| Extensão → página | `extension/content.js` envia `{__sp_lp:'import', letzplayImport, allGames}` por `window.postMessage`. `js/views/letzplay-bridge.js` aceita `e.source===window`, formato superficial, login aparente e igualdade de `handle` se já houver um no perfil. | `e.source===window` também vale para script da própria página. O próprio código registra que isso não autentica a extensão. |
| Página → documento pessoal | `FirestoreDB.saveOwnLetzplayImport` chama `functions/index.js::saveOwnLetzplayImport`. A Function exige Auth, normaliza tamanho e forma, fixa `users/{uid}/letzplay/import` pelo UID autenticado, compara o @ com o perfil salvo e grava em transação. Ela define `importedAt` e `importedVia:'self'`. | Protege o destino e a atribuição de organizador. Não confere que conteúdo, versão da extensão ou número declarado de jogos vieram de uma leitura real do LetzPlay. |
| Documento pessoal → acervo canônico externo | Depois do sucesso da Function, `letzplay-bridge.js` chama `_lzHistoryWrite(saved, handle, allGames)` sem esperar seu resultado antes de responder `import-result:ok`. `letzplay-history-write.js` deriva `letzplayTournaments/{compId}` e `matches/{gid}` e grava lotes diretamente pelo cliente. | O `ok` informa sucesso do documento pessoal. Falha da escrita compartilhada é registrada como best effort e não muda a resposta. `firestore.rules` permite criar/atualizar esses documentos a qualquer autenticado que use apenas as chaves permitidas. |

O núcleo servidor `normalizeOwnImport` elimina `importedAt`, `importedVia`, `importedByName` e `importedTournamentName`, mas preserva campos declarados como `gamesTotal` e `extVersion`. `gameCount` usa o maior entre `gamesTotal` e `games.length`. A guarda contra regressão de contagem é, portanto, uma comparação entre declarações recebidas, não prova de que todos os jogos foram coletados.

## Contraexemplos sintéticos

1. Executei o `letzplay-bridge.js` real em VM com perfil sintético autenticado, @ coincidente e um evento `message` cujo `source` era a própria janela. Sem executar `extension/content.js`, a mensagem fez **uma chamada** a `saveOwnLetzplayImport` e recebeu `import-result:ok` do stub de gravação. Isto prova a aceitação da mensagem pela página; não executa a Function nem prova gravação no banco.
2. Executei `functions/letzplay-write-core.js::normalizeOwnImport` com `games:[]`, `gamesTotal:9999` e `extVersion:'declarada'`. O núcleo aceitou o objeto e `gameCount` devolveu **9999**. Isto prova que o número e a versão são declarações do payload. Não prova que a Function aceitaria esse import sobre qualquer perfil existente: ela ainda aplica o vínculo de @ e a transação.
3. A Rule de `letzplayTournaments` e de seus `matches` exige Auth e whitelist de chaves, mas não confere vínculo entre `request.auth.uid`, `seenFrom`, jogadores, competição ou origem do dado. Esta é uma constatação de leitura da Rule; falta executá-la no emulador com um escritor autenticado sintético antes de afirmar um resultado de banco.

`functions/test-letzplay-write-core.js` passou com 7 verificações e `tests/import-do-letzplay-sai-do-perfil.test.js` com 20. Eles cobrem normalização, destino e retirada do import pessoal do perfil; não cobrem autoria da mensagem nem autoridade do acervo compartilhado.

## Contrato a fechar

1. Decidir se o histórico externo é **declaração do usuário**, **contribuição comunitária** ou **dado verificado**. A interface, os relatórios e qualquer elegibilidade devem rotular a confiança real; a whitelist de campos e o @ do perfil não comprovam origem.
2. Definir a porta de coleta e prova de procedência para a extensão, com compatibilidade de versões antigas. Não tratar `postMessage`, `e.source===window`, `extVersion` enviado pelo cliente ou um segredo exposto na página como autenticação suficiente por si.
3. Definir uma autoridade de escrita para o acervo compartilhado, incluindo revisão de conflito entre perspectivas, correção e versão. A declaração pessoal não deve ganhar autoridade sobre a partida de terceiros por mera cópia para um caminho comum.
4. Separar recibos: import pessoal salvo, acervo compartilhado reconciliado e histórico completo efetivamente disponível. Reenvio, falha parcial e reimportação não devem apresentar o primeiro como prova dos demais.

Esta passagem registra contratos e lacunas; não altera a extensão, a Function, as Rules nem dados externos.
