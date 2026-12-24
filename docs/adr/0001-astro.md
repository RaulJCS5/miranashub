# ADR 0001 · Astro estático

**Decisão aceite.** Gerar HTML estático com Astro, Content Collections, TypeScript strict e CSS com Tailwind 4. A montra tem conteúdo que muda por publicação e a navegação funciona sem hidratação. As imagens são transformadas durante a build, que produz uma pasta pronta para um serviço estático.

O conteúdo precisa de um novo build quando muda. Funcionalidades futuras que exijam estado vão requerer uma arquitetura adicional.
