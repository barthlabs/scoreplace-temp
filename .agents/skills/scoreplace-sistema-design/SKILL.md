---
name: scoreplace-sistema-design
description: Definir e manter a arquitetura de informação, os padrões de interação e o sistema visual do Scoreplace. Use ao desenhar ou alterar jornadas, telas, componentes, marca e opções de apresentação.
---

# Sistema de design do Scoreplace

O sistema de design inclui a compreensão das opções e do estado pelo usuário: visão geral das dimensões configuráveis, valores atuais e pendências; detalhes abertos conforme a necessidade; retorno claro ao resumo. Especifique dependências, erros e consequências das escolhas antes de fixar a apresentação. O inventário de capacidades do código ajuda a conferir o que existe, mas não determina sozinho a sequência de decisões.

O fluxo anterior de decisões do organizador, registrado historicamente em `docs/contrato-fases-e-sorteios.md`, foi rejeitado pelo proprietário. Não o reutilize como referência de ordem ou desenho. A nova ordem será construída com ele, linha a linha, no trabalho do design system; até lá, marque-a como pendente. Não apresente como aprovado um fluxo inferido de telas ou código existentes.

Comece pelos tokens, estilos e componentes do repositório. `css/style.css` define variáveis de tema e fontes; `css/components.css` contém componentes compartilhados. Antes de mudar uma cor, fonte ou dimensão, encontre onde ela é definida e quais telas a consomem. Reutilize `scoreplace-interface-canonica` para geometria e comportamento já aprovados.

Quando o organizador precisar escolher cores, fontes ou identidade de um torneio, implemente a opção no editor, persista um conjunto limitado e validado de valores, aplique-o aos consumidores pertinentes e faça o template preservar a escolha. Separe a identidade do torneio do tema global do aplicativo. Mantenha um padrão legível quando não houver configuração. Não suponha que uma variável CSS existente já é uma opção disponível ao organizador.

Verifique contraste, leitura, quebra de texto e estados de foco/erro nos temas e tamanhos de tela afetados. Compare a tela nova com o padrão aprovado e registre a variante apenas quando houver uma diferença pedida. Uma aprovação visual deve se refletir no estilo compartilhado ou em um preset configurável, e em uma verificação que detecte a regressão relevante.
