# Publicação do MiranasHub

O domínio oficial é **https://miranas.dosantos.org**. O código está no repositório GitHub `RaulJCS5/miranashub` e a branch de produção é `main`. O Astro gera ficheiros estáticos na pasta `dist/`. O GitHub Actions valida os commits e os pull requests. A publicação compete à integração Git nativa da Cloudflare Pages.

## GitHub

1. Confirma que a `main` é a branch predefinida e que o workflow **CI** tem uma execução bem-sucedida.
2. Em **Settings**, abre **Rules** e depois **Rulesets**. Cria uma regra ativa para `main`. Exige PR e o check **Qualidade** do workflow **CI**. Bloqueia force-push e eliminação da branch. Mantém vazia a lista de bypass quando o plano permitir.
3. Define as aprovações conforme os colaboradores disponíveis. Num projeto individual, usa zero aprovações formais e mantém o PR e a CI obrigatórios. As proteções dependem do plano e da visibilidade do repositório. [Referência de rulesets do GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).

## Configuração da Cloudflare Pages

Em **Workers & Pages**, cria ou configura um projeto **Pages** com **Connect to Git**, limitando o acesso da aplicação GitHub ao repositório `RaulJCS5/miranashub`. A primeira operação **Save and Deploy** pode publicar a revisão de `main`. Executa-a na janela autorizada para publicação. [Integração GitHub do Pages](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/).

| Campo                  | Valor para o MiranasHub                                                     |
| ---------------------- | --------------------------------------------------------------------------- |
| Project name           | `miranashub`, se disponível na conta                                        |
| Production branch      | `main`                                                                      |
| Build system version   | Version 3                                                                   |
| Framework preset       | Astro                                                                       |
| Build command          | `npm run build:pages`                                                       |
| Build output directory | `dist`                                                                      |
| Root directory         | Raiz do repositório, campo vazio                                            |
| Preview branches       | Branches de desenvolvimento autorizadas ou todas as branches fora da `main` |

