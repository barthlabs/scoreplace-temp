---
name: scoreplace-generalizar-torneios
description: Transformar um comportamento de torneio aprovado no Scoreplace em configuração reutilizável. Use quando o usuário disser que um ajuste ficou bom e deve valer em outros torneios, pedir “como naquele torneio”, ou propor uma nova opção para o organizador.
---

# Generalizar torneios no Scoreplace

O objetivo do produto é permitir que a organização reproduza formatos e apresentações por configuração, sem pedir a um agente que adapte o código para cada evento. Esta skill orienta a evolução do produto; não torna o aplicativo configurável por si só.

1. Identifique no exemplo o comportamento aprovado, a entrada necessária, a saída observável e o que é específico daquele evento. Consulte o código e o regulamento/configuração pertinentes. Não trate um detalhe observado uma vez como decisão geral se ele não foi aprovado como padrão.
2. Verifique se a capacidade já existe no modelo, no editor do organizador e no motor ou apresentação. Quando já existir, configure o novo torneio por esse caminho e corrija qualquer falha de reutilização encontrada.
3. Quando faltar capacidade, implemente a opção no esquema/configuração, na interface do organizador, na validação e no comportamento compartilhado que a consome. Não selecione regra de competição, agenda ou layout por nome ou ID do torneio. Identidade visual, artes, regulamento e dados próprios podem continuar por evento, configurados como dados.
4. Preserve torneios publicados e versões de regras. Se a mudança afetar documentos existentes, examine migração e compatibilidade conforme as instruções do repositório antes de alterar dados; não reinterprete resultados históricos silenciosamente.
5. Verifique o comportamento no torneio que originou o ajuste e em pelo menos um segundo cenário com outro nome e outra configuração relevante. Inclua testes que mostrem a escolha do organizador até o resultado, quando o risco ou a implementação justificar testes. Verifique também que uma configuração existente não foi alterada indevidamente.
6. Ao concluir, diga qual opção o organizador usa, onde ela é persistida, como o mesmo resultado foi reproduzido em outro torneio e quais partes ainda exigem código. Se o organizador ainda depende de uma edição específica por evento para repetir o comportamento, não declare a generalização concluída.

Um pedido de “usar como no torneio X” não autoriza copiar placares, inscritos, IDs, artes ou dados reais para outro torneio. Extraia a regra ou apresentação aprovada e aplique-a à configuração do destino.
