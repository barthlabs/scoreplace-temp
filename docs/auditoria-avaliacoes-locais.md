# Avaliações de locais: identidade, anonimato e agregado

Leitura do commit `540672acd` em 07/12/2026, sem consulta a locais reais. Esta auditoria detalha a fronteira entre formulário, documento público, Rule e nota exibida.

## Escrita e autorização observadas

`js/venue-db.js::saveReview` grava em `venues/{venueId}/reviews/{uid}` por `.set(payload, {merge:true})`. O formulário exige 1–5 estrelas e limita texto a 1000 caracteres; o payload inclui `uid`, `displayName`, `photoURL`, `rating`, `text`, `anonymous`, `createdAt` e `updatedAt`. Como a mesma função é usada para editar, ela também redefine `createdAt` na edição normal. A Rule de `create` confere autenticação, UID do payload igual ao token, ID do documento igual ao token e nota inteira 1–5.

A Rule de `update` confere somente que o UID **antes da edição** pertence ao solicitante. Ela não exige `request.resource.data.uid == resource.data.uid`, nem ID do documento igual ao token nessa operação, nem nota inteira 1–5, limite do texto ou campos permitidos. Assim, pela leitura estática, uma escrita direta do autor pode trocar UID e nota, preservando o documento no caminho antigo. Depois da troca, a autorização da edição seguinte passaria a depender do novo UID do conteúdo. Essa transição ainda requer prova no emulador; a validação do formulário não a impede como fronteira de banco.

## “Anônima” é apresentação, não anonimato do documento

O formulário oferece avaliação anônima apenas quando o texto está vazio. `saveReview` grava mesmo assim UID no ID e no campo, nome e foto; a tela troca o nome por “Anônimo” e oculta a foto apenas ao renderizar `anonymous && !text`. `firestore.rules` permite leitura pública da subcoleção `reviews`. Portanto, a escolha oculta a identidade nessa lista, mas qualquer leitor direto do documento recebe os identificadores persistidos.

Executei `saveReview` no módulo real com banco falso e conta sintética: avaliação de 5 estrelas, sem texto, `anonymous:true`. O payload capturado tinha `documentId:'uid-sintetico'`, `uid:'uid-sintetico'`, `displayName:'Nome Exemplo'` e `photoURL:'foto-sintetica'`. O teste prova a escrita do cliente; a disponibilidade a terceiros é inferida da Rule pública, ainda sem emulador nesta passagem.

## Média e contagem representam somente o lote carregado

`_hydrateReviews` pede `loadReviews(placeId, 50)`, que ordena por `updatedAt` e aplica `limit(50)`. A tela calcula `count = reviews.length` e a média sobre esse mesmo lote, depois de retirar autores bloqueados. Ela ainda renderiza apenas as primeiras oito avaliações. Não existe nesse caminho contagem nem soma completa da coleção.

Contraexemplo sintético: 51 avaliações, as 50 mais recentes com nota 5 e a mais antiga com nota 1. A tela calcula **5,0 (50 avaliações)**; o conjunto completo tem **4,922 (51 avaliações)**. A diferença decorre diretamente do limite e da conta executada na tela. Isso não é uma medição de locais reais. O bloqueio pessoal introduz outra diferença intencional possível entre dois espectadores, conforme [auditoria de bloqueio](auditoria-bloqueio-denuncia-conteudo.md).

## Decisões pendentes de especificação

1. Definir se “anônima” deve significar apenas nome oculto na interface ou identidade não entregue ao público. Se a segunda opção for desejada, o modelo de documento e sua leitura precisam preservar moderação e unicidade sem expor UID, nome e foto.
2. Fixar autoria, nota, texto, anonimato e carimbos na autoridade de escrita, inclusive em `update`. Decidir se edição preserva `createdAt` e mantém trilha de alterações.
3. Definir se a nota exibida representa todas as avaliações válidas, apenas as 50 recentes, ou um recorte pessoal após bloqueios; rótulo, contagem e média devem indicar a mesma população. Se for agregado global, especificar atualização com criação, edição, exclusão e moderação.
4. Provar no emulador criação, edição direta de UID/nota/texto, remoção pelo autor e pelo dono do local, e acesso público ao documento marcado `anonymous`.

## Verificação e limites

O payload anônimo foi capturado executando `saveReview` com identidade e banco falsos. A média foi calculada sobre uma lista sintética com o limite real de 50. Rules e código da tela foram inspecionados estaticamente. Nenhum código de produto, dado real ou publicação foi alterado.
