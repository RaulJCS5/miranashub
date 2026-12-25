# Auditoria MiranasHub

## Catálogo

| Conjunto            | Bonecas publicadas nos dados |           Cartões no build | Fotografias distintas |
| ------------------- | ---------------------------: | -------------------------: | --------------------: |
| Natal               |                            2 | 2 na coleção e 2 na montra |                     2 |
| Bonecas sem coleção |                           13 |               13 na montra |                    13 |
| Total               |                           15 |               15 na montra |                    15 |

As 15 fotografias WebP de publicação referenciadas existiam com a grafia esperada. A capa da coleção de Natal reutiliza a fotografia das meias riscadas e conta uma vez. As duas fichas de Natal são `/bonecas/natal-fitas-vermelhas/` e `/bonecas/natal-meias-riscadas/`. A publicação tem uma coleção confirmada e nenhuma ficha em rascunho.

Os 15 JPEG originais de trabalho foram revistos. Dois ficheiros contêm duas bonecas cada e já deram origem a recortes separados. A imagem n.º 2 é outra vista da mesma peça natalícia que a n.º 1. A n.º 3 repete a Bailarina apresentada a partir da referência original. A imagem sem número mostra um ornamento de Natal, sem confirmação de pertença ao catálogo de bonecas. Estes três ficheiros foram mantidos na pasta de originais. A imagem de inspiração e o PNG canónico são referências de marca. Os contactos e redes sociais continuam a aguardar confirmação dos canais da marca.

### Inventário das fichas

| Ficha publicada           | Origem da fotografia              |
| ------------------------- | --------------------------------- |
| Bailarina                 | `references/boneca-original.webp` |
| Vestido marfim            | JPEG n.º 4                        |
| Vestido de rosas          | JPEG n.º 5, peça da esquerda      |
| Vestido verde floral      | JPEG n.º 5, peça da direita       |
| Laço verde                | JPEG n.º 6                        |
| Vestido rosa às pintas    | JPEG n.º 7                        |
| Vestido azul              | JPEG n.º 8, peça da esquerda      |
| Renda e pintas            | JPEG n.º 8, peça da direita       |
| Vestido vermelho floral   | JPEG n.º 9                        |
| Calças cor-de-rosa        | JPEG n.º 10                       |
| Tranças ruivas            | JPEG n.º 11                       |
| Vestido roxo              | JPEG n.º 12                       |
| Flores e pintas           | JPEG n.º 13                       |
| Natal com fitas vermelhas | JPEG n.º 1                        |
| Natal com meias riscadas  | JPEG n.º 14                       |

## Visibilidade da coleção de Natal

O HTML anterior já continha os dois cartões, com a associação ao ID `miranas-natal`. Não havia paginação, limite, filtro por época atual nem pedido assíncrono que os omitisse. O problema reproduzido na apresentação era a ordem da página. A capa, que já era a fotografia de um dos cartões, vinha antes da grelha e preenchia a largura disponível. Os 683 × 1375 px da origem projetavam-se em cerca de 2512 px de altura num contentor de 1248 px. Isto empurrava as duas fichas para muito abaixo do primeiro ecrã.

A grelha passa a ser o primeiro bloco após o título, e a galeria da coleção mostra apenas fotografias que não sejam repetidas nos cartões. A capa continua a servir o índice, o destaque sazonal e a partilha. O primeiro cartão de cada grelha recebe prioridade de imagem, e os restantes conservam o carregamento diferido. As grelhas partilham a marcação e os tamanhos responsivos de imagem. As listas mantêm semântica explícita para tecnologias de apoio, e a navegação compacta aplica-se também a 768 px.

## SEO e deploy

Um build de ensaio com todas as fichas em rascunho revelou que o sitemap incluía páginas de coleções marcadas com `noindex`. O sitemap passou a respeitar essa diretiva, e a montra vazia passou a emiti-la também. A CI verifica a igualdade entre os endereços canónicos do HTML e os que existem no sitemap. As fotografias de partilha Open Graph agora respeitam a dimensão disponível, e a página de coleções usa a capa da primeira coleção publicada.

## Verificação

- `npm run test:build` comprova as associações no HTML estático, as fichas esperadas, os caminhos internos, fontes de imagem e metadados. O teste adapta-se aos dados publicados.
- O Playwright cobre percursos, atualização direta das fichas, navegação sem JavaScript, teclado, movimento reduzido, consola, respostas HTTP e dimensões a 320, 375, 390, 768, 1024, 1280, 1440 e 1920 px. O CI configura Chromium, Firefox e WebKit.
- O ambiente da auditoria bloqueou a ligação ao servidor local de preview com `EPERM`. A execução E2E, a confirmação visual das páginas no browser e a medição de LCP, CLS e INP ficaram pendentes. O build estático foi analisado diretamente e não contém ficheiros JavaScript para a navegação. A folha CSS tem cerca de 14,8 kB antes de compressão. As combinações de texto castanho e rosa escuro sobre os fundos marfim, rosa suave e verde claro têm contraste calculado entre 6,01:1 e 8,42:1.
- O lockfile passou a resolver esbuild 0.28.2, acima da versão corrigida para o aviso [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr). A causa confirmada refere-se ao código e ao build analisados. O estado do deploy e da cache do domínio na Cloudflare exige um endereço confirmado ou acesso ao projeto.
