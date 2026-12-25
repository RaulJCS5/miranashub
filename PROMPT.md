# Instruções de implementação do MiranasHub

## Missão e autonomia
Atua como arquiteto de software, frontend engineer, designer de marca e responsável pela qualidade. Desenvolve integralmente o projeto na pasta `miranashub`, em português de Portugal. Não te limites a propor um plano: inspeciona a pasta, cria os ficheiros, implementa, instala dependências, executa testes e build, corrige problemas e documenta o resultado. Preserva trabalho existente. Não inventes credenciais nem publiques recursos externos sem autorização. Se uma etapa depender de acesso externo, conclui tudo o que for localmente possível e documenta o bloqueio.

## Produto e identidade
Miranas é um projeto familiar de duas artesãs (mãe e tia do proprietário do projeto), que criam manualmente bonecas de tecido, incluindo costura, roupa e acessórios. A assinatura da marca é **«Não têm boca, porque falam com o coração.»** O website é uma montra institucional e editorial, não uma loja nesta fase. Deve divulgar o trabalho, transmitir carinho, autenticidade e qualidade, e apresentar as criações reais. Não inventar nomes das artesãs, datas, testemunhos, contactos ou coleções existentes.

### Referências obrigatórias
- `references/miranas-logo.png`: logótipo final aprovado. Preservar exatamente a identidade, silhueta, cabelo, dois olhos, ausência de boca e nariz, braços levantados, saia e pernas alongadas. Não redesenhar nem acrescentar asas. Fundo rosa e traço branco orgânico. É a referência canónica, não uma proposta a substituir.
- `references/ivory-reference.webp`: inspiração para simplicidade, traço orgânico e personalidade gráfica; não copiar a flor ou outros elementos distintivos.
- `references/boneca-original.webp`: fotografia real da bailarina. Os anjos decorativos ao fundo não são parte da boneca nem produtos Miranas. Não alterar a criação nem apresentar imagens inventadas como produtos reais.

Criar assets derivados para favicon, avatar, logótipo em navegação, versão monocromática e transparente, preservando a geometria. Se vetorizar, validar visualmente contra o original e manter o PNG canónico; não chamar SVG a uma imagem raster embutida. Documentar limitações. Usar wordmark complementar simples, sem alterar o símbolo aprovado.

## Direção artística
Combinar a identidade lúdica e minimalista da Ivory Therapy com a narrativa de scroll e apresentação de produto da Apple, sem copiar layouts ou marcas. Estética artesanal contemporânea, não infantil nem genérica. Rosa do logótipo como assinatura, marfim #FAF7F2 como base, rosa suave #F8E5ED, verde sálvia #B5C1AE opcional e castanho #55463F para texto. Extrair a cor rosa efetiva do asset aprovado. Garantir contraste WCAG AA. Tipografia editorial nos títulos e sans-serif legível no corpo; fontes locais com licença documentada ou alternativas de sistema. Espaço negativo generoso, fotografias grandes, composição assimétrica equilibrada, poucos contornos e sombras. Criar tokens CSS para cores, tipografia, espaçamentos, raios e movimento.

## Experiência e páginas
- `/`: hero com assinatura exata e fotografia real, CTA «Descobrir as Miranas», narrativa visual ao fazer scroll, destaque de criações, detalhes de costura, processo e história familiar.
- `/bonecas/`: catálogo editorial responsivo, filtros apenas quando existirem dados suficientes, estados vazios úteis.
- `/bonecas/[slug]/`: página estática individual com galeria, descrição, materiais, dimensões e detalhes quando conhecidos; omitir dados desconhecidos.
- `/colecoes/` e `/colecoes/[slug]/`: coleções reais, sem inventar produtos; não expor páginas vazias desnecessariamente.
- `/a-nossa-historia/`: apresentar o projeto familiar com factos confirmados.
- `/processo/`: valorizar costura, tecidos e confeção, sem inventar etapas específicas.
- `/contactos/`: mostrar apenas canais confirmados; se não existirem, não apresentar formulários falsos ou links fictícios.
- Página 404 coerente, navegação móvel acessível, footer discreto.

Usar scroll storytelling com revelações suaves, aproximações de detalhes, transições e secções sticky pontuais. GSAP/ScrollTrigger apenas quando acrescentar valor, com cleanup e progressive enhancement. Não sequestrar scroll, não bloquear conteúdo, respeitar prefers-reduced-motion. O website deve funcionar sem JavaScript para conteúdo e navegação essenciais. Otimizar imagens responsivas, dimensões explícitas, lazy loading abaixo da dobra e hero otimizado. Não usar vídeos pesados, stock genérico ou fotografias de bonecas fictícias. Usar a fotografia disponível como primeira criação; placeholders de desenvolvimento devem ser identificados e não publicados como produtos reais.

## Arquitetura técnica
Usar Astro estável, TypeScript strict, Tailwind CSS compatível com a versão escolhida, React islands apenas se necessários, Astro Content Collections e validação Zod conforme API da versão instalada. Usar npm e lockfile, Node LTS compatível fixado em .nvmrc e engines. Output exclusivamente estático para `dist/`; sem SSR, servidor, base de dados, autenticação ou backend nesta fase. Preferir componentes Astro e CSS nativo; evitar dependências redundantes e abstrações prematuras.

Organizar por responsabilidades: `src/components/{ui,layout,brand,animations}`, `src/features/{catalog,collections,storytelling}`, `src/content/{dolls,collections}`, `src/pages`, `src/layouts`, `src/styles`, `src/assets`, `src/lib`, `src/types`, `public/brand`, `tests/{unit,e2e}`, `docs`, `.github`. Adaptar a estrutura às convenções reais do Astro. Não criar pastas vazias sem propósito.

