# Contrato de fases e sorteios

Este documento fixa o vocabulário de domínio usado pelo Scoreplace. Ele vale
para torneios novos e para a projeção lossless dos documentos históricos.

## Ordem apresentada ao organizador — pendente de definição

O fluxo proposto em 03/11/2026 (commit `f02ec3dd3`) foi rejeitado pelo
proprietário: invertia e confundia conceitos. Não é contrato de interface,
sequência aprovada nem base para implementação. O histórico Git conserva a
proposta para auditoria. A ordem das decisões será desenhada com o proprietário,
linha a linha, durante o novo design system. Até essa aprovação, este documento
descreve conceitos de domínio, sem prescrever a ordem de apresentação.

## Decisões de configuração confirmadas pelo proprietário em 07/12/2026

O organizador combina escolhas coerentes de fases, rodadas, formação de duplas,
confrontos, classificação, avanço, eliminatória e pontuação por fase. Cada
decisão é tomada uma vez e alimenta os consumidores do mesmo contrato. A lista
é ilustrativa; não define sozinha a ordem final das telas.

Uma classificatória pode formar novos grupos a cada rodada; a regra e a
composição de cada rodada precisam ser configuráveis e rastreáveis. Uma
eliminatória pode começar com uma rodada de entrada que define quais duplas
avançam e a qual parte da chave cada uma vai. A configuração precisa distinguir
essa rodada dos confrontos seguintes e declarar os critérios de avanço e
destino. Essas possibilidades não são exclusivas de um evento nem implícitas
no seu nome. Esta seção registra requisitos; a cobertura de implementação
deve ser auditada separadamente. A [auditoria do reagrupamento](auditoria-reagrupamento-classificatoria.md)
mostra a cobertura parcial: Rei/Rainha grava grupos por rodada; grupos comuns
mantêm sua composição, e clusters por desempenho só recalculam confrontos.

## Fases

A [spec de estados e transições](spec-estados-transicoes-fases.md) reúne as
pré-condições e os efeitos de criar rodadas, registrar resultados, consolidar
classificação, preparar/ativar chave e encerrar. Ela distingue fatos esportivos
do índice operacional global, inclusive quando categorias avançam em momentos
diferentes. O esquema de persistência e a ordem da ficha não são definidos por
essa reconstrução.

Um torneio contém uma ou mais fases ordenadas. Só existem dois tipos:

- `classification`: acumula resultado e produz classificação;
- `elimination`: avança pela chave e determina as posições que disputa.

`Liga`, `pontos corridos`, `fase de grupos`, `rei/rainha` e “suíço” não são
tipos de fase. Os dois primeiros rótulos são nomes históricos de uma
classificatória; os demais são escolhas da configuração ou do sorteio.

Uma classificatória pode encerrar o torneio. A fase eliminatória é opcional e,
quando existe, recebe explicitamente as vagas classificadas em potência de dois.

A [auditoria da transição](auditoria-transicao-fases.md) distingue avanço pedido
pela organização, materialização por resultado de uma categoria e ativação de
chave oficial preparada na chamada de quadra. Uma categoria pode ter jogos da
fase seguinte enquanto o índice global continua na fase anterior. O contrato
alvo ainda precisa fixar os estados por fase/categoria e o momento em que as
vagas deixam de ser variáveis; não interpretar chamada como conclusão esportiva.

A [auditoria de conclusão precoce](auditoria-conclusao-precoce-fase-rodadas.md)
mostra outro pré-requisito da transição: a quantidade planejada de rodadas deve
ser conferida no armazenamento efetivo da fase. No sorteio canônico em
`t.matches`, a fase de três rodadas retornou completa após resolver apenas a
primeira, porque a guarda de contagem só roda quando `t.rounds` tem conteúdo.
Isso ocorreu com e sem categoria; a callable de avanço usa esse mesmo leitor,
mas a publicação transacional não foi reproduzida.

A [varredura histórica de classificatória](auditoria-validade-varredura-classificatoria.md)
também não fecha essa prova: seu teste chama o avanço no navegador e verifica o
objeto local sem aguardar o recibo da Function, que o harness não fornece. As
517 asserções falhas precisam ser tratadas como falha de cobertura até que a
fronteira do servidor seja exercitada; não são 517 defeitos esportivos provados.

Na porta automática por categoria, a [auditoria do marcador com jogo pendente](auditoria-marcador-categoria-com-jogo-pendente.md)
mostra que reparar uma chave oficial já instalada pode marcar a categoria
como materializada antes de conferir os jogos classificatórios restantes.
Esse marcador é lido pela guarda de lançamento de resultado. O contrato de
estado precisa separar integridade da chave, conclusão da classificação e
possibilidade de lançar/corrigir placar.

