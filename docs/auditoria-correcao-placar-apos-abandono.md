# Auditoria: correção de placar após encerramento por inatividade

Base: `630f1352b` (07/12/2026). Escopo: correção de resultado oficial em torneio que a varredura marcou como abandonado. Cenário sintético; nenhuma partida ou inscrição real foi lida ou alterada.

## Decisão e cadeia observada

A decisão registrada em `functions/abandon-core.js` e `tests/torneio-abandonado.test.js` é que, após o encerramento por inatividade, a ferramenta disponível à organização seja **Reabrir Torneio**, com novas datas. `js/views/tournaments.js` realmente exibe só esse botão para `status:'finished'` e `autoClosed:true`; `js/store.js::_isAutoClosed` exige ambos os campos.

O servidor tem outra porta que muda o estado esportivo. `functions-autodraw/index.js::applyMatchResult` chama `_aplicaPlacarNaTransacao` com o torneio fresco; esta chama `functions-autodraw/result-core.js::applyResult`. No núcleo, `reopen-result`, `reset-match` e `revert-wo` são processados **antes** da guarda `t.status === 'finished'` para lançamento comum. Para um jogo com resultado, `reopenMatch` muda `finished → active` e apaga `finishedAt`/títulos em contrato v2. Não apaga `autoClosed*` nem pede novas datas. O handler não introduz uma guarda de `autoClosed` antes dessa chamada no trecho examinado.

## Prova dirigida

Executei `result-core.applyResult` diretamente com torneio sintético `rulesContractVersion:2`, `status:'finished'`, `autoClosed:true`, `autoClosedAt:'2026-12-01T12:00:00Z'`, `startDate=endDate='2026-11-01'` e jogo `m1` vencido por Ana. Ator: UID da organização. Ação: `reopen-result`. Resultado: `{ok:true,outcome:'result-reopened'}`; o jogo perdeu o vencedor; o torneio ficou `status:'active'` **com** `autoClosed:true`, `autoClosedAt` e as datas vencidas. `_isAutoClosed` deixa de reconhecer essa combinação porque exige `finished`, e a tela deixa de impor o caminho de reabertura após ler o estado novo.

O nível **P** vale para o núcleo real em memória e o cenário acima; a trilha até a callable é **T**. Não executei a transação Firestore, a Rule, o navegador nem um caso com descendente jogado. A guarda de descendentes pode recusar outras partidas, mas não recusou este caso sem descendente.

## Contrato a fechar

1. O fechamento por inatividade precisa ser precondição autoritativa de **todas** as portas que modificam resultado, chave ou configuração. A correção pode ser legítima após reabrir; o servidor deve exigir a transição e suas datas, ou oferecer um comando único explicitamente aprovado que reconcilie os mesmos fatos.
2. Uma transição que retira `finished` deve reconciliar `autoClosed`, `autoClosedAt`, `autoCloseReason`, `autoCloseWarnedAt`, `autoCloseDueAt`, datas, títulos e avisos no mesmo contrato. O estado `active + autoClosed:true` não deve ser produzido por uma correção isolada.
3. Testar no emulador `autoClosed → reopen-result` em jogos sem e com descendentes, `autoClosed → reopenTournament → reopen-result` e `finished` oficial → correção. Conferir documento fresco, jogo físico, auditoria, recibo, resumo e ferramentas da UI; repetir com dois IDs sintéticos sem usar nome/ID como regra.
