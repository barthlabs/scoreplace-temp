---
name: scoreplace-elenco-planilhas
description: Importar ou reconciliar planilhas oficiais de inscritos em torneios Scoreplace, preservando categorias, números, placeholders, identidades e jogos já sorteados. Use em correções de elencos como CULT e MOVEER.
---

# Elenco a partir de planilhas

Trate a planilha indicada pela organização como fonte para os campos que ela controla. Mostre uma prévia por categoria com inclusões, substituições, correções de nome, ausências e duplicidades antes de aplicar. Distingua pessoa, inscrição, dupla, placeholder e conta vinculada; nome igual não prova que duas entradas têm o mesmo UID.

Ao importar uma versão atualizada, preserve a categoria e o número de inscrição de quem já existia, substitua placeholders sem criar outra pessoa, e mantenha partidas, placares e classificação histórica quando o sorteio já ocorreu. Não exponha IDs internos como tarefa para o organizador: a interface pode indicar vínculo de conta de forma simples, enquanto a correspondência por UID é trabalho interno.

Verifique contagens e categorias antes/depois, ausência de duplicatas e o destino de cada substituição. Em torneio sorteado, confira o efeito nos jogos futuros e nos já concluídos separadamente. Não aplique uma planilha a produção nem altere identidades reais sem o escopo e a autorização da tarefa.

Quando a planilha também for o sorteio oficial externo, preserve literalmente confrontos, nomes e grupos. Rótulos de grupo podem se repetir em categorias diferentes; use categoria e grupo juntos para identificá-los. O número da planilha pode ser só identificador de origem: confirme com a organização como numerar a chamada visível. No MOVEER, os 119 números são únicos e seguem a prioridade de chamada aprovada, mesmo quando um jogo começa depois de outro por conflito de atleta; o horário e a quadra permanecem campos independentes. O número original fica só como metadado de auditoria. Uma exceção esportiva confirmada pela organização, como dupla repetida, não autoriza reembaralhar a planilha. Ignore quadra e horário de exportação quando a organização tiver delegado essa distribuição ao ScorePlace. Faça prévia de nomes, confrontos e colisões, backup, transação com precondição de versão, pós-conferência e recibo local antes de considerar o sorteio instalado.
