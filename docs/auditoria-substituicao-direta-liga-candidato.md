# Substituição direta da Liga: origem do candidato

**Base:** código e execução sintética em 08/12/2026. A prova abaixo exercita o motor e o corpo real da callable com transação e gravador substituídos; não executa `_gravaTorneio`, Firestore ou a tela. A regra deve depender da configuração e do estado esportivo, nunca do nome do torneio.

## Contrato observado

A tela de substituição oferece a espera, e a chamada `substituteLigaGroupDirect` envia `absentUid` e `subUid`. A callable em `functions-autodraw/index.js` exige organização, resolve o ausente pelo UID do grupo e procura o nome do substituto por identidade em `participants`, `standbyParticipants`, `waitlist` e `monarchWaitlist`. Ela não verifica, nesse ponto, que o substituto esteja na espera ou fora de um grupo já ocupado.

No motor `js/views/liga-substitution.js`, `_ligaSubstituteNow` tenta copiar a entrada da espera. Se não a encontra, constrói uma entrada com `subUid` e `subName`. Quando o UID já está em `participants`, marca essa entrada como substituta e troca a vaga do ausente. `_rewriteSlot` protege jogos com resultado e reescreve jogos futuros, `group.players` e `classifCongelada` para a identidade nova.

## Contraexemplo executado

Executei `functions-autodraw/draw-core.js::runLigaAction` com um grupo sintético `[Old, Active]`, ambos com UID e já no elenco, sem pessoa na espera. Pedi a troca `Old → Active` pelo caminho `_ligaSubstituteNow`. O motor devolveu `{ok:true, changed:true}` e o grupo terminou com `players:['Active','Active']` e `playersUids:['active','active']`. `Old` ficou inativo; a espera permaneceu vazia. Portanto a validação de origem e disponibilidade do candidato não está no motor.

Executei também o corpo real de `substituteLigaGroupDirect`, incluindo `_applyLigaGroupAction` e os resolvedores de identidade, com `_leTorneio` retornando a mesma fotografia sintética fresca e `_gravaTorneio` substituído por um capturador. A callable devolveu `ok:true` e entregou ao capturador `playersUids:['active','active']`. Isso confirma que a guarda de organização e o resolvedor de identidade da callable não barram esse candidato. O capturador não comprova que o gravador real persista o estado.

Uma segunda execução isolada de `_rewriteSlot`, com jogo concluído 7–2, jogo futuro e `classifCongelada`, preservou o jogo concluído em `Old`, reescreveu o futuro para `New` e trocou a linha congelada para `New` com as mesmas duas vitórias. Isso implementa a decisão histórica de **preservar quem jogou e transferir a posição**, mas a classificação congelada já não serve sozinha como lista de autores dos pontos. O histórico do jogo precisa continuar disponível como fonte desses fatos.

## Até a fronteira de escrita

`_applyLigaGroupAction` entrega a fotografia alterada a `_gravaTorneio`, como confirmou a execução do handler. O gravador chama `reconcileRosterStates` no legado e depois o plano de escrita; a fronteira `_applyWriteBoundary` chama `_foldMonarchGroups`. Executei `reconcileRosterStates` e `_foldMonarchGroups` reais sobre a fotografia com `playersUids:['active','active']`: ambos conservaram os dois UIDs. O primeiro usa um `Set` para descobrir pessoas alocadas e remove cópias da **espera**; ele não valida multiplicidade de vagas no grupo. O segundo compacta jogos do grupo sem resolver essa multiplicidade. A leitura de `_gravaTorneio` e `write-plan.js` não encontrou guarda de UID repetido no grupo antes de planejar a escrita. Isso estreita a lacuna até a fronteira, mas não prova que o SDK/Firestore aceite todos os campos do torneio sintético nem que uma regra posterior externa não recuse a transação.

## Contrato a explicitar

Definir elegibilidade do substituto por estado: inscrição válida, categoria, espera/folga, presença, alocação em outro grupo ou jogo, e fase. A organização pode ter autoridade para executar a troca diretamente; essa autoridade não equivale a poder ocupar duas vagas com a mesma pessoa. O servidor deve conferir a disponibilidade sobre a fotografia relida na transação, antes de chamar o motor, e rejeitar duplicação de UID no grupo e nos jogos futuros. A transferência da posição deve manter a autoria dos resultados já publicados e a identidade que vale para o corte seguinte em campos/projeções distinguíveis.

**Evidência P:** motor, `_rewriteSlot`, reconciliação e compactação reais em memória, além do corpo real da callable com Firestore/gravador simulados. **Evidência T:** leitura do gravador, plano e cliente. Pendente: executar o gravador e a transação real em emulador com torneio sintético, teste de concorrência e leitura da classificação na interface.
