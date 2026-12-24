# Sistema de design

Os tokens em `src/styles/global.css` definem as cores, escalas tipográficas, espaço entre secções, raios e duração do movimento. O marfim `#FAF7F2` domina o fundo. O rosa suave `#F8E5ED` enquadra a narrativa fotográfica, com o rosa de marca `#F09FD1` nos detalhes. Usa castanho `#55463F` para o corpo, `#322720` para títulos e `#824260` para ênfase e foco.

Os títulos usam Georgia ou uma serifada de sistema. O corpo usa Noto Sans, quando instalada, ou a sans-serif do sistema. Usa fotografia em grande escala e espaço suficiente para legendas. Nas grelhas, os cartões mostram o recorte inteiro, com margens quando necessárias. O hero tem uma janela arqueada e uma fotografia com prioridade de carregamento.

A revelação de secções usa animação CSS ligada ao scroll em browsers compatíveis e respeita `prefers-reduced-motion`. A ficha tem uma coluna descritiva sticky em ecrãs largos. O menu móvel usa `details` e `summary` e o atalho para o conteúdo recebe o primeiro foco.
