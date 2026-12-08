# Elegibilidade de desativados na fase seguinte

**Base examinada:** `3ae090c60` (08/12/2026). Motor da Function em memória, porta de disponibilidade e painel; sem commit Firestore, navegador ou dados de torneio real. Complementa a [decisão sobre o elenco](auditoria-inativos-wo-elenco-canonico.md).

## Contrato declarado e caminhos reais

O painel “Quem não entra no sorteio” afirma que **nenhuma** das pessoas listadas entra na eliminatória. “Manter nas listas” diz que elas seguem desativadas e, se reativarem depois, passam ao fim da espera. “Excluir” diz que as inscrições saem, mas jogos, W.O. e classificação histórica ficam. A decisão de produto anterior, registrada na versão 2.1.93, alcança tanto autodesativados quanto desativados por W.O.

`resolvePhaseInactives(keep)` só marca `_inactiveResolvedPhase`. No legado, `remove` tira entradas de `participants` e chama `_purgePersonFromMaps`, que limpa presença/ausência/VIP; não retira pessoas de `groups`, jogos ou classificação. `buildEntrantsByDest` e `_poolFromPrev` recebem colocações da fase anterior e não consultam `ligaActive`, o elenco atual ou `_inactiveResolvedPhase` para excluir essas pessoas. `materializeNextPhase` usa esses cortes para criar confrontos. A remoção canônica já é barrada antes dessa etapa, como descrito na auditoria anterior.

O toggle de disponibilidade só aparece quando `_faseCorrenteEhLiga` reconhece a fase atual como classificatória rotativa. `setLigaAvailability` aplica a mesma guarda com `allowsLigaAvailability` antes da escrita. Depois que `materializeNextPhase` leva `currentPhaseIndex` à eliminatória, a pessoa mantida não consegue usar essa porta para reativar-se, apesar da promessa genérica do painel. A regra de fase do toggle é intencional; a promessa do painel carece de condição explícita.

## Prova dirigida

Executei `standingsDaFaseAnterior` e `materializeNextPhase` do motor usado pela Function com três UIDs sintéticos. A venceu dois jogos, B venceu um, C nenhum; A então tem `ligaActive:false`, por decisão própria ou W.O. O corte configurado leva as duas primeiras pessoas para a eliminatória, com `fixedPairs:false`. Para `remove`, apliquei ao elenco o efeito que o handler legado executa antes da materialização, preservando os grupos e jogos históricos.

| Motivo de A | Escolha | Elenco após a escolha | Confronto materializado na fase 1 |
| --- | --- | --- | --- |
| Autodesativação | `keep` | A, B, C | A × B |
| Autodesativação | `remove` legado | B, C | A × B |
| W.O. | `keep` | A, B, C | A × B |
| W.O. | `remove` legado | B, C | A × B |

Nos quatro cenários o motor retornou `ok:true` e avançou o índice para 1. Para a fase eliminatória, `allowsLigaAvailability` retornou `false`. O cenário de `remove` reproduz o efeito de elenco/mapas do handler, mas não executa `_gravaTorneio` real; a prova mostra que o motor de classificação pode recriar um confronto com alguém ausente do elenco, não que essa escrita foi aceita no Firestore. Também não demonstra que toda configuração ou todo W.O. gerará esse resultado: o contraexemplo depende de pontos já acumulados e de um corte que os aproveita.

## Especificação a fechar

Separar **resultado histórico** de **elegibilidade futura**. A decisão “Manter” deve conservar inscrição, histórico e estado inativo sem permitir que o corte da fase seguinte selecione essa identidade; “Excluir” deve retirar a inscrição conforme o contrato canônico, igualmente sem selecioná-la. Pontos e W.O. anteriores continuam fatos, mas não constituem autorização para entrar num novo confronto. O corte precisa usar identidade estável, não nome, inclusive em dupla e homônimos.

Definir o destino de quem foi mantido depois que a fase seguinte começa: se há uma reativação permitida, para qual fase e fila ela vale, e em quais formatos. A tela não deve prometer reativação via toggle quando a fase seguinte a bloqueia. Provar com inscrição canônica, grupos e Rei/Rainha, várias categorias, classificação congelada, transição automática por categoria, correção de placar, transação e recibo antes de alterar a regra esportiva.
