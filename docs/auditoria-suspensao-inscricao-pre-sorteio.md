# Suspensão das inscrições durante o pré-sorteio

**Base examinada:** `71ac1cd2e` e continuação em `da4962258` (08/12/2026). Corpo da callable executado em VM com leitura/gravação simuladas; núcleos de inscrição, decisões e sorteio executados diretamente. Não houve navegador nem Firestore real.

## Contrato reconstruído

O painel pode suspender inscrições enquanto o organizador resolve o elenco. A suspensão é um estado operacional temporário do torneio, com retorno ao estado anterior mediante decisão ou cancelamento. Ela não pode descartar inscritos nem ser confundida com fechamento definitivo. A duração máxima e a recuperação de uma aba abandonada ainda não foram especificadas.

## Trilha atual

`showUnifiedResolutionPanel` em `js/views/tournaments-draw-prep.js` chama `_setDrawPreparationSuspension(tId,'suspend')` quando a fase de inscrição tratada pelo painel chega com `status !== 'closed'`; depois do recibo, reentra no diagnóstico. Quando não há pendência e `_suspendedByPanel` está ativo, chama `resume` antes de `generateDrawFunction`. A escolha de entrada tardia em `setLateDrawDecision` também restaura a suspensão. O cancelamento é uma porta separada, descrita em [auditoria do cancelamento](auditoria-cancelamento-preparo-sorteio.md).

`setDrawPreparationSuspension` em `functions-autodraw/index.js` lê o agregado fresco em transação, verifica administração, chave e revisão pendente. `suspend` guarda `_previousStatus`, define `status:'closed'` e `_suspendedByPanel:true`; `resume` restaura o status anterior e remove os marcadores. Repetir cada ação quando o estado já está alcançado devolve `changed:false` sem gravar. O núcleo `functions/enroll-core.js` confirma o efeito: no mesmo cenário sintético de fase eliminatória com `lateEnrollment:'standby'`, `enrollmentOpen` foi `true` com `status:'open'` e `false` com `status:'closed'`.

## Prova dirigida

`node tests/decisao-entrada-tardia-cf-only.test.js` passou nove verificações estruturais. Execução do **corpo real** de `setDrawPreparationSuspension`, com documento sintético em `tournaments/normal` contendo dois UIDs:

| Sequência | Resultado |
| --- | --- |
| `suspend` | `changed:true`, `closed`, anterior `open`, dois UIDs preservados, uma escrita simulada |
| repetir `suspend` | `changed:false`, nenhuma nova escrita |
| `resume` | `changed:true`, `open`, dois UIDs preservados, segunda escrita simulada |
| repetir `resume` | `changed:false`, nenhuma nova escrita |

Com documento somente em `sandboxes/sb_demo`, a mesma callable leu `tournaments/sb_demo`, retornou `not-found` e não escreveu. O cliente não envia parâmetro `sandbox`; o `drawRound` e `setTournamentEnrollmentStatus` já distinguem as coleções. A prova confirma a divergência de roteamento neste cenário, sem demonstrar que um painel de ensaio chegou a executar a chamada em aparelho.

## Lacunas de especificação e integração

O corpo da suspensão não grava prazo ou lease para o fechamento temporário. A busca de `_suspendedByPanel`/`_previousStatus` nos fontes próprios localizou as saídas por `resume`, `cancelDrawPreparation`, `setLateDrawDecision`, reabertura administrativa e sorteio; não localizou uma rotina agendada que expire a suspensão. `enrollmentOpen` lê `status`, sem interpretar o marcador ou o tempo decorrido. **Inferência limitada ao código:** depois de `suspend`, uma aba abandonada pode deixar inscrições fechadas até uma ação posterior. Uma reentrada no painel ou cancelamento fornece caminho manual; não foi provado que ele seja apresentado automaticamente ao abrir o app. O tempo aceitável e a recuperação desejada são decisões de produto abertas.

Controle de saída pelo sorteio: um agregado sintético com 19 avulsos, fase eliminatória, `lateEnrollment:'standby'`, `status:'closed'`, `_suspendedByPanel:true` e `_previousStatus:'open'` recebeu `{remainder:{mode:'standby',method:'last'}}`. `_applyDrawDecisions` sozinho removeu três para a espera, deixou `status:'closed'` e consumiu o marcador. O `drawInitial` completo, no mesmo cenário, gerou oito jogos, deixou oito duplas e três na espera, passou o status a `active` e fez `enrollmentOpen` mudar de `false` para `true`. Portanto, a remoção do marcador dentro da decisão **não prova** fechamento definitivo quando o sorteio completa. Esta é prova do núcleo em memória; falha ou abandono antes do commit continuam exigindo teste transacional e de interface.

Também faltam concorrência com novas inscrições, efeito de outras opções do painel e contrato uniforme de coleção para ensaios.
