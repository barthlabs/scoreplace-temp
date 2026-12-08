# Regra de formação após renomear categoria

Base: checkout `6319d563f`, 08/12/2026. Cenário sintético executado no compilador e no validador; nenhuma categoria ou partida real foi consultada ou alterada. A pontuação própria da eliminatória é da **fase**, não da categoria. Esta passagem examina a regra de formação por categoria da rodada anterior à chave.

## Caminho observado

Com classificatória e `fmt2.eliminatoria.openReiRainha`, `FORMAT2.compileToPhases` produz classificatória → formação → eliminatória. `fmt2.eliminatoria.formationCategoryRules[]` é projetado em `phases[1].classification.rotationCategoryRules`; cada linha guarda `category` como texto. `FORMAT2.rotationRuleForCategory` procura igualdade desse texto com o rótulo corrente e, se não encontra, devolve uma regra padrão de cinco rodadas. O motor `phases-engine.js` lê essa regra ao montar a formação.

`format-intent-validation-core::validateNewFormatIntent` compara cada `rule.category` com a lista atual de categorias e recusa rótulo órfão no caminho de configuração completa. Já a callable `setTournamentCategoryDefinitions`, em `functions/index.js`, verifica preço e limite de vagas ligados ao rótulo antigo e escreve `categoryDefinitions` e `combinedCategories`; no corpo examinado ela não revalida nem remapeia `fmt2.eliminatoria.formationCategoryRules`. É uma diferença entre portas de edição, não prova de que o navegador permita concluir esse renomeio nem de que um documento real esteja inconsistente.

## Prova dirigida

Usei uma configuração de duplas com abertura Rei/Rainha, uma categoria `Azul`, regra de formação de grupo de oito e **sete** rodadas. O compilador gerou três fases; `rotationRuleForCategory` devolveu sete rodadas para `Azul`. Mantive o mesmo `fmt2` e passei apenas a lista de categorias como `Verde`: o compilador preservou a linha `Azul`, mas o resolvedor de `Verde` devolveu o padrão de **cinco** rodadas. Com os mesmos objetos, `validateNewFormatIntent` aceitou `Azul` e recusou `Verde` com `invalid-argument`. `node tests/format-intent-validation.test.js` passou, mas não exercita a callable de definições com esta regra específica.

## Contrato a fechar

Renomear mantendo `categoryDefinitions[].id` deve preservar a regra de formação vinculada à categoria ou bloquear a operação com uma prévia precisa das referências a revisar. A mesma transação deve conferir as políticas esportivas e operacionais dependentes, sem deixar o compilador cair silenciosamente no padrão de cinco rodadas. Para documentos por rótulo, a tradução para ID exige correspondência inequívoca, migração verificável e proteção dos jogos já materializados. Provar as duas portas de edição, a reabertura da ficha, o modelo reutilizável e a formação publicada antes de declarar a capacidade geral. A ordem dos controles continua reservada ao novo design system.
