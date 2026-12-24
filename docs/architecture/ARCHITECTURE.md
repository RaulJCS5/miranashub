# Arquitetura

Astro gera HTML, CSS e imagens otimizadas em `dist/`. `src/pages` contém as rotas. `src/layouts` e `src/components` implementam a composição geral, a marca e os elementos comuns. `src/features` organiza a lógica e os componentes do catálogo, das coleções e da narrativa.

O conteúdo JSON em `src/content` passa pelas coleções Astro e pelos schemas Zod. O repositório em `src/features/catalog/repository.ts` expõe os dados ao build. `domain.ts` valida IDs, slugs e referências, ordena o catálogo e exclui rascunhos. Os IDs servem de chave para associações e os slugs compõem os endereços públicos. Uma coleção publicada só ganha página individual se tiver pelo menos uma boneca publicada.

A secção Épocas especiais lista as coleções com `seasonal: true`. À medida que forem confirmadas mais épocas, o mesmo conteúdo alimentará a página e o destaque inicial. Os testes unitários exercitam o domínio e os schemas. O teste de build confronta os dados publicados com as páginas e recursos em `dist/`. O Playwright verifica os percursos principais e a apresentação estática em Chromium, Firefox e WebKit.

Consulta as decisões [Astro estático](../adr/0001-astro.md), [catálogo](../adr/0002-catalogo.md) e [CI/CD](../adr/0003-ci-cd.md).
