# PDF de regulamento ligado a um ID histórico

Leitura do checkout `8b4d95c25` em 08/12/2026. Escopo: decisão de apresentação em `js/views/rules.js`, identidade em `js/views/tournaments-utils.js` e recurso `assets/regulamento-neon-nightmare-2026.pdf`. Não houve consulta a documentos reais, navegador ou publicação.

## Trilha observada

`renderRules` carrega primeiro a referência do regulamento da subcoleção, quando o leitor Firestore está disponível. Falha nessa leitura produz erro e opção de tentar novamente; não seleciona o PDF embutido. Quando recebe uma referência, escolhe os dois HTMLs históricos pelos pares ID/SHA-256 ou o leitor comum do anexo. Só depois, na ausência de referência, chama `_isNeonTournament(t)`. Esse helper reconhece um ID histórico e um sandbox com `isSandbox === true` e `sandboxOf` igual ao ID original. O nome do torneio não participa da escolha.

Nesse ramo sem anexo, a página incorpora `/assets/regulamento-neon-nightmare-2026.pdf` em `iframe` e oferece abrir e baixar o mesmo arquivo. O recurso é um PDF empacotado no repositório, não um arquivo escolhido por configuração ou obtido da subcoleção. Assim, uma nova configuração idêntica em outro ID não reproduz esta apresentação; um sandbox vinculado a herda.

## Prova e limite

`node tests/regulamento-neon.test.js` passou. O teste cobre ID original, sandbox vinculado, outro ID com o mesmo nome, renomeação, caminho do recurso e SHA-256 do PDF. Uma sonda em VM executou `renderRules` com o mesmo ID: com referência de regulamento, chamou o leitor de anexo; sem referência, renderizou `data-neon-regulation`. A sonda interceptou o leitor antes da busca dos bytes e não prova download, autorização Firestore nem aparência no navegador.

## Contrato a reconstruir

A apresentação do regulamento deve ser uma decisão explícita e versionada do torneio, com recurso associado quando necessário, preservada na criação, edição, reabertura e modelo. O arquivo anexado e sua integridade são fatos distintos da apresentação. O fallback histórico só pode sair após censo do documento e sandboxes vinculados, definição de migração do recurso e comparação da apresentação resultante. Não converter o nome ou o ID em tipo de torneio.