A [auditoria de rodada extra](auditoria-rodada-extra-fase-posterior.md) distingue
acrescentar uma rodada à classificatória corrente de re-sorteio e avanço. A
fase inicial usa `t.rounds`; uma classificatória posterior incremental usa
`phaseRounds[i].rounds`. A callable manual hoje seleciona apenas o primeiro
storage, sem identificar a fase no pedido. A extensão da fase posterior ainda
precisa de prova integrada e contrato explícito de elegibilidade e recibo.

## Classificatória e grupos

`classification.structure` aceita apenas `round_robin` ou `groups`. Para
grupos, o organizador escolhe todos-contra-todos ou uma quantidade menor de
rodadas/emparelhamentos. Em todos-contra-todos com `n` equipes, cada equipe
joga `n - 1` confrontos; em grupos menores a agenda não pode inventar jogos
além dessa quantidade.

Quando a classificatória por vários grupos encerra o torneio sem final entre
eles, cada grupo declara seu próprio campeão. Na competição por times, a opção
de somar categorias produz uma tabela geral **dentro de cada grupo**; a opção
por categoria produz um título por categoria **em cada grupo**. A pontuação
de grupos que não se enfrentaram nunca cria um campeão geral implícito.

Pareamento por ranking e clusters dinâmicos é uma configuração da
classificatória. É a equivalência canônica do que documentos antigos chamavam
de “suíço”: após cada rodada, os pontos podem mover pessoas entre clusters; o
planejador evita repetir parceiros, adversários e sobras até esgotar as opções
do cluster, mas não bloqueia uma repetição inevitável.

Mover pessoas entre clusters não é cortá-las para a próxima rodada. A
[spec de progressão e cortes](spec-progressao-rodadas-classificatorias.md)
separa pareamento por desempenho, seleção de classificados e transição entre
etapas. O compilador da ficha atual não gera uma sequência configurável de
cortes intermediários, ainda que o motor consiga receber um pool classificado
numa fase posterior. Não inferir essa capacidade de `rodadas.n`.

Super 8 tem duas variações dentro da classificatória. Na variação de duplas,
oito duplas formadas ou sorteadas antes dos jogos permanecem fixas e cada uma
enfrenta as outras sete uma vez: 28 confrontos em sete rodadas, sem repetição.
Com menos duplas ou agenda menor, a fase continua sendo uma classificatória por
grupos. Na variação individual, oito atletas trocam de dupla até cada atleta
ter sido parceiro dos outros sete uma vez; o sorteio minimiza reencontros como
adversários. O nome não seleciona regras por si só: formação, quantidade,
agenda e pontuação são decisões explícitas.

No rodízio individual em grupos de oito, `fmt2.rotationTable='fixed_eight_ah'`
seleciona a tabela A–H para cinco ou sete rodadas por categoria, sem repetição
de parceiros. A mesma escolha vale nos modos `rotation_groups_8` e
`rotation_groups`; o segundo permite regras diferentes por categoria. Sem a
escolha, o sorteio usa a política flexível configurada. ID e nome do torneio
não selecionam a tabela em sorteios novos. Jogos já materializados permanecem
como registros oficiais e não são refeitos por essa escolha.

A [auditoria de reencontros](auditoria-limite-reencontros-rodizio.md) comprovou
que os ciclos de cinco/sete rodadas com oito pessoas mantêm cada par como
adversário no máximo duas vezes. Permitir repetição de parceiros e escolher
oito rodadas é aceito hoje e pode produzir três confrontos entre o mesmo par.
Parceiro repetido e adversário repetido são decisões distintas; o teto de
adversários e a política para combinações inviáveis ainda precisam ser fechados
na configuração, sem inferência pelo nome do torneio.

## Sorteio

O sorteio é um plano de fase, nunca um terceiro caminho de torneio. Ele pode:

1. formar equipes fixas ou rotativas;
2. criar confrontos por sorteio livre ou por clusters;
3. criar grupos Rei/Rainha de quatro participantes e os três confrontos da
   rodada;
4. registrar a política de repetição, sobras e a versão do algoritmo.

O plano usa UIDs para contas e `manualParticipantId` para convidados locais.
Nome exibido não participa de autorização, deduplicação, pareamento ou
reconciliação.

A [auditoria de homônimos na folga e no pareamento](auditoria-homonimos-folga-pareamento.md) mostra que essa última frase ainda é **contrato alvo**, não uma garantia geral da implementação: a classificação distingue UIDs, mas o gerador de rodada de Liga converte as entradas em nomes, retira ambas as pessoas com o nome escolhido para folga e pode criar slot vazio. A prova executou os motores em memória; a publicação transacional não foi exercitada.

## Eliminatória

Uma eliminatória declara a origem das vagas, a semeadura (`performance` ou
`balance`) e a política de chave quando a entrada não é potência de dois:
`repescagem`, `bye` ou `sobra_unica`. A política é confirmada antes do
primeiro sorteio e não pode ser trocada silenciosamente.

