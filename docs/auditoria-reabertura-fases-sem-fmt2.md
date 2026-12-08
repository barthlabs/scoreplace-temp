# Reabertura de fases salvas sem intenção `fmt2`

Prova dirigida em memória em 07/12/2026, sem dados de torneios reais. O contrato de produto exige que criar e editar usem a mesma ficha e que uma decisão persistida continue visível e efetiva ao reabrir. Documentos sem `fmt2` entram por uma ponte de reconstrução; essa ponte precisa declarar o que consegue recuperar antes de uma edição canônica.

## Caminho observado

`js/views/create-tournament.js::_f2MountInEditForm` usa `t.fmt2` quando existe. Sem ele, `js/views/format2-ui.js::_f2MountInForm` chama `FORMAT2.configFromTournament(t)`. A função primeiro projeta fases históricas e depois monta um `fmt2` a partir de alguns campos das fases/topo. `_f2GetConfig()` normaliza a configuração reconstruída e o salvamento volta a compilá-la em `phases[]`.

O teste sintético partiu do compilador real: classificatória seguida de eliminatória simples com **duas linhas**, duas vagas classificadas, nome “Finais”, formato próprio de dois sets com quatro games, término em 31/12/2027, um limite de rodada e série final de três partidas. Removi somente `fmt2` do envelope para exercitar a ponte de reabertura; mantive `topLevel` e `phases[]` compilados. Não se afirma que esse envelope existiu em produção.

| Decisão/fato na fase salva | Após `configFromTournament` e nova compilação |
| --- | --- |
| Duas linhas, origem com duas vagas (`qualifyTopN:2`) e destinos `upper`/`lower` | Uma linha, origem com uma vaga e destino `main` |
| Nome `Finais` | Nome `Eliminatória` |
| Pontuação própria da eliminatória | `scoring:null`, herança da pontuação inicial |
| Término e limite de rodada | Data/hora vazias e `roundBounds:[]` |
| Série final de três partidas | Série final de uma partida |

A perda de vagas tem uma causa específica: `configFromTournament` usa `elimination.source.mapping[0].rankTo` para preencher `cfg.classificados`. Em duas linhas, esse valor é o fim da **primeira faixa** (`1`); a origem da fase declara `qualifyTopN:2`. A função não reconstrói `eliminatoria.linhas` nem as escolhas de nome, pontuação, prazo e série acima a partir da fase. O resultado é uma divergência esportiva já no núcleo, antes de qualquer gravação.

## Fronteira de edição reproduzida

`_f2MountInEditForm` monta a ficha com essa reconstrução. O salvamento lê `_f2GetConfig`, compila fases e envia a intenção inteira; `AppStore.addTournament` remove apenas os campos iguais ao cache e passa o patch para `updateTournamentConfiguration`. No servidor, `fmt2` novo é validado. Sem jogos sorteados, o handler não compara o novo plano com a intenção original ausente ou com a equivalência esportiva das fases salvas.

Executei o corpo real do handler de `updateTournamentConfiguration` extraído pelo harness de `tests/format-intent-validation.test.js`, com Firestore simulado e o envelope acima. Enviei `name:'Depois'`, o `fmt2` reconstruído e suas fases/espelhos compilados, como no ramo amplo da ficha:

| Estado sintético | Resultado do handler |
| --- | --- |
| Antes do sorteio, sem jogos | `ok:true`, `changed:true`; o estado entregue ao escritor simulado tinha `fmt2.classificados=1`, `eliminatoria.linhas=1`, fase com destino único, sem pontuação própria. |
| Com um jogo já publicado | `failed-precondition`, campos recusados `fmt2, gruposClassified`; nenhuma escrita no harness. |

O primeiro resultado demonstra que a guarda pré-sorteio aceita a conversão no handler testado. Ele não prova que todos os campos de uma ficha real passariam por outros gates, nem que esse envelope exista em produção. O segundo demonstra a proteção estrutural pós-sorteio nesse mesmo harness, sem transformar a perda da reabertura numa regra aceitável.

## Alcance e contrato

Nível **P**: compilação → envelope sem `fmt2` → reconstrução → nova compilação; corpo do handler real com Firestore simulado antes/depois do sorteio. Nível **T** para DOM, clique Salvar, transação Firestore/emulador, dados históricos e modelos. Os testes `format2-legacy-translation.test.js`, `format2-legacy-config.test.js` e `template-fmt2-canonical.test.js` passaram, mas seus casos originais não cobrem esse envelope com duas linhas e pontuação própria. A reprodução dirigida foi uma injeção **somente em memória** no harness; nenhum teste ou código de produto foi alterado.

1. Inventariar documentos sem `fmt2` e as formas efetivamente salvas de suas fases antes de migrar ou remover a ponte. Não inferir ocorrência real a partir do envelope sintético.
2. Recuperar cada decisão da fonte persistida com semântica demonstrável. Para vagas distribuídas entre linhas, usar o total da origem ou as faixas completas, com validação de consistência; nunca tratar `mapping[0].rankTo` como total sem provar que só existe uma faixa.
3. Quando a ponte não puder reconstruir uma decisão sem ambiguidade, a edição deve expor a incerteza e exigir resolução explícita antes de substituir fases. A primeira abertura ou um salvamento de outro campo não pode converter regras esportivas silenciosamente.
4. Provar ida e volta no navegador e nas portas transacionais com documentos sintéticos sem `fmt2`: uma e várias linhas, pontuação herdada/própria, prazos, série final e estado antes/depois do sorteio. Conferir o recibo e reabrir; comparar jogos futuros e regras efetivas, não só objetos de configuração.
