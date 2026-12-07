# Resultados mostrados na TV

Contrato implementado em 07/12/2026. Trata-se da seleção editorial dos jogos exibidos em “Últimos resultados”, separada do placar e da classificação oficiais.

## Contrato observado

O snapshot escolhe o dia operacional do resultado mais recente, filtra jogos concluídos, folgas e descansos e ordena os resultados por horário. A escolha `tvResultVisibility:{version:1,hidden:[{phaseIndex,category}]}` oculta apenas combinações explícitas de fase e categoria, por comparação exata. Lista vazia mostra todos. O filtro não muda jogos, placares, classificação ou encerramento. O editor da TV apresenta as combinações das categorias e fases atuais, preserva exclusões órfãs para revisão e permite mostrar todos. A mesma escolha é salva na criação, edição, modelos de torneio e clonagem. A cópia de um documento histórico sem campo materializa a apresentação resolvida como configuração explícita, sem herdar seu ID.

## Validação e compatibilidade

O núcleo `js/domain/tv-result-visibility.js` valida a escolha e é vendorizado para as portas de criação, edição e salvamento de modelos no servidor. Aceita até 64 combinações únicas com fase 0..11 e categoria não vazia de até 160 caracteres. Valor explícito inválido é recusado na escrita; na leitura, o painel da TV mostra um aviso e não exibe resultados. O cliente novo e o servidor gravam lista vazia na criação. Edição de documento antigo sem tocar a escolha conserva a ausência do campo. Modelo antigo sem campo continua aceito; modelo com campo inválido é recusado antes de gravar.

Somente o documento histórico sem o campo e com layout de grupos conserva a exclusão anterior das quatro categorias (`Fem B`, `Fem C`, `Masc C`, `Masc PROFESSORES`) na fase 0. Uma lista explícita, inclusive vazia, prevalece para qualquer ID. A posição definitiva do controle no design system ainda não foi aprovada; `tvScreens` continua responsável apenas pelos layouts por fase.

## Prova e saída do legado

`tests/tv-result-visibility.test.js`, `tests/tv-live-snapshot.test.js`, `tests/tv-layout-editor.test.js`, `tests/template-fmt2-canonical.test.js`, `functions/test-own-library-core.js` e `tests/l7-creation-replay-emulator.test.js` exercitam o núcleo, snapshot, editor, modelos, clone e portas do servidor. Depois de migração autorizada do documento histórico e equivalência verificada, remover o único fallback por ID do núcleo.
