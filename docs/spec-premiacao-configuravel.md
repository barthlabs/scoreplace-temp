# Especificação reconstruída: colocações, desempate e títulos

Base examinada: `a911e2da4` (07/12/2026), mais a correção local desta etapa. O fluxo visual do organizador continua pendente no design system. Eventos existentes são exemplos para testar o contrato, não seletores de regra.

## Capacidade implementada nesta etapa, ainda não publicada

`fmt2.titleRankingAwards` declara `[1]` ou `[1,2]` com `titleName` para os rankings individuais por categoria, inclusive quando outras categorias seguem para eliminatórias. O editor oferece os nomes do primeiro e segundo lugar onde há destino de ranking, o servidor valida e fixa a política após o sorteio, e o template copia apenas essa decisão. O resolvedor concede os prêmios pela ordem confirmada da classificação. A mesma lista define as fronteiras do desempate extra quando o ranking termina o torneio ou divide o evento com categorias eliminatórias. Sem lista, novos torneios seguem o padrão de apenas um título; um documento histórico identificado conserva temporariamente a regra anterior até migração. Testes sintéticos com IDs distintos cobrem atribuição e corte.

A regra histórica por ID permanece como leitura de compatibilidade apenas quando o documento não tem política explícita; uma lista configurada sempre prevalece. A retirada desta leitura exige migração administrativa aprovada e verificada da configuração existente. O código local não atualizou esse documento. No formato misto, a simples extra do segundo lugar é exigida no encerramento geral, depois de concluídos os jogos da eliminatória. Ela sempre tem um set, com pontos e margem definidos em `fmt2.tieSinglesPoints` e `fmt2.tieSinglesMargin`; a pontuação da eliminatória não altera essa regra. A classificação da fase 0 também precisa estar completa para que a eliminatória seja considerada encerrável.

## Evidência de validação

Passaram `tests/final-classification-tie-flow.test.js`, `tests/moveer-tournament-draw.test.js`, `tests/format-intent-validation.test.js`, `tests/tournament-titles.test.js`, `tests/template-fmt2-canonical.test.js`, `tests/phase-tie-core.test.js` e o teste Chromium `tests/rotation-category-rules.test.js`. `git diff --check` passou. O fluxo do torneio real em produção não foi executado nem alterado. Um caso sintético com o ID histórico e `fmt2` sem `titleRankingAwards` cobre os títulos e o corte do vice anteriores; outro ID sem lista conserva só o primeiro lugar.

O teste de duas fases com pontuação distinta cobre o corte do segundo lugar, a simples de um set, os pontos e a margem configurados, a recusa de dois sets, a decisão na fase operacional e a atribuição do vice sem mudar a final de outra categoria. O fixture misto do motor real prova que um jogo pendente do ranking na fase 0 impede o encerramento da eliminatória.

## Intenção aprovada

O organizador deve conseguir configurar o torneio pelas suas decisões esportivas, e a mesma configuração deve produzir o mesmo comportamento em eventos de nomes e IDs diferentes. Para a premiação, isso implica declarar quem recebe título, qual resultado dá origem a cada título e quais colocações exigem desempate. O proprietário ainda não aprovou um modelo detalhado de campos, nomes padrão ou ordem dos controles; as possibilidades abaixo são requisitos de capacidade, não uma interface final presumida.

## Contrato observado e lacunas

