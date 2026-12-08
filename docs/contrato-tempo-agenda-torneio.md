# Contrato transversal proposto: tempo da agenda do torneio

Síntese em 08/12/2026 das auditorias de [fuso derivado do perfil](auditoria-fuso-derivado-do-perfil.md), [fuso da janela](auditoria-fuso-janela-agenda.md), [data sem fuso na escrita](auditoria-horario-sem-fuso-agenda.md) e [ordem do próximo jogo](auditoria-proximo-jogo-timestamp.md). Explicita a especificação necessária para o organizador configurar a agenda de qualquer torneio. Não é aprovação de nova tela nem prova de implementação completa.

## Vocabulário e fonte de cada decisão

| Conceito | Unidade e autoridade propostas | Estado observado |
| --- | --- | --- |
| Fuso do torneio | Identificador IANA efetivo associado ao **torneio**. Local, coordenadas e perfil podem sugerir o valor inicial; a escolha salva deve guiar todas as leituras. | O resolvedor reconhece `t.timeZone`, local e perfil. Sem fonte própria, servidor usa perfil atual do criador e cliente de propostas usa perfil do usuário atual. Não foi localizada gravação explícita de `timeZone` na ficha de criação. |
| Dia civil do evento | `YYYY-MM-DD` interpretado no fuso do torneio; não é a data UTC do instante nem a do aparelho. | `scheduleWindow.days[].day` e `m.requiredDay` guardam dia. Guardas de rascunho e edição calculam o dia em São Paulo. |
| Janela e hora de parede | Início/fim por dia e categoria, com quadras e duração, convertidos no fuso do torneio antes de comparar instantes. | `scheduleWindow` expressa a escolha; `_schJanelaTorneio` converte com `-03:00` fixo. |
| Horário do jogo | Instante canônico com offset/UTC explícito em `m.scheduledAt`; `scheduledKind` distingue estimativa, escolha da organização e consenso. | Clientes examinados emitem ISO; a porta genérica aceita texto sem fuso e o conserva. |
| Revisão e fato publicado | Alteração de fuso, dia, janela ou horário após sorteio é comando com prévia de impacto, guarda de jogos imutáveis e recibo. | Há `scheduleRevision` e guardas, mas a mutabilidade da decisão de fuso não foi localizada como contrato único. |

## Regras a comprovar de ponta a ponta

1. **Decisão única de fuso.** Na criação/edição, a organização vê fuso sugerido, origem e hora local que será usada; pode confirmar ou escolher fuso válido. O torneio persiste o valor efetivo. Mudança posterior de cidade/perfil pessoal não recalcula agenda existente.
2. **Conversão única.** Planejador, janela, `requiredDay`, propostas, rascunho, edição, chave, TV, dashboard e operação consultam o mesmo fuso. Dia civil e hora de parede viram um instante por regra estável, inclusive em mudança sazonal.
3. **Instante inequívoco.** Portas de escrita recusam `scheduledAt` sem offset ou recebem dia/hora/fuso separados e convertem no servidor. O jogo persiste ISO/UTC canônico. `scheduledKind` não muda o instante, só proveniência e política de substituição.
4. **Mutabilidade explícita.** Antes de mudar fuso ou janela após publicação, mostrar jogos, dias e reservas afetados. Jogo disputado preserva o instante histórico; replanejamento futuro tem revisão e recibo, sem efeito colateral de editar local/perfil.
5. **Compatibilidade histórica.** Torneio sem fuso próprio não recebe nova interpretação automática. Migrar exige identificar a regra usada quando os horários foram publicados, preservar instantes e registrar fuso estável para novas leituras.

## Matriz mínima de aceitação

| Cenário | Resultado exigido |
| --- | --- |
| Dois torneios com elencos e escolhas iguais, nomes/IDs diferentes | Mesma agenda e guardas de dia/horário. |
| 19h em São Paulo e 19h em Manaus | Instantes diferentes, ambos dentro da respectiva janela 19h–20h. |
| 23h15 em Manaus, já dia seguinte em São Paulo | Continua pertencendo ao `requiredDay` de Manaus. |
| Data sem fuso enviada à porta | Recusa específica ou conversão explícita pelo fuso persistido, nunca pelo ambiente de execução. |
| Criador altera perfil; outro usuário abre propostas | Mesmo fuso e instantes publicados antes/depois. |
| Evento em zona com mudança sazonal | Hora inexistente/duplicada recebe diagnóstico e decisão explícita. |
| Torneio histórico com horário publicado | Reabertura e modelo não reescrevem instante por novo fuso inferido. |

O objetivo de agenda configurável vem das decisões do proprietário; armazenar o fuso IANA efetivo é uma **especificação proposta a partir das inconsistências observadas**. A apresentação dos controles pertence ao design system ainda a desenhar. A implementação precisa atravessar ficha única, validação, servidor, reabertura, modelo e leitores; as provas atuais cobrem os elos indicados em cada auditoria.
