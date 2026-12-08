# Catálogo das decisões configuráveis do organizador

Reconstrução em 07/12/2026. Este catálogo é um recorte verificável, **não um censo exaustivo nem uma ordem de telas ou passos**: o fluxo anterior foi rejeitado pelo proprietário e será desenhado com ele no design system. Ele enumera decisões independentes ou condicionais, sua fonte observada e a prova que falta para o organizador poder reproduzir um comportamento sem pedir alteração de código. Nomes de torneios são exemplos e possíveis modelos editáveis, nunca seletores de regra.

## Participação e escopo

| Decisão | Quando faz sentido | Fonte observada | Estado verificável |
| --- | --- | --- | --- |
| Disputa individual ou em dupla | Toda configuração esportiva; modalidade restringe opções válidas | `fmt2.disputa`, esporte, `teamSize`, `enrollmentMode` | Compilador e validador têm a escolha. Espelhos e legado exigem reconciliação na [ficha única](spec-fronteira-configuracao-torneio.md). |
| Categorias ou disputa geral | Ao definir quem se inscreve e como se separam vagas, jogos e títulos | `categoryDefinitions`, `combinedCategories`; inscrição por `categoryId` | Disputa geral sorteia em memória, mas rigor oficial exige categoria tipada e a sentinela de ausência tem dois sentidos. [Auditoria](auditoria-torneio-sem-categorias-rigor.md). |
| Elegibilidade, limite, espera e rigor | Quando a inscrição é aberta, por categoria ou geral | `registrationSettings`, `rigor`, `maxParticipants*`, registros canônicos | Decisão distribuída entre porta canônica e caminhos legados; pedido multcategoria pode pôr todas em espera. [Contrato](contrato-categorias-e-elegibilidade.md), [espera](auditoria-espera-categorias-paralelas.md). |
| Dupla formada antes ou durante o torneio | Se a disputa exige dupla; autor e momento da formação importam | `fmt2.formacaoDupla`, `manualPairingPolicy`, `parceria`, inscrição/pareamento | Há formação manual, sorteada e rotativa em caminhos diferentes. Com dois grupos, a validação aceita três parcerias que o compilador troca por `fixa`; a [auditoria da escolha incompatível](auditoria-escolha-incompativel-normalizada.md) delimita a perda da intenção. Não inferir que um toggle cobre todas as fases e inscrições. |
| Times que agregam duplas/categorias | Se o organizador opta por competição de times | `fmt2.teamCompetition` e `classificationUnit`/`aggregation` | Há escolhas explícitas; título, reabertura e espelhos ainda precisam de prova integral. [Spec](spec-classificacao-times.md). |

## Classificatória e progressão

| Decisão | Quando faz sentido | Fonte observada | Estado verificável |
| --- | --- | --- | --- |
| Ter ou não classificatória | Toda configuração; a eliminatória pode receber inscrições diretamente | `fmt2.classifAtiva`, `phases[]` compiladas | Escolha existe. A fase desligada conserva opções internas para possível religamento; não devem produzir jogos enquanto inativas. As duas fases desligadas passam no validador e são convertidas em eliminatória direta. [Auditoria](auditoria-opcoes-fases-normalizadas.md). |
| Formação inicial de grupos | Se a classificatória usa grupos | `fmt2.grupos`, `groupFormation`, regras por categoria | Grupo comum nasce uma vez; critérios por número ou tamanho existem. [Reagrupamento](auditoria-reagrupamento-classificatoria.md). |
| Formar novos grupos a cada rodada | Se a disputa pede reagrupamento entre rodadas | Requisito do proprietário; Rei/Rainha tem `t.rounds[].monarchGroups` | **Capacidade geral não demonstrada.** Clusters por ranking só alteram pareamento, e `groupAlternation` distribui quadras. [Reagrupamento](auditoria-reagrupamento-classificatoria.md). |
| Quantidade, cadência e sorteio das rodadas | Se há classificatória por rodadas | `fmt2.rodadas`, `phases[].rounds`, agenda, `t.matches`/`t.rounds`/`phaseRounds[i]` | Configurável, mas os armazenamentos não têm guarda uniforme: três rodadas tagueadas foram dadas como completas após a primeira. A rodada extra posterior escreve no escopo errado. [Estados](spec-estados-transicoes-fases.md). |
| Formação dos confrontos | Em grupos ou rodadas, conforme o formato | `fmt2.classificationPairing`, `parceria`, `rotationTable` | Ranking/clusters, sorteio livre e tabelas específicas existem; a política de limite de adversários não é escolha independente. [Auditoria](auditoria-limite-reencontros-rodizio.md). |
| Super 8 ou Rei/Rainha | Quando quantidade e composição permitem a variante escolhida | `fmt2.parceria`, `superEightDrawMode`, regras de rodízio | Variantes técnicas existem; não são tipos de fase nem nomes de torneio. `super_eight` desliga a eliminatória, enquanto `rotation_groups_8` a conserva; falta fechar a correspondência com o requisito de produto. [Auditoria](auditoria-opcoes-fases-normalizadas.md). |
| Corte após cada etapa | Se o organizador quer rodadas sucessivas com menos elegíveis | Requisito do proprietário; `fmt2.classificados` corta para a fase seguinte | **Série de cortes intermediários não compilada pela ficha.** `rodadas.n` repete confronto, não representa seleção por etapa. [Progressão](spec-progressao-rodadas-classificatorias.md). |
| Critério de classificação, folga e desempate | Se resultados precisam ordenar pessoas/equipes | `fmt2.classifScope`, `rankingSitOutScoring`, `tieResolution`, `tiebreakers` | Há decisões parciais; critérios e identidade precisam atravessar grupos, fase seguinte e títulos. [Identidade](auditoria-identidade-classificacao-congelada.md), [estados](spec-estados-transicoes-fases.md). |

