# Auditoria: escolha de entrada tardia e política da chave

Base: commit `f317b007c`, 07/12/2026. Escopo: eliminatória simples inicial, quatro inscrições individuais, uma inscrição tardia presente. IDs e pessoas são sintéticos; nenhuma base real foi lida ou alterada.

## Contrato alvo

A ficha define uma vez a política esportiva da chave. O tratamento de uma nova inscrição deve ser uma decisão distinta e executável: entrar conforme a política vigente, aguardar como suplente ou, quando o desenho publicado precisaria mudar, pedir decisão explícita para aquele conflito. A tela deve descrever o efeito que o servidor realmente aplica. A regra não depende do nome do torneio.

## Caminho vigente

`js/views/tournaments-draw-prep.js::_showLateConfrontosPanel` oferece “Repescagem”, “BYE” e “Lista de espera” quando a chave inicial está equilibrada e `lateEnrollment:'expand'` continua ativo. O clique chama `setLateDrawDecision`.

`functions-autodraw/index.js::setLateDrawDecision` relê o torneio em transação. Para `repescagem`, grava `_lateResolutionAck:'repescagem'` e `p2Resolution:'playin'`; para `bye`, grava `_lateResolutionAck:'bye'` e `p2Resolution:'bye'`. Nenhum desses ramos muda `politicaDaChave` da fase ou do topo. `standby` é diferente: muda `lateEnrollment` para `standby` no topo e na fase, portanto tem efeito próprio e não entra na equivalência demonstrada abaixo.

Após o sorteio, `functions-autodraw/draw-core.js::integrateLateEntries` chama `js/views/chaves-adapter.js::integrarTardiosElim`. O adaptador lê `faseCfg.politicaDaChave || t.politicaDaChave || 'repescagem'`; o recálculo também recebe essa política. Ele não usa `_lateResolutionAck` ou `p2Resolution` para escolher o desenho. A função antiga `_rebuildIntegratedBracket` em `js/views/tournaments-draw.js` ainda lê `p2Resolution`, e `tests/late-integration-fullplay.test.js` a exercita; isso não demonstra que o executor atual `draw-core::integrateLateEntries` siga essa escolha. É preciso manter os caminhos e testes separados.

## Prova dirigida

Executei `drawInitial` e `integrateLateEntries` do núcleo real do servidor em Node. Cada caso começou com quatro participantes `u1..u4`, `lateEnrollment:'expand'`, política no topo e na fase, e `p2Resolution` correspondente à escolha simulada pelo painel. Depois do sorteio, `u5` entrou na espera com presença fresca. Resultado:

| Política da ficha | Escolha tardia simulada | Resultado da integração | Jogos após integração | `u5` na chave |
| --- | --- | --- | ---: | --- |
| `bye` | `bye` | 1 proposta pendente | 4 | Não |
| `bye` | `repescagem` (`p2Resolution:'playin'`) | 1 proposta pendente | 4 | Não |
| `repescagem` | `bye` | 1 entrada aplicada | 7 | Sim |
| `repescagem` | `repescagem` (`p2Resolution:'playin'`) | 1 entrada aplicada | 7 | Sim |

Assim, a opção apresentada como política para os tardios altera metadados, mas o executor ativo segue a política da ficha nesse caso. A prova percorre os núcleos em memória até a mutação do torneio; não executa `setLateDrawDecision` com Firestore, o navegador, persistência transacional, confirmação da proposta de folga ou outras topologias. `standby` não foi testado nesta matriz.

## Divergência e limite da mudança

A UI promete que “Repescagem” põe o novo time contra um derrotado e que “BYE” aplica folga sempre. No cenário provado, a política da ficha prevalece em ambos os casos. A proteção de confronto publicado e a proposta pendente para folga são comportamentos reais do adaptador, por isso substituir simplesmente a política por `p2Resolution` poderia mudar confrontos ou atravessar um gate de confirmação.

Reconciliar o contrato exige decidir como a ficha expressa admissão tardia, como a política da chave se aplica após uma chegada e quando o organizador precisa confirmar um redesenho. A regressão deve cruzar política × decisão de admissão × momento da chegada × estado dos jogos, comparar chave e recibo e verificar a transação. Os testes que só exigem que a callable seja chamada ou que o núcleo antigo aceite `p2Resolution` não cobrem essa matriz.
