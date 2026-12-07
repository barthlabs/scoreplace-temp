---
name: scoreplace-generalizar-torneios
description: Aplicar a direção permanente do Scoreplace em qualquer mudança de criação, sorteio, pontuação, agenda, operação, classificação ou apresentação de torneios. Transforme o ajuste pedido para um evento em comportamento configurável e reutilizável no produto.
---

# Direção de produto para torneios

O proprietário está desenhando o Scoreplace por meio de torneios reais. Em toda tarefa que altera comportamento de torneio, trate o evento citado como caso de uso e prova. A entrega deve funcionar em outros torneios com a mesma configuração, mesmo quando o pedido não disser novamente “generalize”. Dados próprios do evento, como elenco, placares, artes e regulamento, continuam específicos.

Antes de editar, localize a fonte atual da decisão no configurador, no modelo persistido, nos consumidores web/servidor e nos templates. Reaproveite uma capacidade existente quando ela já cobrir o pedido. Se faltar, adicione a opção que o organizador precisa escolher, valide combinações impossíveis e conecte a escolha ao comportamento real. Não introduza seleção de regras por nome ou ID de torneio; uma exceção histórica necessária deve ter escopo e caminho de saída explícitos.

Quando o usuário disser que um ajuste ficou certo, registre o padrão no código ou no componente compartilhado e nos testes relevantes durante o mesmo trabalho. Ao criar ou copiar um template, confira que ele preserva as novas opções e deixa o organizador revisá-las antes de salvar. Não copie participantes, resultados, IDs ou dados reais do evento modelo.

Verifique o caminho completo no exemplo original e em outro torneio com nome e configuração próprios. Para decisões de jogo, prove configuração → sorteio → partida/placar → classificação → avanço/encerramento, conforme o trecho afetado. Preserve torneios publicados e regras históricas segundo `CLAUDE.md`; não altere dados de produção por inferência.

Só declare o ajuste concluído quando puder mostrar onde o organizador o configura e demonstrar que um novo torneio reproduz o comportamento sem edição específica de código. Se houver trabalho de produto ainda pendente, identifique exatamente a opção ou o consumidor que falta.

Para agenda, rastreie categoria e dia, horário de início e fim, quadras, duração de jogos, precedência entre fases, preferência por concentração ou distribuição, proposta automática, capacidade e publicação. Compare o editor de torneio, a grade de fases e a agenda operacional: uma janela salva que é ignorada ou apagada pela proposta não é uma opção funcional. O aviso de excesso precisa dizer onde falta tempo e quais alterações viabilizam a programação, sem ampliar silenciosamente o período escolhido. Teste dois torneios sintéticos com IDs e nomes distintos e configuração idêntica.

Na agenda datada nova, `scheduleWindow.categoryWindows` restringe faixas por categoria/dia e `categoryDistribution` escolhe `compact` ou `spread` por categoria. A grade `schema:2` com `schedulePolicyVersion:1` incorpora as escolhas na assinatura e calcula capacidade antes do sorteio; `categorySchedule.slots` restringe os dias quando existir. Plano anterior sem essa marca conserva sua interpretação histórica e não é regravado ao editar outro campo. Nunca limpe `categoryWindows` só porque a grade visual foi tocada. Um rascunho que extrapola a faixa pode ser exibido com déficit e alternativas, mas não pode ser sorteado como agenda viável. A compatibilidade por ID do torneio histórico só sai após censo e migração dos dados reais.

Consulte `docs/spec-agenda-configuravel.md` antes de ampliar a agenda. Ela distingue o contrato implementado das lacunas: precedência entre categorias, objetivo da sugestão de horários, simulação de dias adicionais e saída das exceções históricas. Não apresente faixas iguais como garantia de início ou fim simultâneo.
O alinhamento explícito agora usa `scheduleWindow.categoryTimingGroups`: a igualdade refere-se ao primeiro início ou último término dos jogos da categoria no dia, não a faixas iguais. `timingViolations` e `assessCapacity` verificam a proposta e a agenda operacional; uma busca limitada que não encontrou grade não prova impossibilidade. Grupo novo exige plano `schedulePolicyVersion:1`, e grupos vazios não mudam a assinatura de planos existentes.

Pendência conhecida em dezembro de 2026: a tabela fixa A–H já tem escolha explícita `fmt2.rotationTable='fixed_eight_ah'`, compilada para a fase e copiada pelo template. A injeção histórica `moveer-2026` por ID em `js/views/tournaments-draw.js` continua como compatibilidade até leitura e eventual migração segura do documento real. Outras regras por ID ainda existem em agenda, títulos e apresentação. Não declare a generalização de todo o torneio concluída por causa desta opção de rodízio.
