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

## Alcance e contrato

Nível **P**: `FORMAT2.compileToPhases` → envelope sem `fmt2` → `FORMAT2.configFromTournament` → nova compilação, com funções reais em memória. Nível **T** para DOM, clique Salvar, validação/recusa na Function, transação, dados históricos e modelos. O servidor tem guardas para configuração estrutural após sorteio; esta prova não demonstra que aceitaria a mudança em um torneio já sorteado. Os testes `format2-legacy-config.test.js` e `template-fmt2-canonical.test.js` passaram, mas seus casos não cobrem esse envelope com duas linhas e pontuação própria.

1. Inventariar documentos sem `fmt2` e as formas efetivamente salvas de suas fases antes de migrar ou remover a ponte. Não inferir ocorrência real a partir do envelope sintético.
2. Recuperar cada decisão da fonte persistida com semântica demonstrável. Para vagas distribuídas entre linhas, usar o total da origem ou as faixas completas, com validação de consistência; nunca tratar `mapping[0].rankTo` como total sem provar que só existe uma faixa.
3. Quando a ponte não puder reconstruir uma decisão sem ambiguidade, a edição deve expor a incerteza e exigir resolução explícita antes de substituir fases. A primeira abertura ou um salvamento de outro campo não pode converter regras esportivas silenciosamente.
4. Provar ida e volta no editor e nas duas portas de escrita com documentos sintéticos sem `fmt2`: uma e várias linhas, pontuação herdada/própria, prazos, série final e estado antes/depois do sorteio. Conferir o recibo e reabrir; comparar jogos futuros e regras efetivas, não só objetos de configuração.