A [auditoria das duas decisões de chave](auditoria-dupla-decisao-politica-chave.md)
mostra uma divergência no pré-sorteio: com seis entradas, o painel ainda exige
`bye` ou `playin`, grava `p2Resolution`, mas o motor da eliminatória simples
desenha pela `politicaDaChave` da ficha. A escolha posterior não altera o
desenho nesse cenário. Contingências de elenco precisam ter efeito declarado
sem reapresentar a política esportiva já configurada.

A [auditoria da recomendação do pré-sorteio](auditoria-recomendacao-pre-sorteio-nash.md)
localiza duas somas ponderadas de notas fixas anunciadas como “Nash”. Uma delas
pré-seleciona a alternativa do painel; a outra marca uma opção da enquete que
o servidor preserva e mostra aos participantes. O código não calcula utilidade
individual nem melhor resposta, e a porcentagem do painel depende das opções
que restaram visíveis. Critérios e rótulos de sugestão ainda precisam de
contrato próprio, separado da validade esportiva e da escolha da organização.

A [auditoria da aplicação da enquete](auditoria-enquete-pre-sorteio-efeito.md)
mostra que apurar e executar a contingência são comandos separados: o servidor
grava `resolved:true`, mas o navegador inicia a ação depois. Repetir a apuração
devolve `changed:false` e não redespacha a ação. O contrato do pré-sorteio
precisa de alternativa válida no estado fresco e recibo recuperável do efeito.

A [auditoria da entrada tardia](auditoria-entrada-tardia-politica-chave.md) prova
outra sobreposição: o painel de inscrições abertas oferece `repescagem` ou
`bye`, mas o integrador atual segue `politicaDaChave` da fase. Com quatro
inscritos e um tardio, a escolha do painel não mudou entre inclusão e proposta
pendente. `standby` altera a regra de admissão e requer prova separada.

A [auditoria da rodada de entrada](auditoria-abertura-eliminatoria.md) separa a
formação Rei/Rainha já existente da preliminar técnica que ajusta o tamanho
da chave. A primeira pode ler inscritos ou classificados e cortar dois ou
quatro por quarteto; ainda falta uma escolha geral de tipo de confronto,
corte e destino. Toda política de chave precisa estar na fase que a executa,
inclusive quando uma rodada de formação vem antes dela.

## Legado

Campos legados são somente entrada de projeção. A tradução adiciona o contrato
canônico sem recriar rodadas, placares, duplas, jogos ou agenda. Qualquer
migração física exige censo, backup, comparação antes/depois e confirmação
explícita; a projeção por leitura continua sendo a garantia para dados que ainda
não foram materializados.

O migrador em lote imprime uma prévia sem argumentos. Para aplicar, exige o
fingerprint global dessa prévia e um arquivo JSON com aprovações individuais,
cada uma contendo `tournamentId`, `fingerprint` da entrada pendente e
`backupManifestPath` do backup operacional recém-gerado para aquele torneio.
Somente os IDs aprovados são processados. O executor verifica o SHA-256 do
arquivo de backup e a versão exata (`updateTime`, inclusive nanossegundos) do
documento pai antes de qualquer escrita; backup anterior a uma edição não
serve. Qualquer exceção no censo ou aprovação inválida aborta o lote inteiro.
Depois dessa checagem, cada torneio continua protegido por CAS e verificação
individual. O backup fotografa o documento pai e lê as subcoleções em sequência;
não é um snapshot atômico entre elas. A projeção de fases escreve apenas no
documento pai, sem tocar nas subcoleções nem nos fatos de jogo.

## Continuação do sorteio na preparação de gênero

`_maybeShowGenderDrawDialog(tId, onProceed)` retorna `false` quando a decisão
não se aplica e o chamador pode seguir. Retorna `true` quando assume a etapa
assíncrona: primeiro hidrata perfis por UID e confere os participantes de cada
categoria. Se nenhuma categoria tiver participantes conhecidos dos dois gêneros,
continua uma vez sem abrir o diálogo. Se houver uma decisão pertinente, continua
uma vez somente após confirmar e salvar a escolha no servidor.

Cancelar ou falhar a preparação/salvamento não chama `onProceed` e não inicia o
sorteio. Na falha, a tela apresenta o erro; uma nova tentativa pode reiniciar a
etapa. O retorno `true` significa que a etapa assumiu o controle, sem garantir
uma continuação quando ela foi cancelada ou falhou. Prosseguir após erro poderia
sortear com uma escolha ainda não salva. A anotação local de gênero pode ser
alterada explicitamente pela organização; a hidratação de perfil não pode
sobrescrever uma anotação com `genderSource='organizador'`.
