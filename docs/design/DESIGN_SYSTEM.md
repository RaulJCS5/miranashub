# Sistema de design

Os tokens em `src/styles/theme.css` atribuem cores semânticas a cada tema. Em `src/styles/global.css` ficam as escalas tipográficas, os espaços, os raios e a duração do movimento. No tema claro, o marfim `#FAF7F2` domina a abertura e o verde suave distingue as épocas. No tema escuro, o fundo ameixa `#191619` enquadra as fotografias e o rosa `#EDB8CA` realça o foco e os apontamentos de texto. O rosa de marca `#F09FD1` aparece no símbolo de ambos os temas.

A hierarquia usa Georgia ou outra serifada de sistema nos títulos e Noto Sans, quando instalada, ou a sans-serif do sistema no corpo. O itálico destaca frases curtas. A abertura usa uma janela arqueada e uma fotografia com prioridade de carregamento. Os cartões têm um passe-partout de tom linho, preservam o enquadramento das fotografias e oferecem uma ligação que inclui a imagem e o título. As fichas mantêm a proporção natural e oferecem ligação à imagem WebP de maior tamanho.

A navegação compacta usa `details` e `summary` até 900 px e em ecrãs táteis de pouca altura. O menu tem a sua própria área de scroll quando necessário. O seletor de tema é partilhado pelo cabeçalho em todos os tamanhos. No telemóvel, a montra geral mantém um cartão por fila. A seleção da abertura e o destaque sazonal usam dois cartões por fila. O rodapé agrupa os percursos editoriais e de contacto.

O atalho para o conteúdo recebe o primeiro foco. As ações de texto e os cartões mostram foco visível, e os estados de rato mantêm-se discretos. A revelação CSS ligada ao scroll aplica-se ao texto editorial em browsers compatíveis e respeita `prefers-reduced-motion`.
