# Escolha incompatível convertida silenciosamente na configuração

Leitura e reprodução local em 07/12/2026. Esta auditoria examina a fronteira entre a **intenção escolhida pelo organizador** e a configuração efetivamente compilada, sem recorrer a nomes ou IDs de torneio.

## Caso dirigido

Parti de `FORMAT2.defaultConfig('Beach Tennis')`, mudei `grupos` para `2` e, separadamente, selecionei três modalidades de parceria. Para cada entrada, executei `format-intent-validation-core.validateNewFormatIntent` e `FORMAT2.compileToPhases` reais do núcleo carregado pelo servidor, sem Firestore.

| `fmt2.parceria` pedida com dois grupos | Validador | `fmt2.parceria` compilada/persistível |
| --- | --- | --- |
| `rei_rainha` | Aceita | `fixa` |
| `sorteio_rodada` | Aceita | `fixa` |
| `super_eight` | Aceita | `fixa` |
| `rotation_groups_8` | Aceita | `rotation_groups_8` |

Controle: com `grupos=1` e `rei_rainha`, a decisão é aceita e conservada. Isso mostra uma regra condicional, não uma falha geral da opção Rei/Rainha.

`js/views/format2.js::normalize` muda para `fixa` quando a disputa é em dupla, existem dois ou mais grupos e `parceria` não é uma variante de rodízio por grupos. `validateNewFormatIntent` valida `grupos` e `parceria` separadamente, mas não rejeita essa combinação. `functions-autodraw/tournament-create.js` valida a intenção crua, compila e grava `out.cfg`/`out.phases`. `updateTournamentConfiguration`, antes do sorteio, também valida e recompila a intenção recebida. A chamada transacional completa dessas duas portas **não foi executada** aqui.

Na ficha, `js/views/format2-ui.js::_f2Grupos` altera `S.cfg.grupos`, chama `_norm()` e redesenha os controles. Assim, mudar o número de grupos enquanto uma dessas parcerias está selecionada pode substituir a decisão em memória antes de Salvar. `_f2ClassificationStructure('rei_rainha')` faz a operação inversa explicitamente, forçando um grupo; essa escolha de interface não autoriza a porta de escrita a aceitar uma intenção incompatível e gravar outra sem recibo claro.

## Contrato de domínio

Quando duas escolhas não podem coexistir, a configuração precisa **explicar o vínculo e obter uma escolha coerente**. O servidor deve rejeitar a combinação declarada ou receber uma intenção explícita de conversão com antes/depois visíveis ao organizador. A resposta de criação/edição deve identificar a regra efetiva salva; abrir novamente a ficha não pode ser a primeira oportunidade de descobrir que a modalidade mudou. A política deve valer igualmente a dois torneios sintéticos com nomes/IDs diferentes e aos modelos editáveis.

Isso não significa permitir Rei/Rainha ou Super 8 com qualquer número de grupos. A restrição esportiva atual pode permanecer; a lacuna é a **conversão silenciosa** entre a escolha pedida e a salva.

## Prova e aceite

Nível **P** para validador e compilador em memória; **T** para a ligação às portas de criação/edição e ao evento do editor. `tests/format-intent-validation.test.js` passou, mas seus casos examinados não cobrem este par `grupos × parceria`.

1. Variar `grupos=1,2` e as parcerias aplicáveis na criação e edição antes do sorteio; as combinações recusadas retornam motivo específico sem gravar. As permitidas preservam a mesma intenção no `fmt2` compilado.
2. Ao alterar grupos na ficha, mostrar a incompatibilidade ou a conversão proposta antes de Salvar; conferir o recibo e a reabertura. Não trocar silenciosamente Rei/Rainha, sorteio por rodada ou Super 8 por dupla fixa.
3. Após sorteio, manter a regra de mutabilidade por fato produzido; não transformar a correção desse pré-sorteio em reconfiguração retroativa de jogos.
4. Copiar um modelo com a combinação válida e testar a criação de dois torneios sintéticos; nenhuma regra depende do evento que originou o modelo.
