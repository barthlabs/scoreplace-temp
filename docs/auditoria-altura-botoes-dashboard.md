# Botões lado a lado: alcance do padrão canônico

Leitura do código local em 07/12/2026, após `16516a420`: `.agents/skills/scoreplace-interface-canonica/SKILL.md`, `css/components.css`, `js/views/bracket.js`, `js/views/dashboard.js` e `tests/botoes-da-linha-tem-a-mesma-altura.test.js`. Não houve medição visual neste ambiente.

## Regra aprovada e proteção existente

O proprietário fixou que botões na mesma linha tenham o mesmo topo, base e altura, acompanhando o mais alto. A skill própria registra a regra. Em `css/components.css`, `.btn-row` cria flex e `.btn-row > .btn` aplica `align-self:stretch!important`; o texto pode quebrar dentro do botão. O teste canônico verifica atributos `class` duplicados no HTML e mede, no Chromium, três botões **diretos** do cabeçalho do card de jogo da chave em larguras 390, 768 e 1280 px. Inclui um controle intencionalmente quebrado. Essa é uma prova dirigida para aquela composição, não um censo de toda linha de ações do produto.

## Composição divergente no dashboard

O card de próximo jogo em `js/views/dashboard.js` constrói uma `.btn-row` externa com `align-items:center`. Dentro dela há rótulo e outro `div` de ações com `display:flex;align-items:center`. O botão “Ao Vivo” ou “Confirmar” fica **dentro** desse `div`; “Ir para Torneio →”, com `<br>`, fica como seu irmão. A regra `.btn-row > .btn` não alcança os botões aninhados. O `div` interno também centraliza seus filhos e não usa `.btn-row`; não há no trecho uma regra comum que faça o botão de uma linha acompanhar a altura do botão de duas. `.btn-micro` usa `min-height:auto`, sem piso compartilhado que resolva a relação. A classe externa, portanto, não garante a invariante aprovada nessa composição.

O teste atual procura `header-btns-${m.id}` em `bracket.js` e mede o markup sintético daquele cabeçalho; não renderiza o `header-btns-${mId}` do dashboard nem seu botão “Ir para Torneio”. Mesmo o teste estático de `class` duplicado não detecta aninhamento que tira os botões do seletor de altura. A mesma palavra `header-btns` em duas telas não implica a mesma geometria.

Isto é **divergência estrutural comprovada no código**, com risco concreto de alturas diferentes quando o texto quebra. O tamanho efetivo, topo e base dos botões do dashboard permanecem sem medição; não afirmo um defeito visual observado pelo usuário nessa tela. Executei o teste canônico: a parte estática passou, encontrou as duas classes no cabeçalho da chave e nenhuma tag com `class` duplicado em 150 arquivos. A parte visual não iniciou porque o Chromium foi bloqueado pelo sandbox (`MachPortRendezvousServer: Permission denied`); a suíte saiu com código 1, sem medição geométrica.

## Contrato e prova de regressão

1. A linha de ações deve ser identificada pelo elemento que contém os botões efetivos. Se houver grupos internos por atualização parcial, aplicar a regra de altura na relação entre grupos e botão irmão, preservando o alvo `header-btns` usado pela substituição do botão “Confirmar”. Não basta acrescentar `.btn-row` a um ancestral distante.
2. Medir no dashboard com CSS real, botão de uma linha e “Ir para Torneio” de duas linhas, em largura móvel, tablet e desktop, com escala de texto do aplicativo e rótulos longos. Conferir topo, base e altura; repetir quando “Ao Vivo” troca por “Confirmar” e em estado pendente.
3. Incluir essa composição no teste visual canônico ou num componente compartilhado cuja própria geometria seja testada. A exceção de altura fixa de 42 px da faixa operacional em `css/bracket.css` é uma variante deliberada, não uma licença para cada tela inventar sua própria linha.

Esta auditoria não muda CSS, componente ou produto. A decisão sobre a nova hierarquia visual da ficha do organizador continua no trabalho do design system.
