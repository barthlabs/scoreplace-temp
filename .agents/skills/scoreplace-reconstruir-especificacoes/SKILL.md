---
name: scoreplace-reconstruir-especificacoes
description: Reconstruir especificações do Scoreplace a partir de código, contratos, testes, histórico e decisões do proprietário. Use em auditorias de arquitetura, requisitos, cobertura e divergência entre intenção e implementação.
---

# Reconstrução de especificações do Scoreplace

Fixe o commit examinado. Inventarie os módulos próprios e registre quais foram examinados; identifique artefatos gerados e bibliotecas externas pela origem e pelo contrato que o Scoreplace usa. Examine decisões históricas quando explicarem o comportamento atual, sem transformar cada versão antiga em requisito vigente.

Para cada requisito, separe **intenção aprovada**, **comportamento observado**, **prova** e **lacuna**. Vincule a afirmação aos trechos de código, dados, telas e testes relevantes. Um teste que passa confirma apenas seu caso; código existente não aprova a própria regra. Marque explicitamente os pontos ainda sem decisão do proprietário e as contradições entre contratos.

Ao auditar capacidades de torneio, rastreie a opção configurável pelo organizador até persistência, validação, sorteio, placar, classificação, avanço, template e dados históricos. Trate eventos reais como casos de prova, nunca como seletores de regra. Não conclua que uma capacidade é geral por funcionar apenas num evento ou depois de aplicar um template.

O fluxo anterior de decisões do organizador foi rejeitado. A seção de `docs/contrato-fases-e-sorteios.md` está marcada como pendente; não derive a nova ordem do código. A sequência e a apresentação serão construídas com o proprietário durante o design system. O inventário pode registrar capacidades e dependências sem antecipar essa decisão.

Mantenha um registro de cobertura por módulo e commit para permitir auditoria incremental. Registre divergências com evidência e teste capaz de detectá-las. Quando uma decisão aprovada mudar um padrão reutilizável, atualize o contrato, a skill pertinente, o código compartilhado e os testes no mesmo trabalho; mudanças em produção e publicação seguem seus gates próprios.

Use `docs/especificacao-fundadora-scoreplace.md` como índice da reconstrução do produto inteiro e `docs/mapa-rastreabilidade-capacidades.md` para os elos de torneio. Durante a etapa de engenharia reversa, registre uma falha localizada como divergência com prova e siga o inventário dos demais domínios; não converta a auditoria em uma sequência de correções de código antes de completar o contrato pertinente. Documentos históricos datados são evidência, não estado atual: revalide cada afirmação importante no commit examinado. Trate partidas casuais, presença, locais e perfil/estatísticas como áreas próprias ainda que o pedido tenha surgido de um torneio.
