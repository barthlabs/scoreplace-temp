# Hidratação da configuração persistida ao editar

Base de produto: commit `1c34506c4`, versão 2.7.151, 08/12/2026. A correção foi publicada no Firebase Hosting. Este registro especifica o requisito geral e separa a prova local da leitura de dados reais.

## Intenção aprovada

Ao editar um torneio existente, a ficha deve restaurar os valores já salvos no banco antes de permitir qualquer alteração. Isso inclui todas as decisões e limites da configuração — por exemplo, local, quadras, categorias, vagas por categoria, fases e parâmetros esportivos. Dados visíveis na página de detalhes ou na lista de inscritos não substituem a configuração completa. Abrir, atualizar ou descartar o formulário não escreve no torneio.

Essa é uma invariante de integridade de dados, não uma escolha de formato ou um comportamento vinculado ao nome do evento. O organizador pode editar a configuração atual; o sistema não deve transformar campos omitidos pela leitura em defaults e oferecê-los como se fossem valores persistidos.

## Caminho atual

1. As entradas de edição em `js/ui.js`, `js/views/tournaments.js` e `js/views/rules.js` encaminham para `_openEditTournamentFresh`.
2. `js/store.js::_ensureTournamentLoaded(id, callback, true)` força a leitura por `FirestoreDB.loadTournamentById`, sem aceitar o resumo ou o objeto local como resultado fresco. `js/firebase-db.js::loadTournamentById` lê a raiz com `source:'server'`; quando há partes externas, `_montaDeSubcolecoes` as busca também no servidor e remonta o agregado antes de devolver. Um erro de leitura não é convertido em formulário vazio.
3. `js/views/create-tournament.js::renderCreateTournamentPage` mantém a rota em carregamento até o marcador de leitura e o ID do documento coincidirem. A autorização é conferida contra esse mesmo documento.
4. `openEditTournamentModal` recebe e usa o documento carregado; não procura outro objeto pelo ID. A montagem de `fmt2` usa `_editingTournament` com ID correspondente.
5. O par de estado da rota é consumido após hidratar; nova entrada exige nova leitura. Resposta atrasada após saída é ignorada.
6. Salvar permanece uma operação separada: `AppStore.addTournament` envia a configuração à Function e só incorpora a resposta canônica. Descartar não usa essa porta.

Se a leitura falhar, se o documento não existir ou se a pessoa não tiver autorização, a ficha editável não aparece com defaults. A mensagem de erro é recuperável e não cria intenção de salvar.

## Defeito, correção testada e contradição observada

O defeito anterior era a mistura de uma leitura fresca com leitores locais antigos: após carregar o documento, a montagem podia procurar novamente por ID em `AppStore`, receber um resumo duplicado/objeto desatualizado e preencher defaults. O componente `fmt2` também podia reconstruir sua configuração a partir desse objeto local. A correção passou o mesmo documento carregado até a ficha e para a montagem do `fmt2`, centralizou as entradas no leitor fresco e invalidou respostas de uma rota abandonada.

No teste Chromium `tests/editor-capacity-save-browser.test.js`, o formulário montado pelo código real recebeu de uma resposta sintética local, nove quadras e limites por categoria 13/35, apesar do resumo local conter outros valores. A configuração seguinte preservou os limites esperados e salvou uma vez. O mesmo teste cobriu reentrada, documento A→B→A, negação de visitante, resposta atrasada e saída da rota. O teste `tests/editar-do-card-monta-o-modal-antes.test.js` verifica a porta do botão; `tests/l7-tournament-config-cf-only.test.js` verifica que a gravação aguarda a Function.

O preflight integral do release 2.7.151 passou 1.391 suítes e as verificações de publicação confirmaram a versão no ar. Porém, a captura nova de `v2.7.151` mostra a mesma falha genérica ao editar Ranking Social Paineiras Finals. Portanto, a publicação e os testes sintéticos não encerram o defeito em produção; o estado atual é **reaberto/T** até observar a falha original no leitor desta configuração. Essa suíte não é uma leitura da ficha real do usuário.

## Falha nova: o erro original foi colapsado

