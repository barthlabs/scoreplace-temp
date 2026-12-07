# Identidade visual do torneio

Leitura estática em 07/12/2026. A ordem futura das escolhas do organizador será construída no design system; a posição atual dos controles não é uma spec aprovada.

## Contrato observado

O editor já persiste logo, capa e cores em campos declarativos. `js/tv-layout-core.js` valida a geometria da tela No ar; uma disposição de grupos pode ser reconhecida pela posição das seções. Apesar disso, `js/views/dashboard.js` e `js/views/tournaments.js` aplicam uma classe, um brasão e um arranjo de data específicos ao ID do MOVEER. `css/components.css` embute o arquivo da marca e cores dessa classe. `js/views/tv-live.js` ainda usa o mesmo ID para arte e patrocinadores da transmissão. Portanto as opções gerais existentes não reproduzem integralmente essa apresentação em outro torneio.

## Separação necessária

O layout do cartão, a paleta, a imagem do evento e os patrocinadores são decisões diferentes. Layout e paleta são escolhas reutilizáveis; imagens e nomes são dados próprios do evento. Um preset visual pode facilitar a configuração, mas precisa ser editável e validado. Nenhum consumidor deve inferir o estilo do nome ou ID do torneio quando houver escolha explícita. Uma imagem configurada precisa usar origem aprovada pelo aplicativo, texto alternativo apropriado e limites de tamanho; não aceitar URL externa arbitrária apenas para substituir o literal atual.

O tamanho do brasão, a posição da data e o comportamento em celular hoje estão no CSS específico. O design system precisa decidir se viram componente ou variante compartilhada. Não aprovar automaticamente esse desenho como padrão de todos os torneios. `logoUrl` e cores de capa existentes devem ser conferidos antes de criar campos novos, para evitar duas fontes concorrentes para a mesma marca.

## Prova e saída do legado

Após definir a variante, a criação, edição, reabertura e template devem preservar a mesma escolha. Dois torneios sintéticos com IDs e nomes diferentes e a mesma configuração devem renderizar cartão e tela No ar com a mesma estrutura, usando recursos próprios de cada um. Testar ausência de imagem, recurso inválido, contraste, largura móvel, foco e estados de leitura. O ramo por ID só sai quando a apresentação do evento publicado estiver preservada por configuração equivalente e verificada, sem alterar resultados ou operação.