| Decisão | Comportamento observado | Prova localizada | Lacuna |
| --- | --- | --- | --- |
| Fonte da colocação | `js/views/tournament-titles.js` deriva títulos da última fase decidida: ranking individual, grupo, time ou final de chave. A classificação pode produzir título sem eliminatória. | `tests/tournament-titles.test.js` cobre ranking, grupo, final, linha e time. | O organizador não escolhe de forma geral se a posição premiada vem da classificação individual, da dupla vencedora, de um time ou da final. |
| Fronteira de desempate | `_resolveFinalClassificationTie` em `functions-autodraw/index.js` usa `titleRankingAwards` para os cortes 1 e 2 no encerramento, inclusive quando a última fase contém eliminatórias de outras categorias. A simples extra tem um set e pontos/margem próprios. | `tests/phase-tie-core.test.js`, `tests/final-classification-tie-flow.test.js` e `tests/moveer-tournament-draw.test.js`. | A decisão ocorre no encerramento geral; antecipá-la para o momento em que a categoria de ranking termina seria outra capacidade operacional, ainda não especificada. |
| Títulos do ranking | `tournament-titles.js` lê as posições e nomes de `fmt2.titleRankingAwards`; para um documento histórico sem o campo, conserva temporariamente a atribuição antiga por ID. | `tests/tournament-titles.test.js` e `tests/moveer-tournament-draw.test.js`. | A lista se aplica a todos os rankings do evento; nomes ou posições diferentes por categoria ainda não são configuráveis. A leitura histórica requer migração antes de ser retirada. |
| Dupla campeã e títulos individuais | O resolvedor converte a dupla vencedora de uma final em dois títulos individuais quando o ID e o prefixo do nome da categoria coincidem. Confere que as duas pessoas são as primeiras na classificação do grupo. | `tests/tournament-titles.test.js` cobre essa conversão e a ordem após simples de desempate. | Deve haver declaração explícita de que o prêmio da dupla gera títulos individuais, qual classificação ordena seus integrantes e quais nomes usar. O texto “Feminina” não é um critério esportivo seguro. |
| Persistência | `finishTournament` calcula `titleAwards` no servidor e grava os prêmios no torneio. A correção de resultado pode recalculá-los. | `functions-autodraw/index.js` e testes de encerramento. | Configuração de prêmios precisa ser validada e congelada nos momentos em que resultado e título passam a ser oficiais; documentos antigos precisam de migração ou política explícita de compatibilidade. |
| Exibição | `js/store.js` mostra `titleAwards` explícitos de escopo `category` dentro da seção da categoria em qualquer torneio de contrato 2. Sem seção, o fallback mostra os prêmios persistidos. Os textos são escapados. O editor já configura nomes do ranking. | `tests/classificacao-final-categorias.test.js` cobre IDs distintos, escopo, contrato e ambos os caminhos de renderização. | Outras fontes de premiação ainda não têm controles gerais no editor. Um prêmio sem `titleName` não recebe nome específico por inferência. |

## Contrato a fechar antes da implementação da política

1. Definir uma lista de prêmios configuráveis: fase de origem, escopo (geral, categoria, grupo ou chave), unidade premiada (atleta, dupla ou time), posição e nome exibido. Uma regra que transforma uma dupla vencedora em prêmios individuais deve declarar a classificação que ordena seus integrantes.
2. Usar a mesma lista de posições para determinar as fronteiras de desempate antes de conceder o título. A simples de desempate e a ordem confirmada precisam alimentar o resolvedor, a gravação e a exibição sem cálculos paralelos.
3. Validar no servidor campos desconhecidos, categoria inexistente, posições repetidas, fonte incompatível com a fase, prêmio individual sem identidade de atleta e mudança estrutural depois de resultados publicados. Copiar somente a política para templates, sem vencedores, IDs de jogo ou placares.
4. Provar com dois torneios sintéticos de IDs e nomes distintos: configuração → jogos e resultados → empate na posição premiada → decisão do desempate → `titleAwards` → tela pública. Provar também recálculo após correção de resultado e leitura de prêmios históricos sem reatribuição automática.

## Compatibilidade

`titleAwards` já persistidos são registros de resultado e devem continuar visíveis conforme o contrato gravado. A exceção por ID da conversão da dupla final e a leitura de compatibilidade dos títulos de ranking ainda permanecem. Nenhum documento real foi migrado. Retirar essas leituras exige censo restrito, prévia, backup, autorização aplicável e prova de equivalência, sem usar o ID como template de produto.
