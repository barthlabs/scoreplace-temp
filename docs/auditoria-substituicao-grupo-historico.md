# Substituição canônica e identidade de grupo histórico

**Base:** leitura e execução sintética em 08/12/2026. Nenhuma transação Firestore, navegador ou torneio real. Esta auditoria examina `editCanonicalTournamentSlot` com `operation:'replace'`, não o W.O. ou a troca específica de grupo da Liga.

## Proteções implementadas

A callable exige organização, inscrição canônica, identidade e categoria estruturais, nome esperado e política de pontos `inherit` ou `reset`. O servidor recusa torneio `finished`, proposta de W.O. envolvendo a vaga, referência auxiliar incompatível, classificação individual ambígua e jogos com placar parcial. `_applyUniversalParticipantSlot` preserva jogos concluídos, troca a identidade em jogos futuros, grava inscrição anterior como retirada, registra evento de substituição e auditoria. Há testes existentes de jogos físicos publicados e emulador para cenários dirigidos. Isso é uma operação de substituição explícita, diferente de `deenrollParticipant` e `removeTournamentParticipant`.

## Fronteira ainda ambígua

O mesmo helper percorre todos os documentos `grupos` e os campos de raiz `groups`, `rounds`, `phaseRounds` e `rodadas` via `participant-slot-core.patchTree`. A mudança passada ao helper tem categoria e identidades, mas não delimita `phaseIndex` para a atualização dos membros do grupo. `patchTree` preserva jogo concluído e `classifCongelada`, enquanto substitui `playersUids`/`players` no objeto do grupo.

Com dois grupos sintéticos da mesma categoria, fase 0 encerrada e fase 1 futura, a substituição de `old` por `new` produziu:

| Fotografia | Grupo da fase 0 | Jogo concluído da fase 0 | Classificação congelada | Grupo/jogo da fase 1 |
| --- | --- | --- | --- | --- |
| UID após `patchTree` | `new` | `old` | `old` | `new` |

Portanto o núcleo pode propor uma fotografia na qual o grupo histórico lista a pessoa nova, mas seu jogo e classificação continuam atribuídos à anterior. A callable só prossegue se houver jogo atual ou futuro alterado; a sonda incluiu um jogo futuro. A leitura do handler mostra que ele também entrega grupos à mesma transformação, mas não prova que uma topologia real de armazenamento, a validação final e o commit aceitem exatamente essa fotografia.

## Projeção da classificação sem índice no grupo

`participant-slot-core.projectStandings` é usado em `bracket-logic` e `phases-engine` antes de calcular colocação. Ele deduz `phase` do primeiro jogo quando o grupo não tem `phaseIndex`, mas a guarda só compara `event.phaseIndex` com essa fase **se `group.phaseIndex` existir**. Executei o helper com evento de substituição `inherit` na fase 1 e grupo da fase 0, da mesma categoria, com jogo concluído:

| Grupo da fase 0 | UID do membro após projetar | UID no jogo concluído |
| --- | --- | --- |
| Sem `group.phaseIndex`, jogo com `phaseIndex:0` | `new` | `old` |
| Com `group.phaseIndex:0` | `old` | `old` |

Assim, mesmo quando o índice do jogo permite reconhecer a fase passada, a ausência do índice no objeto de grupo deixa o evento posterior alterar seus membros na cópia de cálculo. Não executei a classificação completa nem medi se algum grupo persistido real possui essa forma. A política `reset` usa a mesma guarda de fase; o efeito final em pontos exige prova separada no motor.

## Contrato a fechar

Definir se `playersUids` do grupo representa **composição histórica** ou **ocupação atual da vaga**. Se for histórico, não substituir fases concluídas; se for ocupação atual, manter uma composição versionada ou projeção explícita para que o leitor não atribua ao substituto jogos/colocação da pessoa anterior. A projeção deve resolver a fase efetiva do grupo/jogo e aplicá-la a todo evento, mesmo quando falta `group.phaseIndex`; se a identidade de fase for ambígua, deve recusar a atribuição em vez de aplicar a todas. A política `inherit`/`reset` deve determinar pontuação prospectiva sem reescrever quem disputou o jogo. Conferir também grupo da fase corrente com jogos mistos, grupos de outra categoria, dupla, W.O., reabertura e resultado corrigido. Testar a transação física e as telas de grupo/classificação em duas fases antes de declarar a substituição historicamente íntegra.

**Evidência P:** `patchTree` e `projectStandings` reais em memória e leitura do percurso da callable. **Pendente T:** escritor, emulador, dados históricos, classificação completa e interface.
