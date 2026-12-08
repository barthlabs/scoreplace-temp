# Leitura, descoberta e visibilidade do torneio

Base: commit `616b6a4bd`, 07/12/2026. Esta passagem separa o que aparece em listas, o que abre por link/ID e o que cada recurso entrega. Não define ainda um novo desenho de controles na ficha. Nenhum torneio real foi consultado.

## Matriz observada

| Configuração ou recurso | Leitura direta pelas Rules | Descoberta e limite |
| --- | --- | --- |
| Geral (`isPublic:true`) | Raiz, resumo e partes que herdam `canReadTournamentData` podem ser lidos sem login, salvo recursos com Rule própria. | Consultas públicas filtram `isPublic:true`. O editor oferece “Geral”. |
| Inscritos (`membersOnly:true`) | Criador/coorganizador por UID, inscrito em `memberUids` e árbitro confirmado podem ler. Outros, mesmo autenticados, não. | Resumo projeta `memberUids` para membros e organização. O editor oferece “Inscritos”. |
| Organização e árbitros (`organizerOnly:true`) | Criador/coorganizador por UID e árbitro confirmado podem ler. Inscrito sem outro papel não pode. | Resumo reduz `memberUids` à organização; `persist-core` tem exceção semelhante. O editor oferece “Organização e árbitros”. |
| Documento histórico sem os três marcadores ativos (`isPublic:false`, `membersOnly:false/ausente`, `organizerOnly:false/ausente`) | `canReadTournamentData` deixa **qualquer conta autenticada** abrir raiz e recursos que herdam sua regra, se souber o ID. Sem login, falha. | `allow list` não concede uma consulta geral de privados; a vitrine filtra públicos. Isto é acesso por link com login, não acesso restrito ao elenco. A criação nova exige exatamente um modo quando os marcadores novos estão presentes; a edição trata o estado antigo como “Inscritos” no seletor. |
| Teste e sandbox | Modo de teste exige organização ou preview explícito; sandbox tem restrição própria por `memberUids`. | São exceções do contrato de publicação, não um quarto modo normal de visibilidade. |

`firestore.rules::canReadTournamentData` governa `get` da raiz e resumo e a leitura de `matches`, `inscritos`, `history`, `opponentHistory`, `grupos`, presença dividida, W.O., `courtState` e outros recursos. Por isso a semântica do documento principal se propaga a dados mais detalhados; “fora da vitrine” não os oculta do usuário autenticado com ID. As Rules de `registrations`, `operationReceipts`, `operationControl`, revisões do regulamento e outros dados internos são mais restritivas; `paymentSecrets` permite leitura individual do titular e listagem da organização. Um rótulo único de privacidade não substitui a matriz por recurso.

A [auditoria do acesso à espera canônica](auditoria-acesso-espera-canonica.md) encontrou uma diferença entre raiz e callable: `memberUids` inclui uma pessoa em espera no modo `membersOnly`, mas `getCanonicalTournamentRoster` só reconhece `confirmed` em `belongsToRoster` e recusou essa pessoa com `permission-denied` em ensaio sintético. No modo histórico `isPublic:false` sem flags, as Rules permitem leitura da raiz por qualquer conta autenticada com ID, mas a mesma callable também recusou a pessoa em espera. A política alvo precisa explicitar a consulta do próprio status sem abrir a espera de terceiros.

## Contrato alvo verificável

1. A ficha declara separadamente **descoberta**, **abertura por link** e **acesso a dados internos**. Para cada modo, a interface deve dizer exatamente quem lê a ficha, elenco, jogos, histórico e recursos individuais. O nome de torneio não escolhe exceção.
2. Um modo novo ou mudança de modo altera raiz, resumo, índices de membros/árbitros, notificações e partes físicas de maneira coerente. A Rule da fonte é o limite real; esconder card ou botão não restringe leitura direta.
3. Um estado histórico sem modo explícito precisa de política de migração decidida pelo proprietário. Antes de classificá-lo como “Inscritos” ou “Organização” para o usuário, medir quais documentos existem e quais links/convites dependem do acesso autenticado por ID. A edição não pode mudar o público efetivo silenciosamente.
4. Dados financeiros, identidade, recibos, contatos e logs operacionais têm regras próprias por necessidade. `get`, `list` e consultas por índice devem ser testados separadamente com visitante, estranho autenticado, inscrito, árbitro convidado/confirmado, coorganizador e criador.
5. Qualquer promessa de confidencialidade requer teste das Rules no emulador e inspeção do documento entregue, inclusive subcoleções e resumo. Um teste de UI ou filtro de lista prova apenas apresentação.

## Divergência de linguagem e lacunas

- O cartão em `js/views/tournaments.js` chama qualquer `isPublic:false` de **“Privado”**. Isso inclui os dois modos restritos explícitos e o modo histórico aberto a qualquer conta autenticada por ID. O rótulo não comunica a diferença de acesso. A ficha atual oferece três escolhas claras; a apresentação do card ainda reduz as três situações a um booleano.
- `openEditTournamentModal` projeta um torneio histórico `isPublic:false` sem flags para “Inscritos”. Se o organizador salvar esse modo, o conjunto de leitores passa de todos os autenticados para elenco/organização/árbitros. A validação do servidor exige um modo explícito quando as flags chegam. Esta passagem não demonstrou se o formulário efetivamente salva o campo em todos os percursos nem quantos torneios históricos estão nesse estado; o risco de alteração silenciosa precisa de teste de round trip com fixture legada.
- O teste de Rules `tests/rules/tournament-visibility.mjs` espera expressamente que um estranho autenticado leia `tournaments/private/matches/m1` no caso histórico, e cobre `get`/`list` dos modos novos. Foi lido, mas não executado nesta passagem: o ambiente já falhou ao abrir portas locais do emulador (`listen EPERM`). As conclusões sobre Rule vêm da condição vigente inspecionada, não de uma execução atual do Firestore.
- `organizerOnly` também silencia notificações de liberação e restringe `memberUids`. A transição para fora desse modo gera aviso no servidor. É necessário auditar se todos os consumidores de resumo, inscrições e links observam a mudança antes de apresentar a visibilidade como uma única decisão já plenamente reconciliada.
- A [auditoria do comprovante de inscrição](auditoria-comprovante-torneio-organizacao.md) mostra que `memberUids` também governa o upload financeiro. Os núcleos aceitaram inscrição paga pendente com `organizerOnly:true`, mas a projeção de membros omitiu o devedor e a Rule exige sua presença. Decidir elegibilidade de inscrição e autoridade de comprovante separadamente da visibilidade do torneio.

## Evidência desta passagem

Lidos `firestore.rules::canReadTournamentData`, regras de raiz, resumo e subcoleções, `functions-autodraw/tournament-create.js`, `functions-autodraw/index.js::updateTournamentConfiguration`, `tournament-summary-core.js`, `js/views/create-tournament.js`, `js/views/tournaments.js`, `js/firebase-db.js`, `js/views/persist-core.js` e `tests/rules/tournament-visibility.mjs`. Passaram `tests/visibilidade-explicita-no-form.test.js` (7), `tests/test-mode-tournament.test.js` e `tests/resumo-do-torneio.test.js` (27). Estes testes não reexecutaram a Rule no emulador nem provaram o round trip de um documento histórico.