## Eliminatória e resultado

| Decisão | Quando faz sentido | Fonte observada | Estado verificável |
| --- | --- | --- | --- |
| Ter eliminatória e origem das vagas | Após classificatória ou diretamente da inscrição | `fmt2.eliminatoria.ativa`, `origem`, `source.mapping` | Ambas as topologias compilam para combinações válidas; `super_eight` literal desliga a eliminatória solicitada e as duas fases desligadas viram eliminatória direta. [Auditoria](auditoria-opcoes-fases-normalizadas.md). |
| Rodada inicial de formação/corte/destino | Se a chave requer uma etapa antes dos confrontos finais | `fmt2.eliminatoria.openReiRainha` para uma variante | Rei/Rainha existe antes ou depois da classificatória; **entrada genérica** com outros confrontos e destinos não está especificada/implementada de ponta a ponta. [Auditoria](auditoria-abertura-eliminatoria.md). |
| Quantos passam e a quais chaves | Se há corte ou linhas paralelas | `classificados`, `classifScope`, `lineAssignment`, `lineRankRanges`, `bestNextByGroup` | Algumas combinações são compiladas; mudanças de rótulo de categoria podem alterar a cota aplicada. [Auditoria](auditoria-cota-classificados-renomeacao-categoria.md). |
| Política da chave e semeadura | Se as vagas não formam potência de dois ou exigem distribuição | `fmt2.eliminatoria.politicaDaChave`, `formacao`, `semeadura` | A política chega ao motor, mas painéis de pré-sorteio e entrada tardia ainda gravam decisões paralelas sem efeito demonstrado na chave. [Auditoria](auditoria-dupla-decisao-politica-chave.md). |
| Contingência de elenco no pré-sorteio | Quando o elenco não permite executar o plano sem decisão adicional | `p2Resolution`, enquetes de sorteio e políticas já salvas | O painel pré-seleciona uma alternativa por notas fixas e a enquete transmite um selo de recomendação aos participantes. Nenhuma delas substitui a política esportiva persistida; critérios e rótulo da sugestão não estão aprovados. [Auditoria](auditoria-recomendacao-pre-sorteio-nash.md). |
| Pontuação própria por fase | Se classificatória, abertura e eliminatória usam regras diferentes | `t.scoring`, `fmt2.eliminatoria.scoring`, `phases[].scoring` | A eliminatória aceita pontuação própria; a abertura Rei/Rainha herda a inicial. Validar o placar oficial continua necessário. [Spec](spec-resultado-oficial.md). |
| Pendente, correção e encerramento | Ao jogar e publicar qualquer fase | Resultado físico, `phaseGroupStandings`, `phaseCategoryMaterialized`, títulos | Contrato transversal separa jogo, conclusão, chave prevista e ativada; correção após publicação exige revisão explícita. [Estados](spec-estados-transicoes-fases.md). |

## Operação e reutilização

| Decisão | Quando faz sentido | Fonte observada | Estado verificável |
| --- | --- | --- | --- |
| Dias, faixas, quadras e distribuição entre categorias | Se existe agenda e capacidade de quadras | `scheduleWindow`, janelas por categoria, plano de grade | Há sugestões e validações, mas referências por rótulo e projeções diferentes ainda divergem. [Agenda](spec-agenda-configuravel.md). |
| Concentrar ou espalhar categorias e avisar inviabilidade | Se várias categorias dividem tempo/quadras | Preferências e projeção de agenda | Direção do proprietário; objetivo de “melhor horário” e alternativas concretas não têm contrato completo para toda configuração. [Agenda](spec-agenda-configuravel.md). |
| Acesso, regulamento, TV e apresentação | Após definir público e operação do torneio | Campos de visibilidade, `regulationUploadPolicy`, `tvResultVisibility`, identidade visual | Controles existem em partes; salvar visual/TV junto de regra esportiva na ficha pode deixar a segunda sem persistência. [Salvar](auditoria-salvamento-ficha-unica.md). |
| Preço e cobrança | Se há inscrição paga ou taxa do torneio | `pricing`, inscrições, cotação de taxa | Obrigações existentes não podem ser recalculadas só pelo preço atual; são fluxos financeiros distintos. [Cobrança](spec-cobranca.md). |
| Salvar/reabrir modelo editável | Quando se quer repetir decisões sem copiar jogos, pessoas e datas | Modelo da ficha, modelo da lista, `fmt2` | Os dois escritores copiam conjuntos diferentes; nenhum preserva a agenda. [Modelos](auditoria-modelos-projecao-configuracao.md). |

## Regra de conclusão de uma decisão

Uma linha só passa a **configurável para qualquer organizador** depois de demonstrar: controle inteligível na ficha única; valor e ausência/default definidos; validação na criação e edição; compilação e consumo no servidor; reabertura sem deriva; modelo editável; mutabilidade após fatos publicados; e provas com dois IDs sintéticos e variantes relevantes. A presença de uma chave em `fmt2`, de um controle visual ou de um teste do núcleo isolado comprova apenas aquele elo. O [mapa de capacidades](mapa-rastreabilidade-capacidades.md) mantém as trilhas detalhadas e os níveis de evidência.
