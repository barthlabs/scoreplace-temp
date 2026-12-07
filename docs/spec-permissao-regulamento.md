# Quem pode enviar o regulamento

Leitura estática do código em `64a52d184` (07/12/2026). O fluxo visual do organizador segue pendente do design system; esta spec descreve a decisão, não sua posição final na tela.

## Intenção aprovada

O organizador deve configurar as capacidades do torneio sem depender do ID ou nome de um evento exemplo. Enviar e substituir o arquivo oficial do regulamento é uma permissão operacional: a organização pode fazê-lo e deve poder decidir se árbitros confirmados também podem. O arquivo e seu histórico são dados do torneio, não um formato esportivo.

## Contrato observado

`js/views/rules.js::_regulationControls` mostra o envio à organização em qualquer torneio, mas só a árbitro confirmado de um ID histórico. `functions/tournament-regulation.js::makeService` repete o mesmo seletor por ID na autorização real, após reler o torneio. O serviço verifica conta, modo de teste/sandbox, versão esperada, tipo e bytes do arquivo; a primeira e a segunda transação conferem a permissão no documento fresco. `tests/tournament-regulation-core.test.js` prova que um árbitro de outro ID recebe `permission-denied` e o árbitro do ID histórico consegue enviar. Os testes de emulador protegem arquivo, recibo, leitura e concorrência, mas não uma política configurável porque ela ainda não existe.

## Capacidade implementada localmente

`regulationUploadPolicy` escolhe `organization` (somente organização) ou `organization_referees` (organização e árbitros confirmados). O servidor valida o valor exato nas portas de criação e edição; a tela única de criar/editar exibe, salva, reabre e copia a escolha nos templates. Cliente e servidor usam `js/domain/regulation-upload-policy.js` como fonte única. Em novos torneios sem campo enviado, a criação grava `organization`; a edição de documento legado omite o campo até haver escolha explícita. A ausência no documento histórico conserva o acesso anterior até migração autorizada. Uma escolha explícita prevalece em qualquer ID; valor persistido inválido falha fechado. A alteração da permissão não muda arquivo, revisão nem resultados.

## Prova e saída da exceção

Testes locais cobrem dois IDs sintéticos com a mesma política explícita, árbitro confirmado, convidado, não árbitro, organização, valor inválido, criação padrão, edição que omite o campo e revogação de política ou confirmação entre as duas transações. O teste Chromium cobre a exibição do controle em outro ID. O ramo por ID só sai após censo e migração do documento histórico com valor equivalente, backup e verificação; o comportamento anterior de outros documentos sem campo deve ser conferido antes da retirada. Não inferir essa decisão do nome do torneio ou do conteúdo do regulamento.
