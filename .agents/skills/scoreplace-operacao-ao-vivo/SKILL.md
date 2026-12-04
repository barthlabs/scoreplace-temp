---
name: scoreplace-operacao-ao-vivo
description: Corrigir ou evoluir a operação ao vivo de torneios Scoreplace, incluindo fila de chamada, presença, quadras, placares, chave futura e tela No Ar. Use quando um ajuste feito em CULT, CAMIS ou MOVEER deve valer para formatos equivalentes.
---

# Operação ao vivo

Antes de alterar uma tela, siga o mesmo jogo da configuração e agenda até a faixa de operação, a partida, a classificação e a tela No Ar. A linha de chamada e a TV podem mostrar janelas diferentes da fila, mas devem derivar do mesmo estado de partidas e fases. Separe jogo previsto, jogo com participantes definidos, jogo chamável, jogo em quadra e jogo encerrado.

Quando houver eliminatória depois da classificatória, verifique que a operação consegue mostrar a chave futura e a origem das vagas mesmo antes de conhecer seus ocupantes, sem permitir chamada prematura. Confira também os critérios configurados de presença, quadra disponível, atleta já em jogo, troca/cancelamento de chamada, W.O. e ordenação da fila. Não resolva um defeito só para o evento pelo seu ID.

Reproduza o cenário no formato original e em outro torneio equivalente. Teste as transições de estado, a atualização da TV e o recarregamento da página; uma renderização correta antes do primeiro placar não prova que a operação continuará correta. Para incidentes em produção, preserve resultados e registros existentes e siga as portas de publicação do repositório.

No sorteio externo Super 8/Fast 8, mantenha `scheduledGameNumber` e `_gameNum` exclusivos para ordenação, fila e identidade. Quando a organização exigir numeração global cronológica, calcule `officialGameNumber` sobre todas as posições da grade, inclusive finais reservadas, por instante real e quadra; mostre esse campo no rótulo de cada tela. Use `officialGroupLabel` com a categoria, pois G1/G2 podem se repetir. Confira sobreposição de atletas e quadras na grade gerada, inclusive quando a planilha repetir uma dupla ou atleta mais vezes que o formato usual. Finais sem adversários definidos ficam reservadas até a fase correspondente. O modo de teste deve preservar o sorteio oficial e não pode restaurar uma fotografia anterior que apagaria configurações recentes.
