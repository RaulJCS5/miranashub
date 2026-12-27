# Publicação do MiranasHub

O Worker `miranashub` publica o site Astro em `dist/` e encaminha a API para `workers/contact/index.ts`. O ficheiro `wrangler.jsonc` define o encaminhamento, a barra final das URLs e a resposta 404. Os redirecionamentos e cabeçalhos continuam em `public/_redirects` e `public/_headers`.

## Configurar uma vez na Cloudflare

Abre **Workers & Pages → miranashub → Settings → Builds**.

| Campo              | Valor                 |
| ------------------ | --------------------- |
| Repositório        | `RaulJCS5/miranashub` |
| Branch de produção | `main`                |
| Diretoria raiz     | `/`                   |
| Build command      | `npm run build`       |
| Deploy command     | `npx wrangler deploy` |

O Workers Builds instala as dependências antes do build e usa a versão do Wrangler fixada em `package.json`. Se já tiveres definido `SKIP_DEPENDENCY_INSTALL`, apaga essa variável para reativar a instalação automática. O Workers Builds lê o Node de `.nvmrc` e o npm de `package.json`. A `main` usa automaticamente `https://miranas.dosantos.org` para canónicos e sitemap. As outras branches geram páginas com `noindex`.

O comando `npx wrangler preview` usa o bloco `previews` de `wrangler.jsonc`. O preview tem o seu próprio limitador de pedidos e o envio pelo formulário fica desligado.

[Documentação do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Imagem e variáveis de build](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)

## Publicar e ligar o domínio

1. Integra por PR para `main`, após aprovação e passagem do check **CI / Qualidade**. A integração Git da Cloudflare publica o commit.
2. Após o primeiro deploy bem-sucedido e na janela aprovada, adiciona `miranas.dosantos.org` em **Settings → Domains & Routes → Add → Custom Domain**. Se o hostname ainda estiver ligado ao Pages, planeia a transferência antes de o desligar. A Cloudflare gere o registo do site e o certificado. Conserva os registos de email do Zoho e do Resend.
3. Confirma o HTTPS, a coleção `/colecoes/natal/`, as duas fichas de Natal, uma página inexistente com estado 404 e `GET /api/contact` com JSON. Com o formulário desativado, a API retorna HTTP 503. Consulta o [guia de email](EMAIL-SETUP.md) para ativar e testar o envio.

[Domínios personalizados](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)

## Verificar em produção

Depois da aprovação do PR e de um deploy bem-sucedido:

1. No Worker `miranashub`, confirma que o deployment ativo corresponde ao commit integrado. Abre o domínio por HTTPS e verifica a página inicial, a navegação, a coleção de Natal, as duas fichas de Natal, `/robots.txt`, `/sitemap-index.xml` e uma URL inexistente com HTTP 404. Experimenta a navegação e os temas claro e escuro no computador e num telemóvel.
2. Em `/contacta-nos/`, escreve e edita os campos antes de interagir com o Turnstile. Usa Tab entre os campos e confirma que o botão espera pela verificação. Em `/api/contact`, HTTP 200 com `{"available":true}` indica que o Worker está ativo para receber pedidos. HTTP 503 com `{"available":false}` indica que o envio está suspenso ou que falta configuração.
3. Envia uma única mensagem de ensaio a partir da página, usando um endereço teu. Confirma a aceitação no site, o evento no Resend, a entrega na caixa Zoho e a resposta para o endereço indicado pelo visitante. Durante o ensaio, verifica os logs em direto do Worker. Consulta o [diagnóstico de email](EMAIL-SETUP.md#diagnóstico) em caso de falha.
4. Confirma no âmbito editorial os perfis sociais temporários e a identificação pública do responsável na política de privacidade. Confirma a continuidade do plano do Zoho e mantém o domínio verificado no Resend.

A configuração de rotas e do domínio permanece no painel. O `wrangler.jsonc` mantém `keep_vars` para preservar as variáveis do painel. O Wrangler conserva os secrets do Worker e o deploy usa apenas Static Assets e o binding de rate limiting. [Configuração e preservação de variáveis, rotas e secrets](https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth)

## Validar ou reverter

```sh
npm ci --include=dev
WORKERS_CI=1 WORKERS_CI_BRANCH=main npm run build
WORKERS_CI=1 WORKERS_CI_BRANCH=main npm run test:build
npx wrangler deploy --dry-run
```

Se o Wrangler indicar que falta o entrypoint, confirma que o commit contém `wrangler.jsonc` na raiz e que o build gerou `dist/`. Para reverter uma publicação, seleciona uma versão anterior em **Deployments** e abre um PR para refletir a reversão no Git. [Rollback de Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/)
