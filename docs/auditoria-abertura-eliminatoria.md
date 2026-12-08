# Rodada de entrada na eliminatória: origem, formação e destino

Leitura do commit `37cd81668` em 07/12/2026, com entradas sintéticas. A rodada de entrada é uma decisão do organizador sobre quem disputa, como se formam confrontos e duplas, quem avança e em que posição entra na chave. O código possui uma variante de formação e uma preliminar técnica; elas não representam automaticamente toda essa capacidade.

## Caminhos existentes

| Caminho | Origem e operação | Destino e limite |
| --- | --- | --- |
| Abertura Rei/Rainha direta | `fmt2.eliminatoria.openReiRainha=true` sem classificatória chama `_parReiRainhaMaisElim` e cria uma fase de classificação de uma rodada com `source.type='enrollment'`. O editor descreve grupos de quatro sorteados. | A fase seguinte lê `previous_phase` por grupo; `reiRainhaCut` é 2 ou 4 pessoas por quarteto, e `formacao` escolhe performance/equilíbrio para formar duplas. |
| Abertura Rei/Rainha após classificatória | O mesmo compilador cria três fases: classificatória → formação → eliminatória. A formação recebe classificados da fase anterior por escopo geral ou por grupo e usa semeadura dos melhores. | `formationCategoryRules` pode substituir a rodada de formação por grupos rotativos com tamanho e número de jogos por categoria; a opção continua condicionada a `openReiRainha`. `formationQualificationCategoryRules` permite corte por categoria nesse caminho. Não é um seletor geral de qualquer tipo de rodada inicial. |
| Preliminar da chave | `politicaDaChave` escolhe repescagem, folga ou sobra única quando a quantidade de equipes não fecha a chave. O motor pode criar `round 0` para ajustar potência de dois. | Opera sobre equipes que já entraram na eliminatória. Não forma duplas a partir de atletas nem oferece uma decisão independente de origem, corte e roteamento para a chave. |

O toggle atual da ficha é “Abrir com rodada Rei/Rainha”. `fmt2` não contém um descritor geral de rodada de entrada que escolha confronto, critério de classificação e destino. A estrutura `source.mapping` e as políticas de linha já oferecem peças de roteamento; a especificação geral deve compô-las sem duplicar decisões ou inventar um formato novo para cada exemplo de torneio.

As regras de formação por categoria dessa variante usam rótulos. A [prova de renomeação](auditoria-formacao-apos-renomear-categoria.md) mostrou sete rodadas configuradas para `Azul` se tornarem cinco na leitura de `Verde` quando só o rótulo mudou; a validação completa recusa esse estado, mas a porta específica de definições não revalida a política no corpo examinado.

## Política da chave na fase compilada: defeito encontrado e corrigido

Executei `FORMAT2.compileToPhases` com `eliminatoria.politicaDaChave='bye'` nas quatro combinações de classificatória ligada/desligada e abertura Rei/Rainha ligada/desligada. Em todas, `fmt2` e `topLevel.politicaDaChave` preservaram `bye`. Nas duas **sem abertura**, a fase eliminatória trouxe `politicaDaChave:'bye'`; nas duas **com abertura**, a fase eliminatória não trouxe o campo. `_parReiRainhaMaisElim` é a única montagem de fase eliminatória que omite essa projeção.

Contraexemplo sintético no construtor real `phases-engine.js::buildPhaseBrackets`: três quartetos ranqueados alimentam uma formação que corta quatro pessoas de cada grupo, produzindo seis duplas. A fase compilada com política ausente gerou **7 jogos**; a mesma fase com `politicaDaChave:'bye'` explícita gerou **6**; com `repescagem` explícita gerou **7**. Logo, a fase isolada não reproduz a escolha salva.