Em `js/views/create-tournament.js::_openEditTournamentFresh`, qualquer resposta ausente da leitura entra no mesmo ramo e a tela mostra “Não foi possível carregar a configuração do torneio”. `js/store.js::_ensureTournamentLoaded` força `FirestoreDB.loadTournamentById` e, em falhas, entrega `null` ao callback; ele registra um motivo resumido (`torneio não encontrado`, `falha de leitura` ou timeout), enquanto `js/firebase-db.js::loadTournamentById` registra a exceção original em console e também retorna `null`. Para documento canônico particionado, `_montaDeSubcolecoes` pode falhar por acesso à subcoleção, resposta da callable, contagem de registros divergente, categoria canônica sem rótulo ou erro de servidor/rede. O ramo atual não inclui nenhum dado pessoal na mensagem; para achar a causa deste torneio é necessário correlacionar o console do leitor com o ID/documento e os recibos, sem afrouxar validações ou gravar defaults. A captura comprova a falha da tela em `v2.7.151`, não qual exceção ocorreu.

## Nível de prova e lacunas

- **C — contrato:** configuração persistida completa é a fonte da ficha de edição; resumo/cache/defaults não substituem campos existentes. Abrir e descartar não escrevem.
- **P — prova dirigida:** Chromium com montagem real e documentos/leitor sintéticos demonstrou hidratação dos campos amostrados, salvamento uma vez, acesso negado e descarte de resposta atrasada.
- **T — integração ainda aberta:** este teste não conectou `loadTournamentById` ao Firestore Emulator nem consultou os documentos reais do evento. Também não percorreu visualmente cada campo de configuração, todos os clientes nativos ou falha real de rede.
- **G — publicação:** release web 2.7.151 passou preflight e foi conferido no Hosting; nenhuma Function foi implantada e nenhum documento de torneio foi escrito nesta correção.

## Regra de regressão

Qualquer nova rota de edição deve usar o mesmo loader e o mesmo objeto canônico. Um teste deve distinguir o resumo/cache dos valores frescos e afirmar que nenhuma leitura incompleta produz uma ficha editável. A prova em emulador deve ser acrescentada quando o loader ou a montagem de partes mudar; mudanças apenas de layout não transformam o nível P em prova de Firestore.

## Falha do link direto após a montagem sob demanda

Em produção, a leitura autenticada do torneio afetado devolveu o agregado completo com 120 participantes e 7 categorias. A rota, porém, exibia o erro sem chamar essa leitura: `_openEditTournamentFresh` estava indefinido porque é instalado apenas por `setupCreateTournamentModal`, e `renderCreateTournamentPage` testava a existência do wrapper antes de montar o modal. A correção inicializa o modal pela porta idempotente `_garanteModal` antes desse teste. O formulário permanece em carregamento até receber o documento fresco; abrir a edição não escreve no banco.

## Compatibilidade de definições persistidas legadas

O leitor `getCanonicalTournamentRoster` aplicava `normalizeCategoryDefinitions` estrito a `categoryDefinitions`; definições persistidas em formato legado podem conter `id`, `label` e `enabled` sem `dimension`. A validação rejeitava o documento e a falha do callable era convertida em `null` pelo leitor da ficha, resultando na mensagem genérica “Não foi possível carregar a configuração do torneio”. A correção foi motivada pelo contrato do código e pelo formato legado já suportado; nenhuma leitura ou dado de produção foi incluído nesta especificação.

Correção em código: `legacy-category-definition-core.normalizePersistedDefinitions` completa dimensão ausente com `custom` numa cópia em memória, preservando ID, rótulo, critérios, exclusividade e estado. A normalização estrita continua rejeitando dimensão explicitamente inválida e demais campos malformados. O mesmo adaptador é usado pelo leitor do roster, inscrição e mutações que consomem definições persistidas. Salvamentos de rótulos reutilizam os objetos crus existentes para não gravar a projeção; categorias novas mantêm `custom` explicitamente tipado. Nenhuma escrita ou migração de dados reais foi feita.

Provas locais a registrar após execução: teste puro da normalização/ID de reserva, caso canônico de inscrição, callable de roster no Emulator e `check-vendor-fresh`. A publicação é limitada aos exports principais e autodraw nomeados no plano aprovado; os demais leitores do aplicativo e a leitura de Firestore de produção seguem como fronteiras distintas de evidência.
