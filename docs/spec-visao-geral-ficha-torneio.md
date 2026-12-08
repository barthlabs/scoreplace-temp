# Visão geral progressiva da ficha de torneio

Base: leitura do checkout em 08/12/2026, após `e68b1a187`. Esta é uma especificação de interação derivada da intenção expressa pelo proprietário, confrontada com a ficha atual. **Não define a ordem das decisões.** O fluxo anterior do organizador foi rejeitado e não é referência para o novo desenho.

## Intenção aprovada

Criação e edição usam a mesma ficha. Ao entrar, a organização deve reconhecer numa visão geral **o que pode configurar**, **o que está configurado** e **o que exige atenção**. Cada assunto pode ser aberto, ajustado e fechado; assuntos que não interessam àquele torneio não exigem atravessar todos os controles. Uma escolha condicional só deve aparecer como aplicável quando sua pré-condição faz sentido, sem apagar silenciosamente a intenção previamente salva. Nome ou modelo de torneio pode preencher valores iniciais editáveis, jamais escolher um caminho oculto do código.

O resumo de uma decisão precisa vir da mesma fonte que a edição salva ou, quando ainda houver alterações locais, distinguir claramente **valor salvo** de **valor ainda não salvo**. Resumo visual não é segunda configuração. A ficha deve mostrar o efeito de uma escolha no esporte, elegibilidade, agenda, publicação, cobrança ou apresentação quando esse efeito for relevante para decidir.

## Estrutura existente e limite observado

| Composição localizada | O que já permite | O que ainda não prova |
| --- | --- | --- |
| `js/views/create-tournament.js` monta o mesmo formulário `form-create-tournament` para criar/editar e `renderCreateTournamentPage` move o modal para a página. | Uma base única de edição existe. | O botão Salvar não produz recibo conjunto para mudanças esportivas e visuais simultâneas; [auditoria da ficha](auditoria-salvamento-ficha-unica.md). |
| `#tv-personalization`, `.sp-date-color-editor` e `#registration-settings` usam `<details>`; o editor de TV também usa `<details data-tv-result-policy>` com resumo da escolha de resultados. | Revelação sob demanda já existe em alguns assuntos; o resultado da TV mostra um resumo próprio. | Não há, nos trechos lidos, contrato comum para todos os blocos exibirem valor, aplicabilidade, pendência e erro. O título estático “Inscrições” não resume origem, preço ou estado financeiro. |
| `#fase1-box` usa botão próprio e `data-collapsed` para esconder filhos; o configurador `format2` é montado dentro dele. | A fase pode ser recolhida sem perder `display` condicional dos seus filhos. | O cabeçalho exibe rótulo e nome da fase, não um resumo completo de estrutura, rodadas, pontuação e avanço. O botão muda `▾/▸`, mas o markup lido não declara `aria-expanded` nem a função o atualiza. Geometria e anúncio por leitor de tela não foram medidos. |
| Seções de inscrição, categoria, fase, visibilidade, TV, agenda e local são movidas ou montadas por funções diferentes após construir o HTML. | Os mesmos IDs/handlers podem continuar em uma ficha. | Contar apenas `<details>` do template não mede todas as seções reais após montagem. É necessária uma trilha de fonte, resumo, controle, validação e recibo por dimensão; [catálogo de decisões](catalogo-decisoes-organizador.md). |

Essas são observações estruturais, não uma aprovação do layout atual nem prova visual no navegador. A posição atual dos campos não estabelece sua ordem lógica futura.

## Contrato de apresentação a construir

1. **Uma visão geral navegável.** Cada dimensão configurável apresenta rótulo, estado de aplicabilidade, resumo do valor efetivo, mudanças locais, impedimentos e ação para abrir o detalhe. Uma dimensão não configurada deve distinguir padrão válido de decisão obrigatória pendente.
2. **Uma escolha, uma fonte.** O resumo e o editor leem a mesma intenção canônica; fases, campos legados e prévias são projeções. Reabrir, alterar uma escolha e voltar ao resumo conserva o valor e explica conversões, bloqueios ou efeitos em outras escolhas.
3. **Dependências visíveis.** Ligar/desligar classificatória, eliminatória, categorias, cobrança ou agenda muda a aplicabilidade dos detalhes dependentes. Valores inativos não produzem jogos/cobranças por acidente e não são apagados sem decisão. Uma combinação inválida recebe motivo no bloco correspondente antes de salvar.
4. **Um resultado de salvamento compreensível.** O clique único informa quais dimensões foram aplicadas, recusadas ou permanecem pendentes, inclusive quando operações técnicas separadas são necessárias. Mudanças simultâneas de visual/TV e formato/agenda não podem parecer todas salvas se só a primeira parte chegou ao servidor.
5. **Acesso e geometria.** Seções expansíveis expõem nome, estado aberto/fechado, foco e erros a teclado e leitor de tela; ações lado a lado seguem a [regra canônica de altura](auditoria-altura-botoes-dashboard.md). Verificar celular, tablet, desktop, texto ampliado, rótulos longos e estado após reabertura.

## Decisões ainda abertas e prova de aceitação

A ordem exata, os grupos de assuntos, o texto dos resumos e a quantidade de detalhes por bloco serão desenhados com o proprietário no trabalho do design system. A engenharia reversa fornece o catálogo, dependências e estados, mas não infere essa sequência do formulário atual.

Para aceitar a futura interface, montar dois torneios sintéticos com a mesma configuração e nomes/IDs distintos; percorrer criação, salvamento, reabertura, edição antes/depois do sorteio e modelo editável. Comparar visão geral, valores persistidos, fases compiladas e recibos. Incluir mudanças simultâneas de TV+agenda, cobrança+visibilidade e fase+pontuação, além de escolhas inativas e erros. Medir no navegador foco, expansão, resumo, altura das ações e preservação de alterações locais. Um teste estático de presença de `<details>` não certifica essa experiência.
