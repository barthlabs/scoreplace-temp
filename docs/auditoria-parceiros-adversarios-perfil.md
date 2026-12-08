# Parceiros e adversários na ficha de jogador

Base: checkout `19cdd43dc`, 08/12/2026. Recorte de `js/views/tournaments-analytics.js::_openPlayerProfile`, leitores de identidade dos lados do jogo e a lista de torneios elegíveis. Provas em VM com UIDs e jogos sintéticos. Não houve leitura de perfil ou torneio real nem renderização no navegador.

## Contrato observado

A ficha cria `shared.asPartner` ou `shared.asOpponent` para **cada torneio** em que os dois UIDs aparecem no elenco. A classificação ocorre antes de olhar os jogos: se os dois UIDs estão na mesma entrada de `t.participants`, o torneio inteiro vira “Parceiros”; em entradas distintas, vira “Adversários”. `_wdl` consulta os jogos só da lista de torneios já classificada e conta resultados apenas quando os lados do confronto confirmam a relação solicitada. Os números de torneios vêm da classificação do elenco; as vitórias/derrotas vêm dos lados dos jogos. São unidades de medida diferentes.

## Prova dirigida

Executei os helpers reais `_statsMatchSide`/`_statsWinnerSide` e o bloco de agrupamento de `_openPlayerProfile` em VM:

| Elenco e jogo sintéticos | Jogo comprovado por UID | Ficha calculada |
| --- | --- | --- |
| `u1` e `u2` em entradas individuais distintas; os dois no lado vencedor do mesmo jogo de duplas | Lado completo, vencedor `u1+u2` | **0** torneios como parceiros, **1** como adversários; `partnerStats` e `opponentStats` zerados. |
| `u1` e `u2` na mesma entrada do elenco; um contra o outro em jogo individual | Lados opostos | **1** torneio como parceiros, **0** como adversários; ambos os retrospectos zerados. |

O segundo cenário prova a dependência da representação do elenco; não afirma que um torneio real coloque dois atletas na mesma entrada antes de fazê-los adversários. O primeiro é compatível com formação variável de parceiros, mas tampouco mede incidência real. `tests/tournaments-analytics-uid-reader.test.js` e `tests/e18-identity-ui.test.js` passaram; cobrem outros aspectos de identidade e não esses dois agrupamentos.

## Regra de produto a reconstruir

“Jogamos juntos” e “jogamos um contra o outro” devem ser relações **por confronto concluído**, identificadas pelos UIDs nos lados. A ficha pode somar jogos e torneios distintos para cada relação, mas deve contar um torneio em ambas quando ambos os tipos de confronto ocorreram nele e deixar claro quando a dupla ainda não jogou. Entrada conjunta no elenco não prova parceria em todas as rodadas; entradas separadas não provam oposição. A relação deve ser reavaliada após correção de resultado, troca de parceiro, vínculo histórico e fusão de contas, respeitando a visibilidade do torneio e de estatísticas. Antes de mudar o leitor, testar duplas fixas, parceiros alternados, adversários em outra rodada, jogos sem UIDs completos e torneio com ambos os papéis.
