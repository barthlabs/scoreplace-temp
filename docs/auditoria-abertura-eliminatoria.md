# Rodada de entrada na eliminatória: origem, formação e destino

Leitura do commit `37cd81668` em 07/12/2026, com entradas sintéticas. A rodada de entrada é uma decisão do organizador sobre quem disputa, como se formam confrontos e duplas, quem avança e em que posição entra na chave. O código possui uma variante de formação e uma preliminar técnica; elas não representam automaticamente toda essa capacidade.

## Caminhos existentes

| Caminho | Origem e operação | Destino e limite |
| --- | --- | --- |
| Abertura Rei/Rainha direta | `fmt2.eliminatoria.openReiRainha=true` sem classificatória chama `_parReiRainhaMaisElim` e cria uma fase de classificação de uma rodada com `source.type='enrollment'`. O editor descreve grupos de quatro sorteados. | A fase seguinte lê `previous_phase` por grupo; `reiRainhaCut` é 2 ou 4 pessoas por quarteto, e `formacao` escolhe performance/equilíbrio para formar duplas. |
| Abertura Rei/Rainha após classificatória | O mesmo compilador cria três fases: classificatória → formação → eliminatória. A formação recebe classificados da fase anterior por escopo geral ou por grupo e usa semeadura dos melhores. | `formationCategoryRules` pode substituir a rodada de formação por grupos rotativos com tamanho e número de jogos por categoria; a opção continua condicionada a `openReiRainha`. `formationQualificationCategoryRules` permite corte por categoria nesse caminho. Não é um seletor geral de qualquer tipo de rodada inicial. |
| Preliminar da chave | `politicaDaChave` escolhe repescagem, folga ou sobra única quando a quantidade de equipes não fecha a chave. O motor pode criar `round 0` para ajustar potência de dois. | Opera sobre equipes que já entraram na eliminatória. Não forma duplas a partir de atletas nem oferece uma decisão independente de origem, corte e roteamento para a chave. |

O toggle atual da ficha é “Abrir com rodada Rei/Rainha”. `fmt2` não contém um descritor geral de rodada de entrada que escolha confronto, critério de classificação e destino. A estrutura `source.mapping` e as políticas de linha já oferecem peças de roteamento; a especificação geral deve compô-las sem duplicar decisões ou inventar um formato novo para cada exemplo de torneio.

## Fase compilada incompleta para a política da chave

Executei `FORMAT2.compileToPhases` com `eliminatoria.politicaDaChave='bye'` nas quatro combinações de classificatória ligada/desligada e abertura Rei/Rainha ligada/desligada. Em todas, `fmt2` e `topLevel.politicaDaChave` preservaram `bye`. Nas duas **sem abertura**, a fase eliminatória trouxe `politicaDaChave:'bye'`; nas duas **com abertura**, a fase eliminatória não trouxe o campo. `_parReiRainhaMaisElim` é a única montagem de fase eliminatória que omite essa projeção.

Contraexemplo sintético no construtor real `phases-engine.js::buildPhaseBrackets`: três quartetos ranqueados alimentam uma formação que corta quatro pessoas de cada grupo, produzindo seis duplas. A fase compilada com política ausente gerou **7 jogos**; a mesma fase com `politicaDaChave:'bye'` explícita gerou **6**; com `repescagem` explícita gerou **7**. Logo, a fase isolada não reproduz a escolha salva.

O caminho principal `materializeNextPhase` injeta `cfg.politicaDaChave || t.politicaDaChave` antes de chamar o construtor, e isso pode preservar `bye` quando o topo está correto. Esta auditoria **não prova** que a publicação atual ignore a escolha; prova que ela depende do fallback no topo e que outro consumidor da fase isolada obtém desenho diferente. O teste existente `politica-da-chave-e-escolha-do-organizador` afirma que toda fase eliminatória recebe a política, mas exercita apenas configurações sem abertura. `elim-reirainha-opening` exercita a abertura, mas não essa política.

## Contrato e provas pendentes

1. Descrever uma rodada de entrada como configuração da criação/edição: origem (inscritos ou classificados), unidade (pessoa/dupla), formação e pareamento, pontuação própria quando aplicável, corte, critério de desempate e destino/posição na chave. A variante Rei/Rainha e sua formação por categoria devem ser expressáveis como escolhas desse contrato, preservando resultados existentes.
2. Separar a rodada escolhida pelo organizador da preliminar técnica para tratar tamanho da chave. A segunda não pode aparecer como se decidisse formação de duplas ou corte esportivo anterior.
3. Uma política salva deve sobreviver a `fmt2` → fase compilada → motor sem depender de campo de topo potencialmente divergente. Testar `repescagem`, `bye` e `sobra_unica` com e sem abertura, seis duplas, uma ou várias linhas/categorias e transição após resultado; comparar dois IDs sintéticos.
4. Provar no emulador o fluxo completo de inscrição/classificação → formação → resultado → avanço → chave e as regras de mudança depois que a rodada foi materializada. O caso em memória não verifica transação, cobrança, agenda ou dado histórico.

Passaram `tests/elim-reirainha-opening.test.js` (62 asserções), `tests/politica-da-chave-e-escolha-do-organizador.test.js` (49 verificações) e `tests/category-rotation-sliders.test.js`. Nenhum código de produto, dado real ou publicação foi alterado.
