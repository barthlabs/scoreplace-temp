# Inventário de seletores por ID no produto

Leitura estática em 07/12/2026 de `src/domain`, `js/views` e `functions-autodraw`, sem as cópias geradas `vendor` e sem testes. A busca por literais `tour_<timestamp>_<hash>` localiza exceções conhecidas, mas não é um censo de todos os seletores possíveis. Nenhum documento de torneio foi lido ou alterado.

| Área | Fonte localizada | Comportamento observado | Destino de engenharia |
| --- | --- | --- | --- |
| Classificação por times | `src/domain/team-competition.ts::rankingConfigForTournament` | Um ID histórico e seu sandbox forçam tabela geral por time apesar dos campos `aggregation` e `classificationUnit`. | Usar uma decisão explícita e persistida em `fmt2.teamCompetition`; preservar o documento histórico até migração verificada. Contrato em [spec-classificacao-times.md](spec-classificacao-times.md). |
| Premiação | `js/views/tournament-titles.js` | Sem `titleRankingAwards` ou `finalPairIndividualAwards`, um ID histórico ainda ativa títulos e conversão da dupla final. | Novos torneios já usam políticas configuráveis; migrar o documento histórico antes de retirar a leitura por ID. Contrato em [spec-premiacao-configuravel.md](spec-premiacao-configuravel.md). |
| Autorização de regulamento | `js/views/rules.js::_regulationControls` | O controle de envio aparece para árbitro confirmado somente em um ID. | Especificar permissão por papel no torneio e verificar a mesma regra no servidor; a condição visual isolada não autoriza gravação. |
| Regulamentos com apresentação própria | `js/views/rules.js` | Dois pares de ID e SHA-256 escolhem renderizadores HTML específicos. | Separar vínculo do arquivo, integridade e modo de apresentação configurável. Um PDF ou arte próprio do evento é dado, não regra esportiva. |
| Cartões, TV e marca | `js/views/tv-live.js`, `tv-layout-editor.js`, `tournament-date-card.js`, `tournaments.js`, `dashboard.js` | ID seleciona arte, patrocinadores, layout ou previsão do cartão. | Reusar configuração e recursos do torneio. A regra de estimativa de horário deve ser genérica; arte e patrocinadores continuam dados do evento. A auditoria do MOVEER detalha os casos: [auditoria-excecoes-id-moveer.md](auditoria-excecoes-id-moveer.md). |
| Inscrito manual e correção de nome | `js/views/participants.js`, `tournaments-enrollment-report.js`, `functions-autodraw/camis-name-rebase-core.js` | Um ID habilita ações de nome de inscrito sem conta e uma recomposição específica de ensaio. | Auditar identidade, permissão e persistência antes de generalizar. A recomposição de ensaio pode ser operação administrativa delimitada, não modelo de torneio. |
| Importação oficial externa | `functions-autodraw/index.js::importExternalOfficialDraw` | Callable administrativa restringe proprietário e ID de destino. | Manter a fronteira de autorização até existir um contrato geral de importação com validação, auditoria e consentimento próprios. Não confundir com um formato de torneio. |

## Ordem de trabalho

1. Separar regras esportivas configuráveis, permissões, dados editoriais e operações administrativas. Generalizar cada capacidade com fonte persistida e leitores/validadores comuns; não substituir um `if (id)` por um `if (name)`.
2. Provar o mesmo comportamento com dois torneios sintéticos de IDs e nomes diferentes e a mesma configuração. Para documentos já publicados, manter equivalência de resultados e permissões antes de migrar ou retirar um fallback.
3. Registrar na spec de cada capacidade o campo, a validação, a trava após sorteio, os consumidores e o critério de remoção da exceção histórica. A ordem dos controles do organizador será decidida no novo design system; o fluxo anterior foi rejeitado e não é fonte de verdade.
