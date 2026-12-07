# Classificação por times: contrato observado e direção

Base: código local em 07/12/2026. Um torneio citado nos testes é exemplo histórico, não seletor de regra para novos eventos.

## Decisões do organizador já presentes

A competição por times é opcional em `fmt2.teamCompetition.enabled`. Cada dupla pertence a uma categoria e representa um time via `competitionTeamId`. O organizador escolhe como os jogos contam (`ranking`, `scoring`, critérios de desempate), se a tabela agrega todas as categorias (`aggregation:'overall'`) ou separa cada uma (`'per_category'`), e se classifica times (`classificationUnit:'team'`) ou duplas (`'pair'`). O editor expõe essas opções. O compilador replica a configuração para o topo e a fase; `rankingConfigForTournament` é o leitor comum usado pela classificação pública, TV, títulos e encerramento.

## Divergência encontrada

O leitor comum ainda força `overall/team` para um ID histórico e seu sandbox, apesar dos campos salvos. O teste mostra que esse documento pode ter `per_category/pair` sem que esses valores expressem a regra efetiva. Outros IDs usam os campos configurados. Por isso, remover o ramo por ID sem distinguir uma decisão nova mudaria a classificação de um torneio concluído. A decisão explícita agora registra uma marca somente quando o organizador escolhe escopo ou unidade; a marca prevalece em qualquer ID. O ramo histórico permanece até migração administrativa comprovada.

O contrato usa `teamCompetition.rankingDecisionVersion:1`. Um clique nos controles confirma a escolha, inclusive quando reafirma o valor padrão; apenas abrir a tela não cria a marca. Entre cópias marcadas e ativas, a intenção `fmt2` prevalece, seguida do topo, da fase corrente e da primeira fase. Uma marca com `aggregation` ou `classificationUnit` ausente ou inválido é recusada na escrita; se já estiver persistida, o leitor retorna erro de decisão, sem fabricar outra tabela. A marca sobrevive à normalização, à compilação, ao template e à regravação por cliente antigo. Após sorteio, criação ou mudança da marca e dos campos são recusadas pelo servidor.

A reabertura do editor segue essa autoridade: `format2.configFromTournament` e o formulário de `create-tournament.js` preferem uma intenção `fmt2.teamCompetition` marcada aos espelhos antigos do topo. Abrir e salvar outra opção não desfaz a escolha. `fmt2Atualizavel` recusa criar a marca, mudar `aggregation` ou mudar `classificationUnit` após o sorteio; testes de validação preservam os valores ao receber um cliente antigo. `tests/group-category-config-emulator.test.js` prova a criação e leitura da marca em dois IDs sintéticos e a edição da intenção pelo endpoint real; a equivalência de ponta a ponta até o encerramento ainda exige prova própria.

O ramo por ID só pode ser retirado quando o documento histórico e o sandbox tiverem recebido, por migração autorizada e verificada, a marca e valores equivalentes à classificação publicada. O teste de saída deve falhar enquanto existir seleção de classificação por ID no leitor. A migração não faz parte da implementação local planejada.

## Consumidores e falha segura

`rankingConfigForTournament` alimenta a chave pública (`js/views/bracket.js`), a TV (`js/views/tv-live.js`), a resolução de títulos (`js/views/tournament-titles.js`) e o desempate de encerramento (`functions-autodraw/index.js`). `rankingDecisionError:'invalid-explicit-ranking'` distingue política marcada corrompida de competição desativada: a primeira mostra indisponibilidade na chave e na TV, impede atribuição de títulos e bloqueia o encerramento; a segunda mantém o fluxo atual. O servidor recusa a configuração inválida antes da gravação.

## Pendências separadas

A identidade editorial do regulamento, do PDF e da arte de um evento não determina a classificação esportiva. O fluxo geral de decisões do organizador será definido com o proprietário no novo design system; a ordem atual do código não é spec de produto aprovada. Falta provar ponta a ponta a nova marca e migrar o documento histórico antes de retirar o fallback.