O caminho principal `materializeNextPhase` injeta `cfg.politicaDaChave || t.politicaDaChave` antes de chamar o construtor, e isso pode preservar `bye` quando o topo está correto. Esta auditoria **não prova** que a publicação atual ignore a escolha; prova que ela depende do fallback no topo e que outro consumidor da fase isolada obtém desenho diferente. O teste existente `politica-da-chave-e-escolha-do-organizador` afirma que toda fase eliminatória recebe a política, mas exercita apenas configurações sem abertura. `elim-reirainha-opening` exercita a abertura, mas não essa política.

Correção posterior em `e0e1456ed` (08/12/2026): `_parReiRainhaMaisElim` agora projeta `eliminatoria.politicaDaChave` na fase eliminatória. O teste ampliado falhou nas seis combinações antes da correção e passou depois: com e sem classificatória anterior, `bye` e `sobra_unica` geram seis jogos para seis duplas; `repescagem` gera sete. A medição acima registra o defeito original, não o estado atual do código. A execução transacional completa permanece uma prova separada.

## Pontuação da rodada de formação

No commit `f58148622`, executei `FORMAT2.compileToPhases` e o resolvedor real `window._effectiveScoring` com `openReiRainha=true`, formato inicial de **um set a sete games** e `eliminatoria.scoring` de **dois sets para vencer, a seis games**. Sem classificatória anterior, as fases compiladas foram formação `scoring:null` → eliminatória `scoring` próprio, e os jogos resolveram respectivamente **1** e **2** sets para vencer. Com classificatória anterior, a sequência foi classificatória `null` → formação `null` → eliminatória própria, com resolução **1, 1, 2**. A origem dos participantes mudou; a pontuação da formação não mudou.

`_parReiRainhaMaisElim` projeta a pontuação própria apenas na fase eliminatória. A formação herda `t.scoring` por `_phaseScoringForMatch`; não há uma escolha de pontuação própria da rodada de formação no `fmt2` atual. O teste `formato-da-partida-por-fase` cobre essa herança no arranjo com classificatória. `custom-scoring-result-boundary` comprova que o núcleo servidor carrega o mesmo resolvedor e respeita uma regra customizada da fase ao aplicar resultado. Assim, a falta de `window._effectiveScoring` como alias no servidor **não** é, por si, uma falha nessa validação. O experimento acima verificou compilação e leitura em memória, não uma partida publicada nem todas as portas de placar.

A especificação alvo deve decidir se a rodada de formação pode ter pontuação independente, além de explicitar na ficha a herança atual enquanto ela existir. Essa decisão pertence à rodada, não ao nome do torneio. A validação de placares legados e propostas aprovadas continua com lacunas próprias em [validação do placar](auditoria-validacao-placar.md).

## Contrato e provas pendentes

1. Descrever uma rodada de entrada como configuração da criação/edição: origem (inscritos ou classificados), unidade (pessoa/dupla), formação e pareamento, pontuação própria quando aplicável, corte, critério de desempate e destino/posição na chave. A variante Rei/Rainha e sua formação por categoria devem ser expressáveis como escolhas desse contrato, preservando resultados existentes.
2. Separar a rodada escolhida pelo organizador da preliminar técnica para tratar tamanho da chave. A segunda não pode aparecer como se decidisse formação de duplas ou corte esportivo anterior.
3. A política salva já atravessa `fmt2` → fase compilada → motor no caso de uma linha e seis duplas, com e sem classificatória. Ainda testar várias linhas/categorias, transição após resultado e dois IDs sintéticos.
4. Provar no emulador o fluxo completo de inscrição/classificação → formação → resultado → avanço → chave e as regras de mudança depois que a rodada foi materializada. O caso em memória não verifica transação, cobrança, agenda ou dado histórico.

Na auditoria original passaram `tests/elim-reirainha-opening.test.js` (62 asserções), `tests/politica-da-chave-e-escolha-do-organizador.test.js` (49 verificações) e `tests/category-rotation-sliders.test.js`; nenhum código de produto ou dado real foi alterado então. Depois da correção, `elim-reirainha-opening` passou com 74 asserções. Esta atualização documental não afirma publicação.
