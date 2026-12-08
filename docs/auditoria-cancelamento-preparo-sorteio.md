# Cancelamento da preparação do sorteio

**Base examinada:** `419e5342b` (08/12/2026). Esta passagem executou o corpo da callable com banco simulado; não executou Firestore real, navegador ou Rules.

## Contrato reconstruído

Cancelar uma preparação ainda sem chave deve descartar escolhas transitórias e devolver ao cliente o elenco fresco, sem regravar uma cópia antiga da aba. Uma chave materializada ou em revisão exige operação própria. O mesmo comando deve alcançar a coleção do torneio que o painel está preparando, inclusive um ensaio, se o painel de sorteio estiver disponível nele.

## Autoridade e prova

`_cancelDrawResolution` em `js/views/tournaments-draw-prep.js` chama `cancelDrawPreparation` apenas com `tournamentId`, aplica o torneio retornado e limpa o pacote local depois do recibo. A callable em `functions-autodraw/index.js` exige autenticação e administração, lê `_leTorneio` dentro de transação, recusa chave ou `pendingDraw`, restaura `status` quando havia suspensão/fecho para sorteio e chama `_clearDrawRuntimeFlags` antes de `_gravaTorneio`. Sem marcador de preparação no servidor, retorna `changed:false` com o estado fresco. O cliente não envia `participants` ou snapshot como autoridade.

`node tests/cancelar-preparo-sorteio-cf-only.test.js` passou 10 verificações estruturais e `node tests/cancelar-painel-nao-sobrescreve-placar.test.js` passou três. Uma execução dirigida do **corpo real** da callable em VM, com o `_clearDrawRuntimeFlags` real e leitura/gravação simuladas, deu:

| Estado sintético | Resultado no handler |
| --- | --- |
| Suspenso, `status:'closed'`, anterior `open`, dois inscritos no documento fresco | `changed:true`, `status:'open'`, os dois UIDs preservados, uma escrita simulada |
| `status:'closed'` sem preparação persistida | `changed:false`, status e elenco preservados, nenhuma escrita |
| Fecho temporário marcado por `_reopenIfDrawCancelled` | `changed:true`, `status:'open'`, uma escrita simulada |
| Chave existente | `failed-precondition`, nenhuma escrita |
| UID sem administração | `permission-denied`, nenhuma escrita |

## Divergência: ensaio em outra coleção

`drawRound` seleciona `sandboxes` para `sandbox:true` e ID `sb_*`; `js/firebase-db.js` também roteia esses IDs para `sandboxes`. Já `cancelDrawPreparation` fixa `db.collection('tournaments').doc(tId)`, sem ler `sandbox` ou inferir a coleção do ID. O painel chama a mesma função de cancelamento para qualquer `tId` e não inclui indicador de ensaio no payload. Com documento sintético somente em `sandboxes/sb_synthetic`, a execução do corpo real procurou `tournaments/sb_synthetic` e retornou `not-found`, antes da escrita. `setDrawPreparationSuspension` também fixa `tournaments`; sua consequência foi reproduzida depois na [auditoria da suspensão](auditoria-suspensao-inscricao-pre-sorteio.md).

Isso prova o roteamento errado nesse cenário simulado, não que um ensaio real chegou a exibir o painel ou que uma transação publicada falhou. A solução exige um contrato de coleção coerente entre preparar, suspender, cancelar e sortear, com teste de ambas as coleções e das guardas de autorização; não é uma regra por nome de torneio.
