# Sistema de design

Os tokens em `src/styles/theme.css` atribuem cores semânticas a cada tema. Em `src/styles/global.css` ficam as escalas tipográficas, os espaços, os raios e a duração do movimento. No tema claro, o marfim `#FAF7F2` domina a abertura e o verde suave distingue as épocas. No tema escuro, o fundo ameixa `#191619` enquadra as fotografias e o rosa `#EDB8CA` realça o foco e os apontamentos de texto. O rosa de marca `#F09FD1` aparece no símbolo de ambos os temas.

A hierarquia usa Georgia ou outra serifada de sistema nos títulos e Noto Sans, quando instalada, ou a sans-serif do sistema no corpo. O itálico destaca frases curtas. A abertura usa uma janela arqueada e uma fotografia com prioridade de carregamento. Os cartões têm um passe-partout de tom linho, preservam o enquadramento das fotografias e oferecem uma ligação que inclui a imagem e o título. As fichas mantêm a proporção natural e oferecem ligação à imagem WebP de maior tamanho.

A navegação compacta usa `details` e `summary` até 900 px e em ecrãs táteis de pouca altura. O cabeçalho acompanha a leitura quando há altura disponível. Em paisagem, o menu usa a altura dinâmica do browser e tem uma área de scroll própria. Com JavaScript, também fecha com Escape e ao tocar fora. O seletor de tema é partilhado pelo cabeçalho em todos os tamanhos.

As margens laterais, o cabeçalho e o rodapé usam as áreas seguras do ecrã. Nas listagens, a montra passa a uma coluna abaixo de 360 px e mantém duas colunas nos restantes telemóveis. As imagens dos cartões declaram tamanhos que acompanham a grelha. A ficha mantém a fotografia na proporção original e oferece uma área de toque de pelo menos 44 px para ampliar a imagem.

O atalho para o conteúdo recebe o primeiro foco. As ações de texto e os cartões mostram foco visível, e os estados de rato mantêm-se discretos. A revelação CSS ligada ao scroll aplica-se ao texto editorial em browsers compatíveis e respeita `prefers-reduced-motion`.
