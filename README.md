# MiranasHub

Montra editorial das Miranas, bonecas de tecido feitas à mão por duas artesãs da mesma família. O site é escrito em português de Portugal e gera HTML estático com Astro.

## Desenvolvimento

Usa Node 26.15.1 LTS e o npm 11.21.3 incluído na distribuição oficial. O projeto fixa estas versões em `.nvmrc` e `package.json`. Usa `npm ci` nos checkouts com lockfile sincronizado. Se alterares dependências, executa `npm install` e inclui o lockfile atualizado no PR.

```sh
nvm use
npm ci
npm run dev
```

| Comando                | Resultado                                           |
| ---------------------- | --------------------------------------------------- |
| `npm run build`        | Gera o site em `dist/`.                             |
| `npm run preview`      | Serve o último build localmente.                    |
| `npm run lint`         | Verifica o código com ESLint.                       |
| `npm run format`       | Aplica a formatação do projeto.                     |
| `npm run format:check` | Verifica a formatação.                              |
| `npm run check`        | Verifica os tipos e os componentes Astro.           |
| `npm test`             | Executa os testes unitários.                        |
| `npm run test:build`   | Confirma catálogo, links, imagens e SEO em `dist/`. |
| `npm run test:e2e`     | Testa o build em Chromium, Firefox e WebKit.        |

Antes dos testes do build e dos E2E executa `npm run build`. Para os E2E, instala também os browsers com `npx playwright install chromium firefox webkit`. Antes do primeiro PR, executa também `npm run format` com as dependências instaladas.

Se a porta 4321 estiver ocupada, escolhe outra porta para o preview de testes. Por exemplo, executa `PLAYWRIGHT_PORT=4322 npm run test:e2e`.

## Conteúdo e publicação

- [Adicionar bonecas, fotografias e coleções](docs/architecture/CONTEUDO.md)
- [Arquitetura](docs/architecture/ARCHITECTURE.md)
- [Auditoria do catálogo e do build](docs/quality/AUDITORIA.md)
- [Identidade visual](docs/brand/BRAND_GUIDELINES.md)
- [Sistema de design](docs/design/DESIGN_SYSTEM.md)
- [Contribuir](CONTRIBUTING.md)
- [GitHub e regras da main](docs/deployment/GITHUB_RULESETS.md)
- [Publicar através do Cloudflare Workers](docs/DEPLOYMENT.md)
- [Configurar contactos, Turnstile, Resend e redes sociais](docs/EMAIL-SETUP.md)
- [Verificar a publicação em produção](docs/DEPLOYMENT.md#verificar-em-produção)
- [Evolução do projeto](docs/roadmap/ROADMAP.md)

## Validação das dependências

Quando atualizares dependências, executa `npm audit`, `npm run lint`, `npm run format:check`, `npm run check`, `npm test` e `npm run build`. Depois da build, valida o site com `npm run test:e2e` num ambiente que permita abrir o servidor de preview local.

As revisões do Astro e do Sharp em `package.json` tratam os avisos que levaram à atualização da cadeia de build. A cadeia transitiva do SVGO tem alertas que dependem de correções a montante. O site gera ficheiros estáticos a partir de imagens locais autorizadas e não oferece submissão de imagens ou otimização a pedido.
