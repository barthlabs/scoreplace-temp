# Importação assistida de inscritos externos

Base: checkout `4525c0e01`, 08/12/2026. Leitura de `js/views/tournaments-import*.js`, `functions/index.js::previewTournamentImport`/`applyTournamentImportBlock`, `functions/tournament-import-core.js` e fronteira de registro canônico. Provas com torneios e pessoas sintéticos, sem arquivo real, emulador, Vision, publicação ou escrita em produção.

## Capacidade observada

A importação preenche **um torneio já criado**. Planilhas são analisadas no navegador; cada foto só vai à extração após confirmação específica e a resposta vira prévia, não escrita. O organizador revisa nomes/categorias antes de confirmar. O servidor exige organização autenticada, elenco canônico verificado e ausência de sorteio; o bloco é validado em transação. O cliente envia até oito posições por chamada, com `importId`, índice, hash do payload e fingerprint do elenco. O recibo do bloco é gravado com o efeito; replay de mesmo índice/hash devolve o recibo. Erro após blocos anteriores preserva esses blocos e o cliente informa a interrupção.

O modo **duplas** ocupa pares manuais existentes com nomes `Jogador N`; não cria conta por semelhança de nome. O modo **individual** cria ou atualiza posições numeradas, preserva vazios como placeholders e recusa preço positivo configurado para inscrição pelo Scoreplace. Ambos escrevem `registrations`; nenhum arquivo fonte se torna autoridade de identidade ou formato esportivo. A permissão para cada atleta vincular sua conta pertence à [spec de vínculo de vaga](spec-vinculo-identidade-vaga-manual.md).

## Divergência financeira dirigida

`individualImportError` recusa importação individual quando `registrationSettings.source === 'scoreplace'` e o preço configurado é positivo. `applyReviewedBlock`, usado para duplas, não aplica essa guarda; o handler confere status, categoria, fingerprint e ausência de sorteio, mas não encontra uma verificação equivalente de política de cobrança antes desse núcleo.

Com uma dupla placeholder canônica já `confirmed`, `registrationSettings.source:'scoreplace'` e preço de 1.000 centavos, executei `applyReviewedBlock` e `canonical-registration-boundary.applyChanges` reais. A troca pelos nomes “Ana Costa” e “Bia Lima” foi aceita; as duas inscrições permaneceram `confirmed` e nenhuma recebeu `paymentDueCents`. A prova **não** cria os placeholders nem demonstra que esse estado existe em torneio real. Mostra que, se ele existir, a importação de duplas não reconcilia obrigação individual ou evidência de quitação. A importação individual recusa a mesma configuração sintética.

O `fingerprint` da prévia inclui identidade, estado, categoria, dupla, nome e recibo canônico do elenco, mas não inclui `registrationSettings`/`pricing`: mantendo o mesmo elenco, preços zero e 1.000 centavos produziram o mesmo fingerprint. Isso é mais uma razão para conferir política financeira fresca no comando; não prova por si só que a edição de preço entre prévia e bloco seja permitida por outra porta.

`node tests/tournament-import.test.js` passou, cobrindo parser, ordenação, placeholders individuais, reimportação e núcleos de gravação. Seus cenários de duplas não exercitam preço positivo; a sonda financeira acima é apenas de funções puras. Não houve teste transacional do handler neste recorte.

## Contrato a fechar

Definir se uma vaga placeholder de dupla em torneio pago representa reserva quitada externamente, obrigação ainda a cobrar ou estado incompatível com importação. A decisão precisa constar na criação/edição, na prévia e na validação autoritativa, com destinatário, revisão de preço, meio e evidência. Não transformar `confirmed` legado em prova automática de pagamento. A mudança de preço ou origem entre prévia e gravação deve invalidar a prévia ou passar por revalidação explícita. Para os dois modos, preservar `categoryId`, capacidade, identidade manual, recibos por bloco e recuperação de sucesso parcial. Provar em emulador prévia gratuita → configuração paga → gravação, placeholder pago/quitado, falha após bloco 1, retry idêntico e concorrência de outro organizador.
