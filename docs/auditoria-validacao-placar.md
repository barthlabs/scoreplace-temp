# Validação do placar no servidor: auditoria de fronteira

Leitura e reprodução em memória sobre o commit `1eafac963`, em 07/12/2026. O cenário é sintético; nenhuma conta, partida ou torneio real foi acessado. A Function `applyMatchResult` passa o payload a `result-core.js::applyResult`, que usa a cópia vendorizada de `js/views/bracket-ui.js::_applyResultToTournament`. A prova abaixo exerce esse núcleo, não o transporte Firebase nem a transação completa.

## Matriz das entradas examinadas

| Entrada | Verificação no núcleo servidor | Resultado da reprodução | Estado frente ao contrato |
| --- | --- | --- | --- |
| Placar de um set com `customRulesVersion:1` | `_applyResultToTournament` chama `_validateCustomSetScore` antes de mutar. | `65×1` é recusado pela regra customizada. | Há validação da forma do set nessa versão. |
| Placar de um set legado (`customRulesVersion` ausente) | A função não chama `_validateNormalSetScore`, embora a tela o chame antes de enviar. | `65×1` com regra de seis games foi aceito como `applied`, vencedor A. | Divergência de autoridade: a tela atual filtra, mas um cliente velho/adulterado pode enviar o payload à Function. |
| Final GSM customizada | Cada set passa por `_validateCustomSetScore`, mas `setsWonP1/setsWonP2` do payload não são derivados novamente dos sets. | Set válido `5×3` com contadores `0×1` foi aceito; vencedor B. | Divergência: resultado oficial contradiz os próprios sets, apesar da validação individual. |
| Proposta de participante e aprovação | `result-core.js` copia `payload.pending`; `_applyApprovedResult` usa `scoreP1/scoreP2`, `sets` e `winner` da proposta fresca, sem aplicar novamente o validador de set. | Proposta `65×1` seguida de aprovação do adversário produziu `applied` e vencedor A. | Divergência: consenso entre pessoas não substitui validação da regra esportiva. |

## Fonte e alcance da conclusão

- `js/views/bracket-ui.js::_saveResultInline` chama `_validateNormalSetScore` para entrada manual. `_applyResultToTournament`, executada também na Function por `functions-autodraw/draw-core.js`, valida apenas os sets customizados antes de aplicar o resultado. O ramo `gsmFinal` confia em `setsWonP1/setsWonP2` para carimbar vencedor; o ramo simples usa diretamente `s1/s2`.
- `functions-autodraw/result-core.js::applyResult` autoriza por UID e fase. A proposta `pending` pode carregar campos de placar do payload; `approve-pending` relê a proposta, mas `window._applyApprovedResult` copia seus dados sem revalidá-los.
- `tests/custom-scoring-result-boundary.test.js` cobre várias regras customizadas e preservação legada; `tests/tiebreak-set-score.test.js` cobre o filtro da tela. Esses testes não demonstram que payload legado impossível ou contadores contraditórios sejam recusados pela Function. Os casos negativos desta auditoria foram executados em memória com `result-core.js::applyResult`; não confirmam permissões, integridade da transação ou visibilidade em produção.

## Contrato exigido para fechar a divergência

1. O servidor resolve a configuração efetiva da partida e reconstrói o resultado a partir de dados básicos aceitos. Set, tie-break, super tie-break, contagem de sets, empate permitido, vencedor e UID do vencedor devem ser coerentes entre si e com a fase.
2. A mesma validação vale para lançamento direto, final ao vivo, set em progresso, proposta, contraproposta e aprovação. Aprovação confirma a proposta válida; não legitima payload esportivamente impossível.
3. Payload inválido deve ser recusado antes de mutar o torneio, criar recibo de sucesso, avançar chave, atualizar classificação ou produzir aviso de resultado.
4. Regras históricas permanecem legíveis, mas entradas novas não recebem uma exceção geral por serem legadas. Se há resultados históricos incompatíveis com a regra nova, uma migração ou política de leitura precisa ser especificada separadamente.
5. A suíte precisa exercitar o núcleo e a callable com configuração por fase e torneio dividido; incluir ao menos `65×1` legado, set válido com vencedor invertido, proposta inválida aprovada, tie-break incoerente e sets parciais chegando fora de ordem.

Essa é uma divergência localizada da engenharia reversa, não uma autorização para escolher silenciosamente nova regra esportiva ou migrar jogos existentes.
