# Especificação reconstruída: colocações, desempate e títulos

Base examinada: `a911e2da4` (07/12/2026), mais a correção local desta etapa. O fluxo visual do organizador continua pendente no design system. Eventos existentes são exemplos para testar o contrato, não seletores de regra.

## Intenção aprovada

O organizador deve conseguir configurar o torneio pelas suas decisões esportivas, e a mesma configuração deve produzir o mesmo comportamento em eventos de nomes e IDs diferentes. Para a premiação, isso implica declarar quem recebe título, qual resultado dá origem a cada título e quais colocações exigem desempate. O proprietário ainda não aprovou um modelo detalhado de campos, nomes padrão ou ordem dos controles; as possibilidades abaixo são requisitos de capacidade, não uma interface final presumida.

## Contrato observado e lacunas

| Decisão | Comportamento observado | Prova localizada | Lacuna |
| --- | --- | --- | --- |
| Fonte da colocação | `js/views/tournament-titles.js` deriva títulos da última fase decidida: ranking individual, grupo, time ou final de chave. A classificação pode produzir título sem eliminatória. | `tests/tournament-titles.test.js` cobre ranking, grupo, final, linha e time. | O organizador não escolhe de forma geral se a posição premiada vem da classificação individual, da dupla vencedora, de um time ou da final. |
| Fronteira de desempate | `_resolveFinalClassificationTie` em `functions-autodraw/index.js` constrói `next.source.mapping`. Para ranking individual, o código escolhe duas fronteiras pelo ID de um evento; nos demais casos usa apenas a liderança. | `tests/phase-tie-core.test.js` prova que os cortes 1 e 2 pedem decisões distintas. | A fonte dos cortes precisa ser a mesma política que define os prêmios. Hoje não há opção geral persistida para premiar e desempatar o segundo lugar. |
| Títulos do ranking | `tournament-titles.js` cria título para o primeiro colocado em cada pool rotativo. Para um ID, cria também o segundo e atribui nomes específicos. | `tests/tournament-titles.test.js` prova o efeito da regra atual e a ordem após o desempate. | Posições e nomes ainda dependem do ID. A capacidade deve aceitar escolhas explícitas por categoria ou grupo, sem inferir nomes do torneio. |
| Dupla campeã e títulos individuais | O resolvedor converte a dupla vencedora de uma final em dois títulos individuais quando o ID e o prefixo do nome da categoria coincidem. Confere que as duas pessoas são as primeiras na classificação do grupo. | `tests/tournament-titles.test.js` cobre essa conversão e a ordem após simples de desempate. | Deve haver declaração explícita de que o prêmio da dupla gera títulos individuais, qual classificação ordena seus integrantes e quais nomes usar. O texto “Feminina” não é um critério esportivo seguro. |
| Persistência | `finishTournament` calcula `titleAwards` no servidor e grava os prêmios no torneio. A correção de resultado pode recalculá-los. | `functions-autodraw/index.js` e testes de encerramento. | Configuração de prêmios precisa ser validada e congelada nos momentos em que resultado e título passam a ser oficiais; documentos antigos precisam de migração ou política explícita de compatibilidade. |
| Exibição | `js/store.js` agora mostra `titleAwards` explícitos de escopo `category` dentro da seção da categoria em qualquer torneio de contrato 2. Sem seção, o fallback mostra os prêmios persistidos. Os textos são escapados. | `tests/classificacao-final-categorias.test.js` cobre IDs distintos, escopo, contrato e ambos os caminhos de renderização. | Esta exibição não cria uma opção de premiação no editor. Um prêmio sem `titleName` não recebe nome específico por inferência. |

## Contrato a fechar antes da implementação da política

1. Definir uma lista de prêmios configuráveis: fase de origem, escopo (geral, categoria, grupo ou chave), unidade premiada (atleta, dupla ou time), posição e nome exibido. Uma regra que transforma uma dupla vencedora em prêmios individuais deve declarar a classificação que ordena seus integrantes.
2. Usar a mesma lista de posições para determinar as fronteiras de desempate antes de conceder o título. A simples de desempate e a ordem confirmada precisam alimentar o resolvedor, a gravação e a exibição sem cálculos paralelos.
3. Validar no servidor campos desconhecidos, categoria inexistente, posições repetidas, fonte incompatível com a fase, prêmio individual sem identidade de atleta e mudança estrutural depois de resultados publicados. Copiar somente a política para templates, sem vencedores, IDs de jogo ou placares.
4. Provar com dois torneios sintéticos de IDs e nomes distintos: configuração → jogos e resultados → empate na posição premiada → decisão do desempate → `titleAwards` → tela pública. Provar também recálculo após correção de resultado e leitura de prêmios históricos sem reatribuição automática.

## Compatibilidade

`titleAwards` já persistidos são registros de resultado e devem continuar visíveis conforme o contrato gravado. A regra por ID no resolvedor e no desempate permanece nesta etapa; removê-la antes de oferecer e persistir a política equivalente poderia alterar um encerramento ou recálculo de resultado. Nenhum documento real foi migrado por esta especificação. O alvo é retirar esses seletores depois de censo restrito, prévia, backup, autorização aplicável e prova de equivalência, sem usar o ID como template de produto.
