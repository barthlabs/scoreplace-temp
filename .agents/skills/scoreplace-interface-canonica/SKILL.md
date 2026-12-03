---
name: scoreplace-interface-canonica
description: Aplicar e manter os padrões de interface aprovados do Scoreplace ao criar ou alterar telas, cards, botões e controles. Use quando o usuário fixa um desenho como canônico ou pede uma tela semelhante a outra já aprovada.
---

# Interface canônica do Scoreplace

Procure primeiro o componente, as classes CSS, os tokens e a tela aprovada que resolvem o mesmo problema. Use o padrão existente como ponto de partida e preserve suas relações de tamanho, alinhamento, hierarquia e estados. Uma nova variante precisa de uma diferença funcional ou visual pedida, não apenas de um novo nome de evento.

Regra já aprovada: botões na mesma linha têm a mesma altura, o mesmo topo e a mesma base; a altura acompanha o mais alto. Use `.btn-row` e os estilos de `.btn` em `css/components.css` onde se aplicarem. O texto pode quebrar dentro do botão para a linha continuar íntegra. Confira `tests/botoes-da-linha-tem-a-mesma-altura.test.js` antes de substituir essa solução por CSS local.

Quando o usuário aprovar um desenho como definitivo, consolide o padrão no componente ou estilo compartilhado e atualize os exemplos/testes que o protegem. Verifique no viewport e escala de texto relevantes, inclusive após atualização de estado. Não declare o padrão preservado por inspeção de código quando o problema era de geometria visual. Conteúdo próprio do torneio, como marca e patrocinadores, pode variar nos controles previstos para isso.
