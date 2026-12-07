---
name: scoreplace-reconstruir-especificacoes
description: Reconstruir especificações do Scoreplace a partir de código, contratos, testes, histórico e decisões do proprietário. Use em auditorias de arquitetura, requisitos, cobertura e divergência entre intenção e implementação.
---

# Reconstrução de especificações do Scoreplace

Fixe o commit examinado. Inventarie os módulos próprios e registre quais foram examinados; identifique artefatos gerados e bibliotecas externas pela origem e pelo contrato que o Scoreplace usa. Examine decisões históricas quando explicarem o comportamento atual, sem transformar cada versão antiga em requisito vigente.

Para cada requisito, separe **intenção aprovada**, **comportamento observado**, **prova** e **lacuna**. Vincule a afirmação aos trechos de código, dados, telas e testes relevantes. Um teste que passa confirma apenas seu caso; código existente não aprova a própria regra. Marque explicitamente os pontos ainda sem decisão do proprietário e as contradições entre contratos.

Ao declarar uma proteção ausente ou uma contradição entre tela e servidor, execute um contraexemplo sintético no ponto autoritativo sempre que possível. Registre payload, configuração, resultado e alcance da prova: teste de núcleo em memória não é teste de transação, Rule, dispositivo ou produção. Verifique todas as portas da mesma operação, inclusive aprovação, correção, fila e clientes antigos; um filtro da tela não prova validação no servidor. Não transforme a reprodução de uma falha em uma correção de código antes de fechar o contrato do domínio.

Ao auditar capacidades de torneio, rastreie a opção configurável pelo organizador até persistência, validação, sorteio, placar, classificação, avanço, template e dados históricos. Trate eventos reais como casos de prova, nunca como seletores de regra. Não conclua que uma capacidade é geral por funcionar apenas num evento ou depois de aplicar um template.

O fluxo anterior de decisões do organizador foi rejeitado. A seção de `docs/contrato-fases-e-sorteios.md` está marcada como pendente; não derive a nova ordem do código. A sequência e a apresentação serão construídas com o proprietário durante o design system. O inventário pode registrar capacidades e dependências sem antecipar essa decisão.

Mantenha um registro de cobertura por módulo e commit para permitir auditoria incremental. Registre divergências com evidência e teste capaz de detectá-las. Quando uma decisão aprovada mudar um padrão reutilizável, atualize o contrato, a skill pertinente, o código compartilhado e os testes no mesmo trabalho; mudanças em produção e publicação seguem seus gates próprios.

Use `docs/especificacao-fundadora-scoreplace.md` como índice da reconstrução do produto inteiro e `docs/mapa-rastreabilidade-capacidades.md` para os elos de torneio. Durante a etapa de engenharia reversa, registre uma falha localizada como divergência com prova e siga o inventário dos demais domínios; não converta a auditoria em uma sequência de correções de código antes de completar o contrato pertinente. Documentos históricos datados são evidência, não estado atual: revalide cada afirmação importante no commit examinado. Trate partidas casuais, presença, locais e perfil/estatísticas como áreas próprias ainda que o pedido tenha surgido de um torneio.

Ao encontrar uma spec antiga que chama uma capacidade atual de “futura”, reconcilie o estado no próprio documento e vincule a auditoria nova. Teste separadamente fonte persistida, projeção de leitura e comando de escrita: um recibo ou array de compatibilidade não é segunda autoridade. Se uma decisão atravessar domínios, como inscrição → presença → sorteio, registre a fronteira e uma matriz de estados pendente em vez de presumir que o mesmo rótulo implica o mesmo fato.

Para permissões, compare o mesmo papel e estado em Rules, Functions, domínio puro e interface. Identifique relação canônica e listas derivadas, quem as recalcula e quais portas aceitam projeção antiga. Use UIDs sintéticos para provar divergências entre predicados; não trate um comentário histórico ou teste de uma só porta como contrato atual. Separe autorização para ler, configurar, operar, arbitrar, corrigir e transferir cargos.

Para persistência, reconstrua o agregado lógico antes de comparar caminhos: raiz, subcoleções, recibos e índices derivados podem conter projeções diferentes do mesmo evento. Determine qual fonte comanda cada fato e quais leituras precisam hidratar partes físicas; confira delta, contador, instante, limite e atualização de leitores em todas as portas de escrita. Um desenho antigo de arquitetura é intenção datada: confronte suas etapas e promessas de escala com o código e com testes executados no commit examinado.

Ao avaliar reenvio e concorrência, distinga UUID da intenção, hash do payload, recibo atômico, protocolo para cliente legado e atualização visual após replay. Registre retenção do recibo e cobertura por operação; um comando idempotente não torna automaticamente idempotentes as demais callables. Simule perda de resposta depois do commit e colisão de UUID sempre que a fronteira autoritativa for executável localmente.

Em visibilidade, faça uma matriz separada de consulta/lista, abertura direta por ID e leitura de cada subcoleção. Compare os textos da ficha e do cartão com as Rules, inclusive estados históricos sem flags. Não infira confidencialidade de uma lista que esconde o item: uma Rule de `get` pode permitir acesso por link. Confirme a política de migração antes de mudar a interpretação de documentos legados.

Ao auditar categorias, consulte `docs/contrato-identidade-categoria-configuracao.md`. Não conclua que um ID estável na inscrição estabiliza limites, preços, agenda ou regras esportivas: alguns mapas e arrays ainda usam rótulos. Para renomeação, remoção, divisão ou reutilização em modelo, confira cada porta que altera definições, as referências de todas as políticas e os fatos já materializados. Uma guarda que bloqueia um preço órfão não migra o preço automaticamente. Prove alterações de rótulo com o mesmo ID no núcleo e depois na transação, sem inferir correspondência por semelhança de texto.

Para edição, use `docs/contrato-mutabilidade-configuracao-torneio.md`: um campo aceito na ficha pode ser congelado por cobrança, chave, fase futura materializada ou encerramento. Diferencie reenvio igual de mudança real, rascunho de publicação e revisão futura de alteração retroativa. Confira gates em toda porta de escrita; `_CONFIG_ESTRUTURAL` e `status` isolados não são a especificação completa.

Para sorteio em revisão, consulte `docs/auditoria-rascunho-publicacao-chave.md`. Verifique separadamente o marcador público, o cofre privado, a agenda do rascunho, a edição da configuração e a Function que publica. Um gate de cobrança ou janela não demonstra que confrontos ainda correspondem à configuração esportiva; prove com alteração sintética entre gerar e publicar. Diferencie ausência de assinatura localizada de prova de publicação incorreta.

Para placar e correção, consulte `docs/spec-resultado-oficial.md`, `docs/auditoria-validacao-placar.md` e `docs/contrato-derivados-resultado-oficial.md`. Trace jogo físico, classificação/avanço, desempate, título, quadra, auditoria, recibo, outbox, resumo e histórico; marque quais efeitos são do mesmo commit e quais vêm depois. Um erro registrado em `phaseTieAutoError` não é desempate concluído, e um resumo atrasado não é segunda fonte de placar. Teste reabertura com e sem descendente jogado e idempotência da correção.
