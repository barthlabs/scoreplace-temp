# Importação assistida de inscritos externos

Base: checkout `4525c0e01`, 08/12/2026. Leitura de `js/views/tournaments-import*.js`, `functions/index.js::previewTournamentImport`/`applyTournamentImportBlock`, `functions/tournament-import-core.js` e fronteira de registro canônico. Provas com torneios e pessoas sintéticos, sem arquivo real, emulador, Vision, publicação ou escrita em produção.

## Capacidade observada

A importação preenche **um torneio já criado**. Planilhas são analisadas no navegador; cada foto só vai à extração após confirmação específica e a resposta vira prévia, não escrita. O organizador revisa nomes/categorias antes de confirmar. O servidor exige organização autenticada, elenco canônico verificado e ausência de sorteio; o bloco é validado em transação. O cliente envia até oito posições por chamada, com `importId`, índice, hash do payload e fingerprint do elenco. O recibo do bloco é gravado com o efeito; replay de mesmo índice/hash devolve o recibo. Erro após blocos anteriores preserva esses blocos e o cliente informa a interrupção.

O modo **duplas** ocupa pares manuais existentes com nomes `Jogador N`; não cria conta por semelhança de nome. O modo **individual** cria ou atualiza posições numeradas e preserva vazios como placeholders. Ambos recusam importação se a inscrição pelo Scoreplace tiver preço positivo no modo ativo ou taxa de serviço repassada ao participante. Ambos escrevem `registrations`; nenhum arquivo fonte se torna autoridade de identidade ou formato esportivo. A permissão para cada atleta vincular sua conta pertence à [spec de vínculo de vaga](spec-vinculo-identidade-vaga-manual.md).

## Divergência financeira encontrada e corrigida

Na base `4525c0e01`, `individualImportError` recusava importação individual com preço positivo, mas `applyReviewedBlock`, usado para duplas, não aplicava essa guarda. Agora os dois modos usam a mesma verificação de origem, preço no modo ativo e taxa de serviço. A prévia mostra o bloqueio antes da leitura do arquivo, e o núcleo recusa a gravação mesmo se o cliente ignorar o aviso.

Com uma dupla placeholder canônica já `confirmed`, `registrationSettings.source:'scoreplace'` e preço de 1.000 centavos, executei `applyReviewedBlock` e `canonical-registration-boundary.applyChanges` reais. A troca pelos nomes “Ana Costa” e “Bia Lima” foi aceita; as duas inscrições permaneceram `confirmed` e nenhuma recebeu `paymentDueCents`. A prova **não** cria os placeholders nem demonstra que esse estado existe em torneio real. Mostra que, se ele existir, a importação de duplas não reconcilia obrigação individual ou evidência de quitação. A importação individual recusa a mesma configuração sintética.

O `fingerprint` agora inclui origem, modo de preço, preço único, preços por categoria em ordem estável e repasse da taxa. Mudanças entre prévia e comando invalidam a prévia dentro da transação. Prévia gerada antes dessa versão precisa ser refeita.

`tests/tournament-import.test.js` cobre preço positivo, zero, origem externa, repasse de taxa e fingerprint. `tests/tournament-import-emulator.test.js` cobre a prévia paga, a recusa transacional sem escrita, a mudança de preço entre prévia e gravação e dois blocos consecutivos gratuitos.

## Contrato a fechar

Uma eventual importação de reservas pagas exigirá contrato próprio para obrigação, quitação e evidência. `confirmed` legado não prova pagamento. A regra atual recusa a importação em torneio com cobrança pelo Scoreplace; origem externa continua disponível. Os dois modos preservam `categoryId`, capacidade, identidade manual, recibos por bloco e recuperação de sucesso parcial.
