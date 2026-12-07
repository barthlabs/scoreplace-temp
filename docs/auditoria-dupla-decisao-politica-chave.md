# Auditoria: duas decisões para a mesma chave

Base: commit `d84bd5ed0`, 07/12/2026. Escopo: eliminatória simples inicial com seis entradas individuais e política explícita. O caso é sintético; nenhum torneio real foi lido ou alterado.

## Intenção e contrato

O organizador configura a política da eliminatória na ficha única. `repescagem`, `bye` e `sobra_unica` são desenhos esportivos diferentes; a decisão deve chegar à fase que executa o sorteio e ser preservada depois dele. Uma contingência do elenco, como esperar inscrições ou abrir uma classificatória, deve ter efeito próprio e descrição distinta. Não se deve pedir novamente ao organizador uma decisão que a ficha já tomou.

## Trilha observada

1. `js/views/format2-ui.js` oferece as três políticas; `js/views/format2.js::compileToPhases` grava `politicaDaChave` no topo e na fase. `js/views/tournaments-draw.js::_buildPhase0Cfg` lê primeiro a fase.
2. `js/views/tournaments-draw-prep.js::_diagnoseAll` marca seis entradas como problema por não serem potência de dois. `js/views/tournaments-draw.js::generateDrawFunction` abre `showPowerOf2Panel` quando não há `p2Resolution`; `_autoResolvesPow2` retorna sempre `false`. O painel oferece `bye` e `playin` entre outras opções.
3. `_confirmP2Resolution` empacota a escolha; `js/views/draw-decisions.js::_applyP2Resolution` grava `p2Resolution` e `p2TargetCount`. Ela não altera `politicaDaChave`.
4. `functions-autodraw/draw-core.js::drawInitial` usa `_buildPhase0Cfg` e `js/views/phases-engine.js::_genElimFromChaves`. Este último envia `politicaDaChave` ao adapter e **ignora `bracketResolution`**. Portanto a escolha `bye`/`playin` do painel não seleciona o desenho da eliminatória simples. O recibo ainda retém o `p2Resolution` escolhido, e a tela o apresenta como resolução alcançada.

## Prova dirigida

Executei o núcleo real `drawInitial` de `functions-autodraw/draw-core.js` em Node, com seis entradas sintéticas, `idStamp:123` e `decisions.p2.option` variando entre `bye` e `playin`. Mantive a mesma configuração de fase em cada par:

| `politicaDaChave` | Escolha no painel | `p2Resolution` gravado | Jogos materializados | Jogos reais na rodada 1 |
| --- | --- | --- | ---: | ---: |
| `bye` | `bye` | `bye` | 6 | 2 |
| `bye` | `playin` | `playin` | 6 | 2 |
| `repescagem` | `bye` | `bye` | 7 | 3 |
| `repescagem` | `playin` | `playin` | 7 | 3 |

Também executei `_diagnoseAll` e `_applyP2Resolution` do cliente em memória: seis inscrições geram `hasIssues:true`; `bye` marca alvo 8, `playin` marca alvo 4, enquanto a política no topo e na fase permanece a mesma. A comparação confirma o mesmo **desenho** por política; não afirma igualdade de IDs, ordem aleatória ou todos os campos de cada jogo. A transação Firestore, a UI no navegador e fases posteriores não foram exercitadas.

## Divergência e decisão de produto

O fluxo atual pede duas escolhas que parecem resolver o mesmo problema. Para `bye` e `playin`, a segunda escolha altera metadados e texto, mas não o desenho da chave inicial. Os comentários que dizem que `bracketResolution` é automático ou que o painel escolhe a chave não descrevem conjuntamente o comportamento executado. O teste `tests/politica-chave-exige-escolha.test.js` garante que o gate sempre peça escolha; ele não valida o efeito dela contra a política já configurada. `tests/politica-da-chave-e-escolha-do-organizador.test.js` prova a cadeia da ficha, sem cruzá-la com o painel.

O contrato alvo é uma única decisão esportiva de política, persistida na ficha, com validação do elenco antes do sorteio. A interface deve pedir apenas uma contingência ainda não definida, como tratar entradas incompletas, e explicitar seu efeito. Antes de mudar o produto, fechar a semântica de `p2Resolution` nos caminhos de inscrição tardia, classificatória transitória, dupla eliminatória e documentos históricos; remover um campo só porque é inerte neste cenário pode mudar outros. A prova de regressão deve variar a política e a contingência separadamente, no servidor e na interface, e comparar os jogos e o recibo.
