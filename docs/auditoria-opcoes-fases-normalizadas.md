# Opções de fase convertidas durante a configuração

Leitura e reprodução em memória em 07/12/2026. A configuração é uma intenção do organizador; `FORMAT2.normalize`/`compileToPhases` não devem alterar uma escolha esportiva incompatível sem uma decisão visível. Esta auditoria continua a [auditoria de grupos e parceria](auditoria-escolha-incompativel-normalizada.md), sem definir a ordem visual da ficha.

## Matriz reproduzida

Parti de `FORMAT2.defaultConfig('Beach Tennis')`, alterei apenas os campos indicados e passei cada objeto pelo `format-intent-validation-core.validateNewFormatIntent` e pelo `FORMAT2.compileToPhases` carregados pelo núcleo do servidor, sem Firestore. Todas as quatro intenções foram aceitas pelo validador.

| Intenção enviada | Resultado compilado | Regra observada |
| --- | --- | --- |
| `classifAtiva=false`, `eliminatoria.ativa=false` | Classificatória desligada; eliminatória ligada; somente fase `elimination` | `normalize` exige ao menos uma fase, mas escolhe qual por conta própria. |
| `parceria='super_eight'`, classificatória e eliminatória ligadas | `eliminatoria.ativa=false`; somente fase `classification` | A variante literal `super_eight` desliga a eliminatória. |
| `eliminatoria.dupla=true`, `eliminatoria.linhas=3` | `linhas=1`; fases classificatória e eliminatória | Dupla eliminação força uma linha. |
| `grupos=2`, `parceria='fixa'`, `rodadas.turnos='ida_volta'` | `turnos='ida'`; fases classificatória e eliminatória | Mais de um grupo força turno único. |

Controle importante: `parceria='rotation_groups_8'` com eliminatória ligada conserva as duas fases e compila a classificatória com `partnerRotation:'unique_8'`. Portanto, esta prova **não** diz que uma classificatória de rodízio de oito pessoas seguida de eliminatória seja impossível. Ela diz que a variante técnica literal `super_eight` é convertida para classificatória isolada. O proprietário descreveu Super 8 seguido de eliminatória como requisito de produto; ainda falta decidir qual variante técnica expressa fielmente esse caso e se a opção literal deve admitir a sequência ou apresentar sua restrição.

`js/views/format2.js::normalize` contém as quatro conversões. `functions-autodraw/format-intent-validation-core.js` valida as opções individuais, mas não recusou essas combinações no ensaio. A criação valida a intenção recebida e depois compila a configuração que será persistida; a edição anterior ao sorteio também recompila. Esta reprodução **não executou** transações de criação/edição, navegador, reabertura da ficha ou modelos.

Na interface, `js/views/format2-ui.js::_f2Elim` atribui o estado do controle, chama `_norm()` e redesenha. Assim, com a variante literal `super_eight` selecionada, ligar a eliminatória volta a desligá-la na configuração local; a geometria e a mensagem efetivamente vistas pelo organizador ainda precisam ser verificadas no navegador. `_f2ClassifAtiva` já bloqueia o desligamento da única fase ativa no seu próprio handler, mas a porta de escrita continua aceitando o par cru desligado e escolhendo uma fase na normalização.

## Contrato a fechar

1. Para cada combinação entre fases, formação de parceria, grupos e política da chave, declarar se ela é permitida, incompatível ou requer outra representação. Uma incompatibilidade deve retornar motivo específico antes da gravação; uma conversão só pode ocorrer após escolha explícita com antes/depois visíveis.
2. A configuração aceita deve conservar a decisão no `fmt2` compilado e nas `phases[]` efetivas. O recibo da criação/edição e a ficha reaberta devem mostrar a mesma escolha. Uma fase obrigatória não deve ser selecionada silenciosamente quando ambas foram desligadas.
3. Testar pares condicionais no validador, no compilador, nos dois comandos da ficha e na criação/edição do servidor. Incluir `super_eight` e `rotation_groups_8` separadamente; não usar nomes nem IDs de torneio como chave de comportamento.
4. Definir com o proprietário a política das linhas na dupla eliminação e dos turnos com grupos antes de mudar o motor. O código atual impõe limites; esta auditoria não demonstra que aceitar as combinações hoje rejeitadas seja esportivamente ou operacionalmente correto.

Nível de prova **P** para a diferença entre validador e compilador em memória; **T** para interface, transação, recibo e modelos. `tests/format-intent-validation.test.js` passa, mas não cobre essas quatro combinações.
