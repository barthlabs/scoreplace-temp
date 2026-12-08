# Auditoria: resultado da enquete e efeito no sorteio

Base: commit `335fb0f4f`, 07/12/2026. Recorte: criação, apuração e despacho da alternativa vencedora na enquete de pré-sorteio. Cenários sintéticos; nenhuma enquete real foi consultada ou alterada.

## Contrato de domínio

Uma enquete só pode oferecer contingências válidas para o estado fresco do torneio e para as regras esportivas que o organizador já decidiu. “Resultado aplicado” deve significar que a alternativa vencedora produziu o efeito correspondente ou que há uma intenção pendente, durável e retomável. A escolha não pode desaparecer entre a apuração e o sorteio, nem ser aplicada duas vezes quando a resposta de rede se perde. Empate e ausência de votos precisam de política explícita; esta auditoria não escolhe essa política pelo proprietário.

## Trilha observada

1. `js/views/tournaments-draw-prep.js::_showPollCreationDialog` manda `context` e opções selecionadas a `_createDrawPoll`. `functions-autodraw/index.js::createDrawPoll` valida contexto (`incomplete`, `p2`, `odd`), quantidade (2–8), chave não vazia e unicidade, além de título não vazio. Não relaciona cada chave ao contexto, à fase, ao elenco ou à política já salva. Grava as opções e pode suspender inscrições.
2. `castDrawPollVote` confirma no documento fresco que a pessoa pode votar, que a enquete está ativa, dentro do prazo e que a chave pertence às opções salvas. `closeDrawPoll` encerra a votação. Essas guardas não demonstram que as alternativas da enquete eram esportivamente válidas ao serem criadas.
3. `applyDrawPollResult` exige organização e enquete fechada, conta votos do documento fresco e grava `resolved:true`, `resolvedOption` e `resolvedAt` na transação. Se houver empate positivo, escolhe a primeira opção da lista com a maior contagem; sem voto válido, recusa. A Function devolve `winnerKey` e `context`, mas **não executa** a contingência vencedora. Quando já está `resolved`, devolve `changed:false` com o vencedor anterior.
4. Só após o recibo, `window._applyPollResult` despacha o vencedor no navegador para `_handleIncompleteOption`, `_handleP2Option` ou `_handleOddOption`. Ele retorna imediatamente quando `changed:false`. Várias ações exigem novo painel ou confirmação e outras montam um pacote local para `drawRound`; não são efeito atômico da apuração. `_renderPollBanner` só oferece botão de aplicar para enquete fechada **não resolvida**, e apenas até 24 horas após o prazo.

## Provas dirigidas

- Executei o corpo real de `applyDrawPollResult` em VM com transação e gravação simuladas. Enquete sintética `p2`, fechada, com `bye:2` e `playin:1`: primeira chamada retornou `changed:true`, `winnerKey:'bye'` e gravou `resolved:true`; repetição retornou `changed:false`, `winnerKey:'bye'`.
- Executei o handler real `window._applyPollResult` com esse segundo recibo: os contadores dos três despachantes de contingência permaneceram em **zero**. Se a aba fecha ou a resposta some depois do commit da apuração e antes do despacho, a repetição não inicia a ação. Isso é um contraexemplo de retomada no limite entre dois comandos, não uma medição de frequência em produção.
- Executei `createDrawPoll` com Firestore simulado, `context:'p2'` e opções `bogus`/`bye`: retornou `changed:true` e gravou ambas as chaves. O cliente normal não oferece `bogus`; o exemplo demonstra que a autoridade do servidor não restringe as opções ao conjunto válido. Uma chave vencedora desconhecida não corresponde a ramo em `_handleP2Option`.
- Passaram `tests/apurar-enquete-cf-only.test.js` (10 verificações) e `tests/enquete-writers-sao-transacionais.test.js` (23 verificações). São verificações estruturais; a primeira **exige** o retorno precoce em `changed:false`, portanto passar não prova a entrega do efeito vencedor. Não executei navegador, emulador, votação concorrente ou torneio publicado.

Nível **P** para os corpos de criação/apuração e o despacho de repetição em memória; **T** para o ciclo completo em produto.

## Divergência e fechamento necessário

O nome “aplicar resultado” descreve apenas a fixação do vencedor. Não há recibo do efeito esportivo ligado à apuração. Uma correção precisa validar no servidor as alternativas pelo contexto e estado fresco, explicitar o desempate, e dar à decisão vencedora estado de execução e recuperação, com identidade estável. Pode ser um único comando transacional quando o efeito couber na mesma autoridade, ou uma intenção pendente com executor idempotente e confirmação posterior; a escolha de arquitetura depende das contingências que abrem outro painel ou requerem nova decisão humana. Não marcar uma enquete como concluída esportivamente antes de haver esse recibo. Testar perda de resposta após a apuração, fechamento de aba, duas abas, estado do elenco alterado durante a votação, empate e vencedores que exigem confirmação, preservando enquetes históricas.