Separar conteúdo, domínio do catálogo e apresentação. Definir schemas para bonecas e coleções com identificador estável, slug, título, descrição, imagens com alt, coleção opcional, materiais/dimensões opcionais, destaque, ordem e estado draft/published. Validar slugs únicos e referências. Criar funções de acesso ao catálogo isoladas da UI para permitir migração futura para CMS ou API. Não implementar interfaces ou serviços especulativos de comércio eletrónico. Documentar evolução futura para preços, SKU/variantes, stock, encomendas, pagamentos e expedição através de módulo separado e backend seguro. Nunca confiar no cliente para preços, stock ou pagamentos futuros. Manter URLs estáveis e conteúdo reutilizável.

## Git, GitHub e Cloudflare Pages
Repositório pretendido: `miranashub`. Inspecionar estado Git e remotes. Se vazio, inicializar Git e criar apenas o commit mínimo de bootstrap na main quando necessário para estabelecer a branch base; documentar esta exceção. Todo o desenvolvimento subsequente deve ocorrer em branches `feature/*`, `fix/*`, `chore/*` ou `docs/*`. Criar `feature/initial-website` para a implementação inicial. Nunca fazer commits diretos na main, force-push ou contornar proteção. Usar Conventional Commits. Integrar exclusivamente por Pull Request com CI bem-sucedida e revisão conforme disponibilidade de colaboradores. Não exigir aprovação impossível num projeto individual; documentar essa decisão. Não fazer merge ou push remoto sem autorização explícita. Criar template de PR e CONTRIBUTING.md.

Criar GitHub Actions CI para pull requests e pushes relevantes: npm ci, lint, formatação check, typecheck (astro check), testes unitários, build e testes E2E Chromium contra build estático. Fixar versões de ferramentas/actions de forma adequada, permissões mínimas, cancelar execuções obsoletas e não expor secrets. Criar Dependabot. Documentar Ruleset/Branch Protection: exigir PR, status checks com nomes reais dos jobs, bloquear force-push e eliminação da main, impedir bypass quando disponível. Explicar limitações do plano GitHub se aplicáveis; não alegar proteção ativa sem verificar.

Publicação: Cloudflare Pages com integração GitHub nativa, production branch `main`, build `npm run build`, output `dist`, root do repositório, Node compatível. Preview deployments para branches/PRs; produção apenas após merge na main. Não criar GitHub Pages nem duplicar deploy via Actions/Wrangler se a integração nativa for utilizada. Documentar configuração, domínio personalizado, HTTPS, rollback, variáveis públicas e previews. Se previews forem públicos, documentar como restringir acesso quando necessário e evitar indexação. Não inventar domínio ou URL de produção. Preparar configuração local; não afirmar que GitHub/Cloudflare foram configurados sem confirmação.

## SEO, acessibilidade e segurança
HTML semântico, lang pt-PT, títulos e descrições únicos, canonical e sitemap quando domínio confirmado, Open Graph, robots, dados estruturados apenas factuais, navegação por teclado, focus visível, alt descritivo, contraste AA, reduced motion. Não usar analytics, cookies não essenciais ou trackers por defeito. Não incluir secrets no frontend ou repositório. Validar URLs externas e dependências. Documentar direitos das imagens e fontes. Não publicar dados pessoais ou contactos sem autorização.

## Documentação obrigatória
Criar README.md com instalação, comandos, arquitetura, conteúdo e deploy; AGENTS.md com regras persistentes de desenvolvimento, design, Git, testes e preservação do logótipo; CONTRIBUTING.md; docs/brand/BRAND_GUIDELINES.md; docs/design/DESIGN_SYSTEM.md; docs/architecture/ARCHITECTURE.md; docs/deployment/CLOUDFLARE_PAGES.md; docs/deployment/GITHUB_RULESETS.md; docs/roadmap/ROADMAP.md; ADRs para Astro/static, catálogo e CI/CD. Documentar passo a passo como adicionar uma boneca, fotografias e coleções sem alterar componentes. Manter PROMPT.md e referências. Não criar documentação repetitiva ou contraditória.

## Qualidade e aceitação
Disponibilizar scripts dev, build, preview, lint, format, format:check, check, test, test:e2e. Usar Vitest para schemas e lógica relevante; Playwright para navegação, catálogo, páginas individuais, viewport móvel, teclado, reduced motion e ausência de erros críticos. Testar desktop/tablet/mobile, links, imagens, overflow, build e rotas estáticas. Fazer auditoria visual com browser quando disponível; caso contrário declarar limitação. Procurar bom desempenho Lighthouse sem prometer métricas não medidas. Verificar que não existem preços, carrinho, checkout, login ou funcionalidades comerciais ativas. Garantir que o logo aprovado e a frase exata são utilizados e que os anjos de fundo não são confundidos com criações.

## Sequência de execução
1. Inspecionar pasta, assets, ferramentas e Git; registar decisões e plano curto.
2. Estabelecer branch de desenvolvimento e scaffold estático.
3. Criar identidade, tokens, layout e componentes.
4. Implementar conteúdo real disponível, catálogo e páginas.
5. Implementar animações progressivas e responsividade.
6. Configurar CI, testes, documentação e instruções de Cloudflare/GitHub.
7. Executar validações, corrigir falhas e rever visualmente.
8. Entregar resumo com ficheiros, comandos executados, resultados reais, branch, decisões, limitações, tarefas externas e próximos passos. Não declarar testes ou deploy bem-sucedidos se não foram executados. Deixar o projeto pronto para revisão e PR.

O objetivo final é um website estático premium, simples de manter e genuinamente Miranas, com uma base evolutiva para comércio eletrónico sem complexidade antecipada.
