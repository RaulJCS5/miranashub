# Arquitetura

Astro gera HTML, CSS e imagens otimizadas em `dist/`. `src/pages` contém as rotas. `src/layouts` e `src/components` implementam a composição geral, a marca e os elementos comuns. `src/features` organiza a lógica e os componentes do catálogo, das coleções e da narrativa.

O conteúdo JSON em `src/content` passa pelas coleções Astro e pelos schemas Zod. O repositório em `src/features/catalog/repository.ts` carrega as entradas e entrega os dados ao domínio. `domain.ts` valida IDs, slugs e referências, ordena o catálogo e exclui rascunhos. Os IDs servem de chave para associações e os slugs compõem os endereços públicos. Uma coleção publicada só ganha página individual se tiver pelo menos uma boneca publicada.

As páginas usam o resultado de `getCatalog()` para consultar as bonecas por coleção, obter a boneca em destaque e listar as coleções sazonais. O destaque usa a primeira boneca marcada com `featured` na ordem pública, ou a primeira boneca publicada. A abertura usa a primeira coleção sazonal publicada com bonecas. As páginas decidem como apresentar estes dados.

O tema usa tokens em `src/styles/theme.css`. O script de início em `public/theme.js` aplica a preferência guardada antes dos estilos. O seletor fica no cabeçalho e o CSS segue o sistema quando não há uma preferência explícita. A configuração partilhada de contacto está em `src/lib/contact.ts`. O Worker em `workers/contact` valida as mensagens e usa um adaptador de email. O código do Worker fica fora de `dist/`.

Os testes unitários exercitam o domínio e os schemas. O teste de build confronta os dados publicados com as páginas e recursos em `dist/`. A CI testa o Worker com respostas simuladas e valida o HTML estático dos builds de preview e produção. O Playwright verifica os percursos principais e a apresentação estática em Chromium, Firefox e WebKit.

Consulta as decisões [Astro estático](../adr/0001-astro.md), [catálogo](../adr/0002-catalogo.md) e [CI/CD](../adr/0003-ci-cd.md).
