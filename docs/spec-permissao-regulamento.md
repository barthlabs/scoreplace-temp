# Envio do regulamento

## Regra aprovada em 10/12/2026

A organização e os árbitros confirmados podem enviar ou substituir o regulamento de qualquer torneio ao qual pertencem. Essa permissão é fixa; não há escolha no editor ou em modelos. Árbitros apenas convidados, participantes e visitantes não podem enviar. O sandbox continua restrito ao seu dono.

## Fontes e execução

`js/domain/regulation-upload-policy.js` decide a exibição do botão em `js/views/rules.js` e é copiado para `functions/vendor/regulation-upload-policy.js`, consumido por `functions/tournament-regulation.js`. A callable relê o torneio antes do upload e novamente antes de confirmar a revisão; uma confirmação de árbitro revogada entre as duas leituras bloqueia o envio. `computeAdminUids` identifica a organização; a lista `arbitros` exige o mesmo UID com `status:'confirmed'`.

O antigo campo `regulationUploadPolicy`, inclusive o valor `organization`, não altera a autorização. Clientes antigos podem enviá-lo na criação e na edição, mas as portas do servidor descartam o campo. Torneios existentes conservam o atributo histórico sem migração ou regravação; torneios novos não o recebem. Arquivo, revisão, recibo e permissões de leitura não mudam.

## Provas

Os testes de política e upload cobrem dois IDs, valores legados ausente/restritivo/inválido, organização, árbitro confirmado, convidado, pessoa sem vínculo e revogação entre transações. Testes do editor e de criação/edição verificam ausência do controle, payload sem o campo e compatibilidade com cliente antigo. A permissão de leitura do arquivo e a do sandbox são verificadas separadamente.
