# Encerramento de contrato antigo com jogo pendente

Base: commit `8723ceaf6`, 08/12/2026. Passagem pela confirmação no cliente e pelo corpo de `finishTournament` com torneios sintéticos. Não houve Firestore, torneio real, navegador ou alteração do produto.

## Trilha observada

`js/views/tournaments-draw-prep.js::finishTournament` conta jogos sem vencedor e, se houver, mostra a confirmação **“Deseja encerrar o torneio mesmo assim? Os resultados pendentes ficarão sem registro.”** Confirmar chama `_finishTournamentCF`; o cliente não bloqueia a intenção. A presença desse aviso não define o efeito esportivo do fechamento.

Em `functions-autodraw/index.js::finishTournament`, a autorização e a leitura transacional valem para qualquer torneio. A resolução de desempate, classificação e títulos, porém, está sob `if (t.rulesContractVersion >= 2)`. Depois desse bloco, a Function grava `status:'finished'` e `finishedAt` sem outra checagem de partidas ou fase. Para contrato antigo ou campo ausente, um estado de fechamento administrativo percorre a mesma porta e recebe o mesmo `status` usado para finalização esportiva oficial.

## Prova dirigida

Executei o corpo real da callable em VM, substituindo apenas leitura/transação e gravador por dublês, com torneio sintético `in_progress`, uma partida `A × B` sem vencedor e organizador autorizado:

| `rulesContractVersion` | Resposta observada | Estado entregue ao gravador simulado |
| --- | --- | --- |
| `1` | `ok:true`, `changed:true` | `finished`, `finishedAt` preenchido, jogo ainda sem vencedor, sem `titleAwards` novo |
| `2` | erro `failed-precondition` | nenhuma escrita, `in_progress` |

Na linha da versão 2, o resolvedor de títulos foi dublado para devolver `phase-incomplete`; a prova confirma que a Function respeita a recusa desse ramo, mas não revalida o resolvedor esportivo real. O teste existente `tests/encerrar-torneio-cf-only.test.js` passou e confirma transação, autorização e títulos do contrato novo; não testa jogo pendente no contrato antigo. O botão de encerrar também depende de estado e formato no detalhe; não foi renderizado nesta sonda.

## Contrato alvo verificável

1. **Encerramento oficial** e **interrupção administrativa com pendências** precisam ter significados e efeitos distinguíveis. Se o organizador puder fechar sem resultados, o sistema deve preservar e exibir que classificação/títulos não foram concluídos; `finished` e `finishedAt` sozinhos não certificam campeão.
2. A elegibilidade do comando deve depender de fatos esportivos e de uma política explícita, não de uma versão antiga da implementação. Documentos históricos exigem migração ou compatibilidade declarada antes de mudar seu comportamento. A UI apresenta a consequência real de confirmar, incluindo ausência de título, avisos e possibilidade de reabrir/revisar.
3. Regressão: versão ausente, 1 e 2; jogo pendente, rodada planejada não gerada, desempate, título pronto, abandono automático e correção posterior. Testar título, status, `finishedAt`, outbox e leitores públicos no emulador, com dois IDs sintéticos.

Nível **P** para o corpo da callable até a fronteira de escrita com cenário sintético. Nível **T** para a confirmação do cliente e o resolvedor real de títulos. Não há prova integrada ou incidência medida em torneios existentes.
