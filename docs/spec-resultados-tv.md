# Resultados mostrados na TV

Leitura estática de `js/views/tv-live.js` em 07/12/2026. Trata-se da seleção editorial dos jogos exibidos em “Últimos resultados”, separada do placar e da classificação oficiais.

## Contrato observado

O snapshot escolhe o dia operacional do resultado mais recente, filtra jogos concluídos, folgas e descansos e ordena os resultados por horário. Para um ID histórico, quando o layout de grupos está ativo, remove da lista os jogos da fase classificatória de quatro categorias nomeadas no código: `Fem B`, `Fem C`, `Masc C` e `Masc PROFESSORES`. O mesmo snapshot entrega resultados à TV. O filtro não é uma regra de avanço esportivo, mas faz a tela ocultar placares válidos. Layout, dia e categoria são fatos do torneio; o ID não deveria decidir essa apresentação.

## Capacidade a especificar

O organizador deve poder escolher na configuração da TV quais resultados aparecem: todas as categorias por padrão ou exclusões explícitas por fase e categoria. A escolha deve usar categorias canônicas do torneio, ter validação no servidor e ser visível na edição/reabertura e nos templates. Um filtro editorial não altera resultados persistidos, tabelas nem encerramento. Uma configuração explícita deve prevalecer em qualquer ID; ausência no documento histórico conserva a apresentação atual até migração verificada. A escolha deve ser mostrada com consequência clara: o resultado continua válido, apenas deixa de aparecer no painel “Últimos resultados”.

O controle pertence à configuração da TV já existente; sua posição final no design system ainda não foi definida. Antes de implementar, verificar se `tvScreens` ou outro contrato de tela já contém uma política equivalente, para não criar duas fontes. A lista vazia deve significar “mostrar todos”. Categorias renomeadas ou excluídas precisam de tratamento explícito para evitar filtros órfãos que ocultem dados inesperados.

## Prova e saída do legado

Testar dois IDs sintéticos com a mesma política, a política explícita vazia no ID histórico, jogos de classificatória e eliminatória na mesma categoria, múltiplos dias, renomeação de categoria e ausência do campo. Depois de migração autorizada do documento histórico, remover o ramo por ID e conservar o mesmo snapshot de resultados. `tests/tv-live-snapshot.test.js` já cobre a seleção de dia e a apresentação histórica; falta prova da escolha configurável.
