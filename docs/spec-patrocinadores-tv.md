# Apresentação de patrocinadores na TV

Leitura do código em 07/12/2026. Esta decisão pertence à apresentação da TV, não à regra esportiva do torneio. A posição definitiva dos controles depende do novo design system.

## Contratos encontrados

`tvRotation.placement` aceita `screen`, `court` e `group`. O núcleo `js/tv-layout-core.js` valida `mainDurationSeconds` e `slides[].durationSeconds` como inteiros de 1 a 3600. A porta de configuração persiste os campos e valida que as artes pertencem ao torneio ou à rotação anterior.

Nos modos `screen` e `court`, `mainDurationSeconds` controla o intervalo da tela principal entre imagens. No modo `group` genérico, `js/views/tv-live.js::groupSponsorUrl` alterna as artes com **`slides[].durationSeconds`**. O editor já permite informar essa duração para cada tela e escolher seu alvo (`standing` ou `idleCourt`). Nesse caminho, mudar `mainDurationSeconds` não altera o ciclo das marcas.

O documento histórico tem outro caminho: `moveerStandingSponsorIndex` calcula a rotação entre posições de quadras ocupadas e uma posição da classificação a partir de `mainDurationSeconds`, com piso de três segundos por posição. As artes e o logo são escolhidos por arrays empacotados no aplicativo e por ID. Apenas para esse ID o editor mostra um slider de 8 a 90 segundos. O valor do slider é gravado no mesmo `mainDurationSeconds`, mas sua consequência é diferente daquela do modo `group` genérico. Expor esse slider para todos sem alterar o consumidor criaria um controle sem efeito.

## Decisão que falta explicitar

O organizador deve poder escolher, na configuração da TV, a distribuição das marcas pelos espaços disponíveis e o modo de tempo da rotação. O contrato precisa distinguir pelo menos a duração individual de cada tela do ciclo adaptado à ocupação das quadras. Também precisa dizer quais artes vão para cada posição, como o logo entra no ciclo e o que acontece quando há menos artes que espaços. Essas escolhas precisam usar os arquivos validados de cada torneio; copiar o ID ou as imagens do evento histórico para outro torneio não é configuração.

A implementação deve preservar o comportamento dos documentos publicados até existir configuração equivalente e migração verificada. Um contrato explícito deve produzir o mesmo resultado para dois torneios sintéticos com IDs e nomes diferentes, inclusive na TV ao vivo, no editor, no template e no clone. O desenho final dos controles e dos presets visuais ainda exige trabalho no design system. Ver [spec-identidade-visual-torneio.md](spec-identidade-visual-torneio.md).
