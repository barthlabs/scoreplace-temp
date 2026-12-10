---
name: scoreplace-editar-torneio-persistido
description: Abrir ou depurar a edição de um torneio já salvo no Scoreplace, garantindo que a ficha represente a configuração canônica persistida antes de permitir alterações.
---

# Edição de torneio persistido

Ao editar um torneio existente, a configuração confirmada no banco é a fonte da verdade. A tela de detalhes, a lista de inscritos, placeholders e resumos não substituem a ficha de configuração completa.

Antes de atribuir perda de dados ou editar o documento:

1. Leia o documento canônico no servidor, incluindo as partes físicas necessárias para remontar o agregado; identifique `updateTime` e a origem da leitura. Não confie em resumo, cache local ou objeto parcial da memória como configuração completa.
2. Compare a persistência com a ficha carregada nos campos que definem o torneio: local e quadras; categorias, limites e exclusões; datas e agenda; disputa, fases ativas e regras de cada fase; inscrições e demais opções relevantes ao problema relatado.
3. Separe explicitamente três estados: o que está salvo no banco, o que o formulário mostra depois da hidratação e o que é apenas rascunho ainda não salvo. Não trate jogadores ou placeholders visíveis como prova de que os controles de configuração também foram restaurados.
4. Se um campo persistido estiver ausente na ficha, rastreie cada porta que pode abrir o editor e o objeto que ela entrega. A leitura canônica precisa terminar antes de exibir a ficha editável; uma rota direta, botão alternativo, resumo duplicado ou montagem tardia não pode substituir os dados por defaults.
5. Se a leitura completa falhar ou faltar configuração necessária, mostre erro recuperável e não ofereça salvar defaults como se fossem os valores existentes. Nunca sobrescreva silenciosamente os dados persistidos durante a abertura, descarte ou montagem do formulário.
6. Depois de alterar código, mantenha a mesma intenção persistida ao reabrir e confira que não houve escrita no banco apenas por abrir ou descartar a edição. Em dados reais, leia antes e depois; não migre, corrija ou publique configuração real sem pedido explícito.

## Salvar antes de concluir o sorteio

- Na distribuição automática, a lista nasce com todas as categorias na ordem cadastrada, repartidas em sequência pelos dias escolhidos. Cada linha tem dia, primeiro horário, ordem e toggle Concentrar/Distribuir. `scheduleWindow.categoryWindows`, `categoryPriority` e `categoryDistribution` persistem essas escolhas; `categoryAllocation` por dia é lido como compatibilidade, mas a nova ficha grava a política por categoria. `compact` prioriza ocupar as quadras com a categoria corrente, passando sobras às seguintes; `spread` partilha quadras com as categorias seguintes prontas. A grade e a lista editam o mesmo estado: mover categoria na grade atualiza dia/início/ordem na lista, e mudar a lista recalcula a grade. Não exibir paleta de colocação nem seleção manual de quadras no modo automático. A distribuição manual anterior permanece legível em torneios que a salvaram.
- Se a abertura Rei/Rainha usa grupos oficiais já formados, a ficha registra `fmt2.eliminatoria.openingGroupSource='formed'`; não redistribua participantes nem altere os confrontos do quarteto. Com `openingGroupSource='draw'`, gere grupos pelo sorteio. A confirmação de grupos formados gera os jogos operacionais, e a classificação posterior continua dependente dos resultados.

- Enviar ou substituir o regulamento é permissão fixa da organização e dos árbitros confirmados. A ficha não apresenta escolha, não copia essa decisão em modelos e não a grava ao salvar. Um atributo legado de permissão no documento não restringe árbitros confirmados.
- Na grade de categorias, o minuto de início escolhido aparece literalmente. Categorias com o mesmo início ficam lado a lado e dividem as quadras disponíveis; a duração por fase deriva dos jogos projetados e dos tempos de jogo, chamada e aquecimento. Se faltar configuração esportiva, mantenha categoria e início visíveis, sem projetar uma duração inventada nem colocar o erro dentro do cartão; a conferência antes do sorteio faz a validação. Mais categorias simultâneas que quadras, ou quadras explícitas conflitantes, são inviáveis e não deslocam silenciosamente o início.
- Cada coluna representa uma quadra física. Uma categoria sozinha ocupa somente as quadras que seus grupos podem usar ao mesmo tempo; as demais permanecem visivelmente livres. Categorias simultâneas repartem as quadras em blocos contíguos e a lateral ou o controle do cartão permite ajustar a divisão, como 3+3 ou 4+2 em seis quadras. A eliminatória pode começar quando termina a abertura da própria categoria, sem esperar categorias ainda em curso. Quadras livres não alocam automaticamente uma categoria que ainda está na paleta.
- O arrasto sugere visualmente início do dia, início junto de outra categoria ou logo após o término calculado dela; a escolha após o término fica gravada como relação de ordem e é reajustada quando a projeção muda. Fora do raio magnético, preserve o minuto escolhido. Quadras fixadas não podem deixar outra categoria simultânea sem quadra livre.

