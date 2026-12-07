# Comunicado do organizador: intenção, fila e prova de entrega

Base: leitura estática do commit `4e5dc4e4a` em 07/12/2026 e contraexemplo sintético executado em `functions/digest-core.js`. Este recorte examina `sendOrgCommunication`, `flushNotifEmailDigest`, `getCommunicationStats`, `listCommunications` e a tela de comunicados. Nenhum comunicado ou endereço real foi consultado.

## Estados que o código representa hoje

| Etapa | Registro observado | O que esse registro prova |
| --- | --- | --- |
| Pedido | `sendOrgCommunication` recebe texto, nível, subconjunto opcional de UIDs, omissão do chamador e omissão de quem votou. Exige conta organizadora e relê o elenco. | Autoridade para solicitar o comunicado; não é recibo persistido de uma intenção única. Não há `operationId` do pedido. |
| Caixa pessoal | A Function grava `users/{uid}/notifications/{id}` com ID derivado de tipo, torneio, dia, hash da mensagem e UID. | Gravação concluída naquele documento. Repetir no mesmo dia e com o mesmo texto regrava `read:false`, podendo apagar a leitura anterior. Falha individual é capturada em `skipped`. |
| Fila de e-mail | Para perfis elegíveis, acumula endereço em memória e cria documentos com ID automático em `notif_email_queue`, cada um com `commId`. | Item enfileirado, ainda sujeito à janela do digest e a falhas posteriores. `detail.email=true` e `emailSent` significam elegibilidade/entrada na fila, não envio pelo provedor. |
| Manifesto | Depois das caixas e da fila, grava `tournaments/{id}/communications/{commId}` com destinatários e contagens. | Fotografia das etapas anteriores que retornaram sem erro fatal. Não é atômico com elas. Se a fila ou o manifesto falhar, pode haver efeitos sem manifesto; retry cria outro `commId` e outros itens de fila. |
| Digest | O agendador agrupa por endereço, corta mensagens iguais por conteúdo em janela de duas horas, cria um documento em `mail`, limpa a fila e grava um registro consultivo de deduplicação. | Enfileiramento para a extensão de e-mail. O registro de deduplicação não é transacional com `mail`; leitura falha ou execuções concorrentes não dão garantia de exatamente uma entrega. |
| Relatório | `getCommunicationStats` consulta o manifesto, o `read` da caixa e documentos de `mail` com `delivery.state=ERROR` (até 1000). Só atribui rejeição permanente ao comunicado quando há `spCommIds`. | Abertura na plataforma quando o aviso ainda existe; rejeição permanente conhecida ou falha incerta conhecida. Ausência de erro é tratada como `emailDelivered`, sem prova de que o item chegou ao provedor ou à caixa postal. |

O e-mail do comunicado entra na fila com `email` literal. `flushNotifEmailDigest` relê `notifyEmail` quando o item usa `uid`, mas o caminho com `email` usa o endereço da fila diretamente. Assim, uma pessoa que desliga e-mail depois do pedido e antes da descarga pode continuar recebendo esse comunicado. Isso decorre do ramo `it.email ? [...] : ...enderecosDoUid(...)`; não foi testado em Firestore.

## Contraexemplo: dois comunicados, um item no digest

Executei `_semRepetidos` com duas entradas sintéticas iguais em nível, mensagem, nome e URL, mas com `commId='comm-A'` e `commId='comm-B'`. `_chaveDoAviso` não inclui `commId`: `sameKey=true`, `queued=['comm-A','comm-B']`, `digest=['comm-A']`, `commIdsInMail=['comm-A']`. O laço real monta `spCommIds` somente de `novos` e remove **todos** os itens daquele endereço da fila. Logo, nessa condição o segundo comunicado pode constar do manifesto como e-mail enviado, sem entrar no digest nem ter uma referência no documento `mail`. A deduplicação de mensagens repetidas pode ser desejável; o relatório não pode atribuir entrega separada ao comunicado suprimido sem um recibo explícito dessa decisão.

## Painel e linguagem

`listCommunications` mostra contagens do manifesto. A lista e o detalhe ainda exibem uma coluna WhatsApp, embora o envio em lote não tenha esse canal. O detalhe mostra `emailIncerto` por pessoa, mas o cartão agregado exibe enviados, entregues e falhas, sem contar os incertos. Para e-mail, `✓✓` significa “entregue presumido — sem retorno de falha”, enquanto para plataforma `✓✓` significa `read:true`. A mesma marca representa evidências diferentes. Um aviso apagado ou uma falha ao ler a caixa aparece como não aberto; isso também não prova que não foi visto.

## Contrato a fechar antes de alterar o produto

1. **Intenção estável.** Cada pedido de comunicação tem ID de operação e recibo persistido antes dos efeitos externos. Repetição da mesma intenção retorna o mesmo manifesto; novo comunicado, mesmo com texto idêntico, é uma intenção distinta.
2. **Destinatário e canal.** Registrar por pessoa e canal: elegível, suprimido por preferência, enfileirado, aceito pelo serviço, rejeitado, leitura na plataforma e estado incerto. Reavaliar preferência no momento da descarga, inclusive itens de legado por endereço, com política de migração definida.
3. **Reconciliação.** Efeitos parciais e digest deduplicado preservam vínculo com todas as intenções afetadas. A consulta do painel usa os recibos efetivos, sem converter ausência de erro em entrega.
4. **Apresentação.** Rótulos e símbolos distintos para “na fila”, “enviado ao serviço”, “entrega confirmada”, “lido” e “sem confirmação”; retirar canal inexistente da tela após tratar manifestos antigos.

## Limite da prova

O contraexemplo executa o núcleo puro com dados sintéticos; a sequência de Firestore, concorrência de agendadores, extensão de e-mail e UI não foram exercitadas ponta a ponta. Os demais resultados são leitura de código atual, não medição de entregas em produção. Os comentários históricos com números de erros não foram usados como evidência desta passagem.
