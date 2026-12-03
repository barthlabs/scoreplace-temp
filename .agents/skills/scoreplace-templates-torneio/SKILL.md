---
name: scoreplace-templates-torneio
description: Criar, corrigir ou reutilizar templates de torneio no Scoreplace, como CONFRA, CULT e MOVEER, garantindo que outro organizador consiga revisar e configurar o mesmo formato sem copiar dados do evento.
---

# Templates de torneio

Use um torneio anterior como exemplo de configuração, não como fonte de participantes ou resultados. Compare o que a organização escolheu na criação, no sorteio, nas fases, na pontuação, na agenda e na apresentação com o que o template realmente salva e restaura. O editor de criação deve mostrar essas escolhas e permitir alterá-las antes de criar o novo torneio.

Quando uma capacidade nova entrar no configurador, percorra também o ciclo salvar template → carregar template → revisar → criar torneio → executar a regra. Inclua as configurações por fase, inclusive o formato de placar da eliminatória, e os modelos da tela No Ar quando forem parte da escolha. Deixe nomes, datas, local, elenco, jogos, placares, artes e regulamento próprios para o novo evento; recursos visuais reutilizáveis devem aceitar arquivos escolhidos pelo organizador.

Verifique com um segundo torneio e, quando a opção puder variar, altere ao menos um valor depois de aplicar o template. Uma cópia que só funciona com o ID ou nome do torneio original não é um template funcional. Consulte `js/views/create-tournament.js`, `js/views/format2.js`, `js/views/tv-layout-editor.js` e os testes de template conforme a alteração.