- A grade de categorias configurada na ficha é a fonte da conferência no pré-sorteio. A ficha usa `scheduleWindow.categoryWindows`, `categoryDistribution`, `categoryCourts` e `interleavedPlan`; o pré-sorteio apresenta a mesma alocação e o sorteio consome o plano confirmado. Não substitua essa grade por lista de controles por categoria ou por cálculo separado.
- No painel de distribuição de grupos da grade ampla, o organizador escolhe dia, minuto inicial e quadras de cada grupo. Grupos de categorias diferentes podem começar juntos em quadras distintas; grupos seguintes entram nas quadras liberadas. O modelo `interleavedPlan.groupAssignments` v3 conserva essas escolhas ao salvar e reabrir e valida as reservas antes do sorteio. A eliminatória começa assim que a abertura da própria categoria termina e encontra quadra livre. Horários informados como exemplo de um evento são cenário de teste, não valores gravados diretamente no torneio.
- Dia e início são escolhas editáveis; término por categoria é projeção de jogos, tempo por jogo, chamada, aquecimento e quadras. Mudança do início geral acompanha apenas janelas vinculadas ao início geral anterior. Teste o fluxo editar → salvar → reabrir → pré-sorteio → sortear, inclusive categorias simultâneas e várias gravações de rascunho na mesma sessão.

- `Salvar` numa edição existente pode registrar uma intenção incompleta em `editorDraftV1`, sem promover `fmt2` ou `phases` para a configuração ativa. O rascunho deve sobreviver à reabertura, usando a leitura fresca do root como base para a ficha.
- A previsão vista pela organização pode projetar a edição guardada, com título próprio; leitores públicos continuam vendo apenas o formato ativo até que uma edição válida seja promovida. Ao diagnosticar contagens divergentes, compare ambos os estados e os cortes por categoria antes de atribuir erro à matemática.
- O botão Salvar grava a edição incompleta sem modal ou faixa de “rascunho salvo”. Na conferência do pré-sorteio, mostre a pendência em termos dos controles que a resolvem. Para “Cruzar grupos”, explique classificatória, disputa em duplas, rodízio, classificação por grupo e chave simples; permita ao organizador trocar explicitamente o tipo de sorteio. Não escolha por ele.
- Um rascunho salvo não é um torneio pronto para sortear. As portas de sorteio e ensaio devem recusá-lo; a promoção da configuração completa remove o rascunho na mesma transação com comparação da revisão.
- Nunca trate um erro de compilação como licença para sobrescrever a configuração ativa com defaults. A callable de rascunho só recebe campos declarativos permitidos, sem inscritos, credenciais, mídia ou resultados. Teste reabertura, revisão concorrente e preservação diante de escritores integrais do root.

## Contrato das rotas de edição

- Toda entrada (lista, detalhe, regulamento, link direto e refresh) passa pelo wrapper `_openEditTournamentFresh` e por `_ensureTournamentLoaded(id, callback, true)`. O callback entrega o documento que a ficha e o montador `fmt2` usam; `_findTournamentById` nunca fornece dados para hidratar ou autorizar a edição.
- No link direto ou refresh, inicialize o modal sob demanda com `_garanteModal('modal-create-tournament')` antes de verificar `_openEditTournamentFresh`: o wrapper nasce dentro do setup do modal. A ausência inicial do wrapper não significa perda de configuração no banco.
- O formulário editável só pode aparecer quando o marcador e o ID do documento recém-lido correspondem exatamente ao ID da rota. Sem esse par, mostre carregamento; em falha, mostre erro recuperável sem defaults.
- Uma leitura pendente para o mesmo ID não deve gerar uma segunda leitura. Respostas atrasadas após saída da rota são descartadas por token e não podem navegar de volta nem limpar o estado de uma tentativa mais nova.
- Limpe o par após hidratação, falha, negação de acesso e saída da rota. Reabrir o mesmo ID requer leitura fresca.
- Mantenha uma única definição efetiva de `openEditModal`; definições que sobrescrevem umas às outras podem reintroduzir a leitura do resumo e devem encaminhar ao mesmo wrapper.

Consulte `scoreplace-generalizar-torneios` para garantir que a decisão continue configurável e que a criação, edição, templates, cliente e servidor compartilhem a mesma intenção. Em particular, `fmt2` é a intenção esportiva; fases compiladas e campos de topo são projeções, não devem sobrescrever uma intenção válida durante a leitura.
