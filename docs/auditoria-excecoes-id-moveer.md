# Auditoria de decisões selecionadas pelo ID do MOVEER

Leitura estática de `js/` e `functions-autodraw/` em 07/12/2026, excluindo cópias geradas em `vendor/` e arquivos de teste. Esta é uma lista do ID desse evento, não um censo de todos os IDs especiais do Scoreplace. Nenhum dado real foi alterado.

## Regras de produto que precisam virar configuração

| Local | Decisão hoje selecionada pelo ID | Campo ou capacidade a especificar |
| --- | --- | --- |
| `functions-autodraw/index.js` (desempate de títulos) | A leitura histórica ainda define o corte do segundo lugar quando falta `fmt2.titleRankingAwards` | A lista configurável já define as posições premiadas e as fronteiras do desempate em novos torneios; falta migrar o documento histórico. |
| `js/views/tournament-titles.js` | Na ausência de políticas explícitas, conserva “Rei” e “Príncipe” e a conversão histórica da dupla campeã selecionada por ID e prefixo da categoria | `fmt2.titleRankingAwards` e `fmt2.finalPairIndividualAwards` já permitem configurar as duas decisões em qualquer ID; falta migrar o documento histórico antes de remover os fallbacks. A exibição de `titleAwards` persistidos em `js/store.js` já não depende do ID. |
| `js/domain/regulation-upload-policy.js` | Na ausência do campo, conserva o acesso de árbitro confirmado ao envio de regulamento no ID histórico | `regulationUploadPolicy` já configura a permissão em qualquer ID na criação, edição, cliente e servidor; falta migrar o documento histórico para retirar o fallback. Contrato em [spec-permissao-regulamento.md](spec-permissao-regulamento.md). |

## Apresentação e operação próprias do evento

`js/views/tv-live.js`, `js/views/tv-layout-editor.js`, `js/views/tournaments.js` e `js/views/dashboard.js` ainda selecionam arte, patrocinadores, layout ou cartão visual pelo ID. O conteúdo visual pode ser dado do evento, mas o mecanismo de seleção deve aceitar a configuração de qualquer organizador e validar os recursos enviados. [spec-identidade-visual-torneio.md](spec-identidade-visual-torneio.md) delimita essa decisão. A rotação genérica de patrocinadores usa a duração de cada tela; o ciclo adaptado às quadras ocupadas é outra política ainda vinculada ao ID, descrita em [spec-patrocinadores-tv.md](spec-patrocinadores-tv.md). A ocultação editorial de resultados agora lê `tvResultVisibility` em qualquer ID; só a ausência do campo no documento histórico conserva o filtro anterior. Ver [spec-resultados-tv.md](spec-resultados-tv.md). `js/views/rules.js` seleciona HTML de um regulamento específico por ID e hash do arquivo; a apresentação documental está em [spec-apresentacao-regulamento.md](spec-apresentacao-regulamento.md).

`functions-autodraw/index.js` também contém `importExternalOfficialDraw`, uma operação administrativa restrita a esse ID e ao proprietário. Ela é uma autorização de importação delimitada, não um formato de torneio; remover ou generalizar exige decisão e auditoria de segurança próprias.

## Ordem segura da correção

1. Congelar os documentos e planos publicados afetados, com censo, cópia verificável e casos de equivalência. A leitura estática não prova quais exceções ainda são usadas em produção.
2. Definir campos genéricos e a validação do servidor para cada decisão esportiva ou permissão. Gerar dois torneios sintéticos de IDs e nomes distintos com configuração igual e comparar agenda, confrontos, títulos e acesso.
3. Traduzir a configuração do evento existente sem alterar jogos ou resultados; verificar assinatura, partidas e permissões antes e depois. Retirar os seletores por ID somente depois dessa prova.

As janelas, a distribuição, as relações de horário, as quadras permitidas por categoria/dia e as reservas de abertura simultâneas já são opções genéricas da agenda. `categoryOpenings` fixa o minuto e as quadras das primeiras reservas sem deduzir horários de nomes. A seleção por ID na geração de novas propostas saiu em 07/12/2026. Planos `schema:2` anteriores, sem `schedulePolicyVersion`, continuam interpretados pelo contrato histórico; uma configuração que os invalide precisa de revisão explícita da grade. Esta mudança não migra dados reais nem retira os demais seletores da tabela.

A seleção da tabela A–H pelo ID também saiu da montagem de novos sorteios. O organizador pode escolher `fmt2.rotationTable:'fixed_eight_ah'` tanto no rodízio de oito quanto no rodízio por categoria, sujeito às regras de oito pessoas, cinco ou sete rodadas e parceiros não repetidos. Partidas já sorteadas não são refeitas; o ramo de leitura de `rotationTemplate:'moveer-2026'` continua para documentos que tragam explicitamente esse campo. Não houve migração de configuração ou de partidas reais.

A exibição de títulos de categoria usa o prêmio persistido (`titleAwards`) em qualquer torneio de contrato 2, sem selecionar pelo ID. A atribuição de títulos e as fronteiras de desempate já possuem políticas configuráveis; a seleção por ID permanece apenas como compatibilidade de documentos sem essas políticas. [spec-premiacao-configuravel.md](spec-premiacao-configuravel.md) delimita a migração pendente.

O cartão de data deixou de exigir o ID do MOVEER para projetar o término. `endTimeEstimated:true`, configurado ao deixar a hora final em branco, aciona `estimateOperation` em qualquer torneio cuja classificatória de grupos tenha grade projetável; com jogos concluídos, o cartão mostra o último resultado real. A conversão de resultados e do relógio usa o fuso declarado ou resolvido das coordenadas/texto do local, sem recorrer ao perfil de quem consulta; sem fuso do evento, mantém o padrão histórico de São Paulo. `venue-geo-core.js` carrega com `defer` depois do módulo do cartão e antes de `main.js`; o resolvedor é consultado somente ao renderizar, com guarda para ausência. Falha ou ausência de grade conserva a data salva. A mudança não configura a ordem visual do card nem garante previsão para modalidades que o estimador ainda não cobre, como competição por times.
