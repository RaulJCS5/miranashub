# Cloudflare Pages

Liga o repositório GitHub autorizado `miranashub` ao Cloudflare Pages pela [integração Git nativa](https://developers.cloudflare.com/pages/configuration/git-integration/).

| Definição              | Valor                                    |
| ---------------------- | ---------------------------------------- |
| Production branch      | `main`                                   |
| Build command          | `npm run build`                          |
| Build output directory | `dist`                                   |
| Root directory         | Raiz do repositório                      |
| Node                   | `22.24.0` via `.nvmrc` ou `NODE_VERSION` |

Deixa a integração instalar as dependências a partir do lockfile verificado. Ativa previews para branches de desenvolvimento. O arranque do projeto Pages tem de acontecer depois de o primeiro PR estar validado, ou depois de a main já poder servir o site. A produção acompanha os merges na main. O GitHub Actions executa só as validações.

## Domínio, HTTPS e SEO

1. Adiciona o domínio aprovado em **Custom domains**, segue o procedimento DNS que o Pages indicar e confirma que o certificado HTTPS está ativo.
2. Define `MIRANAS_SITE_URL` no ambiente **Production** como a origem HTTPS aprovada, sem caminho. Esta variável pública ativa endereços canónicos, sitemap e URLs Open Graph absolutas. Os previews ficam sem esta variável. Sem origem, o HTML inclui a diretiva `noindex`.
3. Faz um novo deploy, verifica o domínio, os redirecionamentos pretendidos, `/robots.txt`, `/sitemap-index.xml`, uma página inexistente e os cabeçalhos em `public/_headers`.
4. Confirma o cabeçalho `X-Robots-Tag: noindex` num preview. Restringe a visibilidade dos previews com Cloudflare Access se o acesso precisar de ser privado. Consulta a [documentação de previews](https://developers.cloudflare.com/pages/configuration/preview-deployments/).

## Recuperação

Em **Deployments**, seleciona um deploy anterior de produção confirmado e usa **Rollback**. Valida a URL de produção e prepara um PR para corrigir o estado da main, que continua a determinar o próximo deploy.
