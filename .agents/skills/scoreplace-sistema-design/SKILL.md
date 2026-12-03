---
name: scoreplace-sistema-design
description: Manter o sistema visual próprio do Scoreplace e implementar variações configuráveis de cores, tipografia e componentes sem quebrar padrões canônicos. Use em mudanças de tema, marca, estilo de torneio ou criação de telas.
---

# Sistema de design do Scoreplace

Comece pelos tokens, estilos e componentes do repositório. `css/style.css` define variáveis de tema e fontes; `css/components.css` contém componentes compartilhados. Antes de mudar uma cor, fonte ou dimensão, encontre onde ela é definida e quais telas a consomem. Reutilize `scoreplace-interface-canonica` para geometria e comportamento já aprovados.

Quando o organizador precisar escolher cores, fontes ou identidade de um torneio, implemente a opção no editor, persista um conjunto limitado e validado de valores, aplique-o aos consumidores pertinentes e faça o template preservar a escolha. Separe a identidade do torneio do tema global do aplicativo. Mantenha um padrão legível quando não houver configuração. Não suponha que uma variável CSS existente já é uma opção disponível ao organizador.

Verifique contraste, leitura, quebra de texto e estados de foco/erro nos temas e tamanhos de tela afetados. Compare a tela nova com o padrão aprovado e registre a variante apenas quando houver uma diferença pedida. Uma aprovação visual deve se refletir no estilo compartilhado ou em um preset configurável, e em uma verificação que detecte a regressão relevante.
