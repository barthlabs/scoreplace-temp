# Auditoria: resumo, edição e distribuição da agenda (2026-12-09)

## Escopo e evidência observável

O proprietário relatou que o cartão de “Ranking Social Paineiras Finals” abriu com zero inscritos e passou a exibir 120 após entrar no torneio; a tela de edição mostrou “Não foi possível carregar a configuração do torneio”; e a distribuição de categorias por data/hora não é legível, pedindo a grade visual já usada no pré-sorteio. A captura mostra Scoreplace `v2.7.151` e a mensagem de falha da edição. A prévia de produção posterior confirmou que a projeção leve estava incorreta: inscritos `0 → 120` e categorias sem total → `7`. A causa específica da falha de edição permanece por confirmar.

## Resumo do torneio: caminho comprovado

1. A lista recebe `tournaments_summary`, um documento leve, e a tela de detalhe troca esse resumo pela leitura completa. Portanto, a contagem não pode depender de abrir o detalhe.
2. `functions-autodraw/tournament-summary-reconcile.js` lê o documento raiz, monta as partes divididas e, no caso canônico, lê `registrations`. Em seguida chama `helpersComInscricoes`.
3. `functions-autodraw/tournament-summary-core.js::canonicalCounts` conta somente inscrições canônicas ativas. `helpersComInscricoes` substitui `H.competitors` por esse resultado somente quando existe `canonicalRegistrationMigration.fingerprint`; esse ramo usa a contagem em `competitorsCount` e `participantsCount` sem somar `placeholderReservations`. Sem esse recibo, o resumo usa o helper oficial `_countCompetitors` sobre o torneio montado; esse ramo deve ser preservado e coberto para o mesmo fixture.
4. A leitura completa no cliente passa por `_mergePlaceholderReservationsIntoRoster`, que junta reservas de placeholder a `participants`. A contagem da tela completa, portanto, pode ser maior que a contagem do resumo quando as vagas preenchidas por placeholder não são inscrições canônicas.
5. `js/views/tournaments-utils.js::_cardCompetidores` trata `competitorsCount === 0` como fato porque o teste é `p != null`. Em um resumo leve, `_elencoCarregado` considera `participantUids` uma fonte completa; por isso a lista não é carregada para corrigir o número. A trava de `_elencoCarregado` protege a contagem por lista nos documentos completos, mas não corrige uma projeção canônica que publicou zero ignorando reservas.

### Conclusão, correção e limite

A leitura de produção confirmou 22 resumos visíveis a corrigir e zero alvos não certificados. A atualização foi aplicada somente a `tournaments_summary` após digest aprovado, com backup e comparação transacional. Paineiras Finals passou a mostrar 120 inscritos e 7 categorias. Em mais três resumos, o reconto mudou inscritos `151 → 150`, `16 → 18` e espera `11 → 1`; os 18 restantes receberam o total de categorias. A verificação posterior encontrou os 22 com contagem v2 válida. As seis Functions do reconciliador/criação foram publicadas de forma direcionada e o Hosting `2.7.152` foi publicado com `main` alinhado; a suíte completa de publicação passou (1392 suítes).

A implementação v2 resolve a divergência estrutural que a auditoria havia localizado: o resumo agora recompõe a contagem pela fonte canônica e pelos helpers oficiais, certifica categoria e elenco, e o cartão não aceita zero incompleto como fato. A leitura da lista/ detalhe não é mais necessária para revelar a contagem correta. A confirmação agregada do resumo em produção não é prova de que cada cadastro foi interpretado segundo uma política de negócio revisada individualmente; esta auditoria não expõe nem altera registros de participantes. Unidades continuam explícitas: competidores, inscrições, placeholders que ocupam vagas e espera não devem ser tratados como sinônimos.

## Edição: caminho e limite do diagnóstico

`_openEditTournamentFresh` pede `_ensureTournamentLoaded(id, callback, true)`. Com `forceFresh`, o store ignora objetos locais e chama `FirestoreDB.loadTournamentById`. Esse leitor exige a leitura do servidor; para documento dividido, `_montaDeSubcolecoes` recupera as partes e, em torneio com migração canônica, também chama `loadCanonicalTournamentRoster`, confere `registrationCount` e exige que cada inscrição tenha categoria tipada e rótulo conhecido. Qualquer erro é registrado e `loadTournamentById` retorna `null`; o store reduz timeout, erro de permissão, divergência de inscrições e erro de categoria ao mesmo callback vazio; a UI mostra uma única mensagem genérica.