O comando `build:pages` executa `npm ci --include=dev`, `astro build` e a validação do artefacto. Inclui as dependências de desenvolvimento porque o compilador, a integração CSS e os testes do build são usados durante a publicação. O lockfile é a fonte de versões da instalação. [Configuração de build](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Imagem e variáveis de build](https://developers.cloudflare.com/pages/configuration/build-image/).

| Variável                  | Production                     | Preview            |
| ------------------------- | ------------------------------ | ------------------ |
| `NODE_VERSION`            | `26.15.1`                      | `26.15.1`          |
| `SKIP_DEPENDENCY_INSTALL` | `1`                            | `1`                |
| `MIRANAS_SITE_URL`        | `https://miranas.dosantos.org` | Deixar por definir |

Usa a imagem v3. Confirma que qualquer valor de `NODE_VERSION` no painel coincide com `.nvmrc` em produção e em preview. Se o painel não definir esta variável, o Pages lê a versão em `.nvmrc`. O Node 26.15.1 LTS inclui npm 11.21.3. Na imagem v3, a versão do npm acompanha a versão do Node. [Distribuição oficial do Node 26.15.1](https://nodejs.org/pt/download/archive/v26.15.1).

A integração fornece `CF_PAGES`, `CF_PAGES_BRANCH` e `CF_PAGES_COMMIT_SHA`. O Astro exige a origem oficial nos builds Pages de `main`. As restantes branches geram HTML e cabeçalhos com `noindex`, mesmo se receberem a variável de produção. Também há regras `X-Robots-Tag` para o domínio público padrão e os aliases de preview do Pages. O `robots.txt` permite a leitura da diretiva. Para restringir o acesso humano ao preview, configura Cloudflare Access. [Variáveis do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables) · [Previews do Pages](https://developers.cloudflare.com/pages/configuration/preview-deployments/).

Quando houver um endereço de email autorizado para divulgação, define `MIRANAS_CONTACT_EMAIL` nas variáveis do ambiente de build do Pages. O endereço fica público no HTML e os pedidos abrem na aplicação de email da pessoa que visita o site. Nas fichas, o assunto inclui o nome da boneca. Localmente, usa a mesma variável no terminal ou em `.env`. Quando está por definir, a página de contactos informa que ainda não há um canal publicado.

## Domínio, DNS e HTTPS

1. Abre o projeto Pages e adiciona **miranas.dosantos.org** em **Custom domains**. Faz esta associação antes de criar manualmente qualquer CNAME.
2. Se a zona **dosantos.org** estiver na mesma conta Cloudflare, verifica o registo criado pelo Pages. Se estiver noutro fornecedor de DNS, cria o registo abaixo nesse fornecedor depois de o Pages indicar o destino.
3. Aguarda que o domínio e o certificado apareçam como ativos. Confirma uma resposta HTTPS sem erros de certificado. Para redirecionar HTTP para HTTPS, usa uma regra limitada a `miranas.dosantos.org` se a zona não tiver redirecionamento aplicável.

| Tipo  | Nome                                                       | Destino                                                         |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| CNAME | `miranas`, ou `miranas.dosantos.org` conforme o fornecedor | Host `*.pages.dev` atribuído ao projeto e indicado no dashboard |

O hostname `*.pages.dev` ainda precisa de confirmação externa. A publicação deste subdomínio não requer alterar nameservers nem os registos do domínio de topo. O HSTS do repositório aplica-se apenas a `miranas.dosantos.org`. [Custom domains do Pages](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Validação antes e depois do merge

Para reproduzir o build de produção num terminal com as versões fixadas:

```sh
nvm use
CF_PAGES=1 CF_PAGES_BRANCH=main \
  MIRANAS_SITE_URL=https://miranas.dosantos.org npm run build:pages
```

O build anterior gera apenas ficheiros locais. O teste valida o catálogo, as imagens, as ligações, a configuração de segurança e o SEO. Os E2E usam o build estático e podem ser executados a seguir, com `npx playwright install chromium firefox webkit` e `npm run test:e2e`.

1. Antes do merge, valida o PR, o check **Qualidade** e o preview Pages do mesmo commit. Confirma o cabeçalho `X-Robots-Tag: noindex` e a ausência de sitemap no preview.
2. Quando houver autorização de publicação, integra o PR na `main` protegida. A integração Pages produz o deploy automático de produção, com o SHA da `main` visível em **Deployments**.
3. Confirma a página inicial e o acesso direto a `/colecoes/natal/`, `/bonecas/natal-fitas-vermelhas/` e `/bonecas/natal-meias-riscadas/`. A coleção deve apresentar as duas fichas.
4. Confirma `/robots.txt`, `/sitemap-index.xml`, que tem o alias `/sitemap.xml`, e `/favicon.ico`. Confirma a origem dos canónicos e das imagens Open Graph. Uma URL inexistente deve devolver HTTP 404 com a página do projeto.
5. Valida os cabeçalhos e a cache. HTML e recursos sem hash revalidam a cada utilização. Os ficheiros com hash em `/_astro/` usam cache imutável. Opcionalmente verifica a pré-visualização da partilha depois de o domínio estar público. [Headers do Pages](https://developers.cloudflare.com/pages/configuration/headers/) · [Servir ficheiros estáticos](https://developers.cloudflare.com/pages/configuration/serving-pages/).

## Reverter uma publicação

Em **Deployments**, escolhe uma publicação de produção anterior que esteja saudável e usa **Rollback**. Confirma o SHA servido pelo domínio, verifica novamente as fichas de Natal e abre um PR de correção ou reversão para a `main`. A branch continua a determinar o próximo deploy automático. [Rollbacks do Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/).

## Diagnóstico

| Sintoma                                                | Verificação                                                                                                                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `astro: not found` ou erro de engines                  | Confirma Node e npm, `SKIP_DEPENDENCY_INSTALL=1` e o comando `npm run build:pages`.                                                                                            |
| Build de produção sem canónicos ou com erro de origem  | Confirma a branch de produção `main` e a variável `MIRANAS_SITE_URL` no ambiente Production. Altera-a no dashboard e gera um novo build autorizado.                            |
| O preview mostra dados antigos                         | Compara o SHA em **Deployments** com o do PR. Confirma que o preview está ativado para a branch usada.                                                                         |
| O site mostra uma coleção antiga só no domínio oficial | Compara o SHA e o preview com produção. Verifica regras de cache do domínio que possam reter HTML depois de um deploy.                                                         |
| A ficha dá 404 ao abrir diretamente                    | Confirma o ficheiro `dist/bonecas/<slug>/index.html`, a pasta `dist` como output configurado e a revisão publicada.                                                            |
| CNAME sem resposta ou HTTPS pendente                   | Confirma a associação em **Custom domains**, o CNAME indicado pelo Pages e eventuais restrições CAA. Verifica também se uma regra de acesso impede a validação do certificado. |

## Checklist externa

- [ ] Autorizar a aplicação GitHub da Cloudflare para o repositório certo.
- [ ] Ativar e confirmar o ruleset de `main` e o check obrigatório **Qualidade**.
- [ ] Configurar o projeto Pages, as branches e as variáveis por ambiente.
- [ ] Na janela autorizada, publicar a revisão aprovada e associar o domínio.
- [ ] Confirmar CNAME, certificado, HTTPS e os testes do domínio de produção.
