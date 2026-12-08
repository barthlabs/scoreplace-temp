# Fuso derivado do perfil não fixa a decisão do torneio

Passagem dirigida em 08/12/2026, com torneio e perfis sintéticos. Complementa a [auditoria da janela operacional](auditoria-fuso-janela-agenda.md). Não houve consulta a contas ou torneios reais nem alteração de produto.

## Caminhos localizados

`functions-autodraw/agenda-core.js::resolverFuso` aceita `t.timeZone`/aliases declarados, depois tenta coordenadas e texto do local, e por fim usa `perfilOrganizador.timeZone` ou cidade. `functions-autodraw/index.js::_fusoDoEvento` resolve primeiro com o torneio; se isso falhar, lê o perfil **atual** de `creatorUid || organizerUid` e resolve de novo. O leitor não grava o fuso resolvido no torneio nesse caminho. Uma mudança posterior do perfil pode, portanto, mudar o resultado de uma nova resolução para torneio sem fonte própria suficiente.

No cliente, `js/views/schedule-poll.js::_schFuso` chama `window._venueGeo.resolverFuso(t, _cu())`, isto é, com o perfil da **conta que abriu a tela**; sem resolução, cai em São Paulo. No formulário de criação, a busca de `timeZone` em `js/views/create-tournament.js` localizou a leitura do perfil para o aviso, mas não uma gravação explícita do fuso no torneio. Local e coordenadas são normalizados por `normalizarLocal`; não os confundir com uma decisão de fuso imutável.

## Reprodução

Executei o resolvedor do servidor e o corpo real de `_schFuso` com o **mesmo** torneio sintético sem `timeZone` e sem local reconhecível, alterando apenas o perfil fornecido:

| Perfil usado | Fuso resolvido | “04/09/2026 19h” representa |
| --- | --- | --- |
| São Paulo | `America/Sao_Paulo` | `2026-09-04T22:00:00.000Z` |
| Manaus | `America/Manaus` | `2026-09-04T23:00:00.000Z` |

O servidor deu fontes `organizador.timeZone` em ambos os perfis; o cliente devolveu os mesmos dois fusos ao trocar o usuário corrente. Isto demonstra que a política atual pode depender de quem consulta ou de uma edição do perfil após a criação. Não executei a Function de geração nem uma votação de horários entre duas contas; o efeito nas escolhas persistidas continua uma inferência do uso desses resolvedores e precisa de prova integrada.

## Contrato a fechar

1. Ao criar ou editar um torneio com agenda civil, resolver e **persistir** o fuso IANA efetivo, sua origem e, quando aplicável, a confirmação do organizador. Uma inferência por local ou perfil serve como sugestão inicial; leitura posterior deve usar a decisão salva.
2. Distinguir alteração de local, alteração do fuso e edição de horários já publicados. Mudar perfil pessoal não pode alterar o instante de uma agenda do torneio. Para fase agendada, mudança explícita de fuso requer prévia de impacto e política de mutabilidade.
3. Unificar o uso do fuso salvo em gerador, janela, propostas, servidor, cartões e TV. A [auditoria anterior](auditoria-fuso-janela-agenda.md) mostra que parte desses consumidores ainda fixa São Paulo mesmo quando `timeZone` está presente.
4. Para torneios históricos sem campo próprio, preservar instantes já publicados, definir como derivar um fuso estável e registrar a migração. Não assumir que a cidade **atual** do criador descreve o local de um torneio antigo.

Nível **P** para os dois resolvedores em memória e os instantes do slot; **T** para leitura dinâmica do perfil no servidor, ausência de gravação explícita na ficha examinada e efeitos em operações posteriores. Sem navegador, Firestore, emulador ou censo de modelos históricos.
