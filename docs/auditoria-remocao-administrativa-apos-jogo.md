# Remoção administrativa após jogo publicado

**Base:** leitura e execução sintética em 08/12/2026. Nenhum torneio real, Firestore ou navegador foi alterado. Este caminho é distinto da autodesinscrição e da decisão coletiva entre fases.

## Trilha executável

O card de inscritos encaminha a remoção por UID/ID manual. Na configuração canônica, `removeParticipantFunction` chama `deenrollParticipant`; vale a [divergência canônica após sorteio](auditoria-desinscricao-apos-sorteio-canonico.md). No legado, chama `removeTournamentParticipant`. Esta callable exige organizador, relê o torneio em transação, recusa apenas o elenco já migrado, aplica `_applyOrganizerParticipantRemoval` e passa o objeto a `_gravaTorneio`. Não consulta colocação em grupos/jogos nem `status` antes de remover.

O núcleo remove a entrada individual ou substitui a dupla pelo parceiro solo e limpa mapas da pessoa. O reconciliador chamado durante `_gravaTorneio` remove cópias de listas de espera já alocadas; não reintegra pessoas ao elenco a partir de jogos publicados. A Function prepara `participant_removed` para a pessoa removida, se há UID. A interface esconde alguns botões de remoção quando `drawDone`, mas esta restrição visual não é precondição da callable; há também um botão no cartão alternativo condicionado apenas a `isOrg`.

## Prova e limite

Executei o mesmo `_applyOrganizerParticipantRemoval` que a Function carrega: `js/views/tournaments.js` e `functions-autodraw/vendor/tournaments.js` são idênticos byte a byte. Num torneio sintético `finished`, com dois inscritos e final concluída referenciando `u1`, remover `u1` devolveu sucesso; o elenco ficou apenas com `u2`, enquanto a final permaneceu `finished` e `team1Uids` continuou contendo `u1`. O mapa `checkedIn` da pessoa foi limpo. Esta é prova do núcleo e da trilha estática do handler; `_gravaTorneio` e a transação completa não foram executados nessa sonda.

## Contrato alvo

1. Remoção administrativa precisa ser uma operação distinta de marcar inatividade, W.O. e corrigir retrospectivamente inscrição. Se a pessoa já ocupa jogo ou grupo, o servidor deve preservar sua identidade histórica e decidir separadamente elegibilidade futura e vaga, ou exigir operação explícita de correção com revisão de jogos, classificação e títulos.
2. A precondição deve usar a fotografia fresca no servidor e valer para os ramos legado e canônico. Ocultar o botão não protege chamadas antigas, diretas ou concorrentes. A escolha deve produzir recibo que diga se retirou antes da alocação, desativou depois dela ou recusou a correção.
3. Regressão: solo/dupla, espera/pré-sorteio/grupo/jogo, jogo pendente/concluído, organizador/outro usuário, legado/canônico e repetição. Verificar elenco, parceiro, fila, presença, fato esportivo, cobrança, aviso e leitura após transação no emulador.

**Evidência P:** núcleo real em memória, paridade byte a byte do vendor e leitura das guardas da callable. **Pendente T:** `_gravaTorneio`/Firestore, efeito visual e casos históricos.
