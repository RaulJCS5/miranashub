# Refinamento global

## Decisões editoriais

A abertura mantém a assinatura aprovada e a Bailarina como primeira imagem. A partir dela é possível abrir a montra ou as coleções. Seguem-se três peças da montra com roupas distintas, ambas as criações de Natal, um pormenor da confeção e a história familiar. A seleção editorial é mantida na página de abertura e usa apenas fichas publicadas. O catálogo integral continua em `/bonecas/`.

Os cartões partilham a moldura, a proporção e os estados de interação. A própria fotografia liga à ficha. A ficha liga à coleção, quando existe, e disponibiliza a fotografia WebP maior e a página de contactos. Os canais da marca continuam por confirmar, pelo que a página de contactos mantém o estado informativo. As 15 bonecas, 15 fotografias, nomes de rotas e variantes do símbolo foram preservados.

A partilha Open Graph inclui as dimensões da imagem e usa uma fotografia publicada nas páginas institucionais quando há uma origem configurada. O sitemap, os redirecionamentos e as regras de cache do build estático continuam compatíveis com o Pages. A aplicação conserva o catálogo separado da apresentação e não precisa de hidratação para navegar ou abrir imagens.

## Comparação de build

A base é o commit da auditoria `199706a`. Os dois builds foram gerados com Node 22.24.0, a mesma origem de teste e o mesmo lockfile. Os valores gzip resultam da compressão local dos ficheiros gerados, sem incluir cabeçalhos, CDN ou pedidos de rede.

| Recurso                             |             Antes |            Depois |
| ----------------------------------- | ----------------: | ----------------: |
| HTML da página inicial, gzip        |            2515 B |            3306 B |
| CSS do build, gzip                  |            4383 B |            4906 B |
| Ficheiros JavaScript para o browser |                 0 |                 0 |
| WebP mais pequeno do hero           | 25 136 B a 360 px | 20 774 B a 320 px |
| Páginas HTML                        |                24 |                24 |

O HTML e o CSS cresceram com a seleção de criações e a reorganização editorial. A variante menor do hero está disponível para ecrãs estreitos e as galerias abaixo da dobra mantêm carregamento diferido. A diferença entre os dois ficheiros WebP é uma medição do artefacto, não uma medição de download ou de LCP.

## Validação

Foram executados lint, verificação de formatação, Astro check, 19 testes unitários, build e seis verificações do artefacto estático. Os testes cobrem a presença de todas as fichas, as duas entradas de Natal, as imagens em tamanho maior, os caminhos internos e os metadados. O Playwright foi tentado em Chromium, Firefox e WebKit através da configuração do projeto. O ambiente bloqueou a rede de loopback antes de arrancar o servidor. O arranque direto do Chromium também foi bloqueado. As capturas antes e depois, o Lighthouse, os Core Web Vitals e a confirmação em iPhone real ficaram por medir.