Isso prova por que a tela perde a causa da falha e identifica os pontos que podem recusar a carga. Não prova qual deles falhou para o torneio real. É necessário capturar o erro original do leitor no navegador/log do servidor ou consultar o documento e o recibo de inscrições com acesso autorizado, em modo somente leitura, antes de corrigir dados ou afrouxar validações. O fluxo de edição deve reidratar toda configuração persistida — inclusive local, quadras, categorias/vagas, fases e agenda — sem substituir valores ausentes por defaults silenciosos.

## Agenda: contrato aprovado e estado do código

O requisito expresso pelo proprietário é posicionar visualmente cada categoria por dia e início, reutilizando o padrão da grade de pré-sorteio. O término deve ser calculado a partir de partidas, duração, chamada/aquecimento e quadras. Categorias iniciadas juntas compartilham as quadras disponíveis; “concentrar” cria o menor bloco contínuo que comporta os jogos, e “espalhar” intercala seus jogos com as demais categorias do dia. A grade deve exibir duração/fim calculados, ocupação e conflitos, sem pedir um horário final manual.

O estado implementado diverge desse contrato: `js/views/create-tournament.js::_renderEstimatedGameHours` renderiza cartões/listas por categoria e exige início **e fim** em `categoryWindows`; `functions-autodraw/category-window-core.js` valida essa faixa fornecida; `phase-grid-editor.js` é uma grade operacional de jogos/quadras para uma proposta já construída, não um editor gráfico para posicionar categorias na agenda geral. A agenda em lista não deve ser descrita como “fluxo pronto”. Ainda falta integrar uma grade de configuração por categoria ao motor de capacidade e definir como a estimativa aloca quadras concorrentes sem prometer ótimo global.

## Critérios de aceite para a correção

- Resumo e detalhe exibem a mesma quantidade de ocupação para o mesmo snapshot; os rótulos distinguem inscrição confirmada, placeholder ocupando vaga e espera.
- O cartão informa quantidade de inscritos e categorias sem abrir o detalhe e nunca interpreta hidratação parcial como zero confiável. Requisito explícito do proprietário (09/12/2026): “sempre mostrar os numeros certos porra. nao pode nao ter nunca”. Correção publicada em `2.7.152`; os 22 resumos visíveis passaram no gate v2.
- Antes de publicar uma leitura que exija nova versão do agregado, todos os resumos históricos que podem aparecer nos cartões precisam ser recalculados a partir do torneio canônico, com prévia, backup e verificação; se um alvo não puder ser certificado, a publicação fica bloqueada em vez de expor um valor presumido.
- O refresh de resumo pode escrever somente `tournaments_summary`; nunca altera configuração, inscrições, participantes, partidas ou raiz do torneio.
- Edição lê configuração persistida fresca e conserva todos os campos configurados. Erros distintos de ausência, permissão, divergência canônica e falha de rede ficam diagnosticáveis sem revelar dados pessoais.
- Grade de agenda usa categorias nas linhas e dias/horas no plano visual, oferece início e distribuição compacta/espalhada, calcula término/capacidade, permite compartilhar quadras e sinaliza incompatibilidades com ajustes concretos.
- Dois torneios com a mesma configuração produzem a mesma regra, independentemente de nome/ID. O torneio real é exemplo de dados, não condição de código.

## Pendências de engenharia reversa

- Obter evidência somente leitura do documento do torneio e do erro original da carga antes de atribuir a falha de edição a uma regra específica.
- Continuar auditando a semântica por unidade/status em dados e estados canônicos, inclusive inscrições duplas parcialmente inconsistentes; a certificação v2 já bloqueia combinações que não consegue resolver com segurança.
- Desenhar a grade com o proprietário a partir da grade pré-sorteio, mantendo a configuração de agenda ligada à política genérica já registrada em `docs/spec-agenda-configuravel.md`.
- Rastrear a agenda por edição, persistência, proposta, validação, sorteio e reabertura; a existência de `categoryWindows` e `schedulePolicyVersion` não prova o ciclo completo.
