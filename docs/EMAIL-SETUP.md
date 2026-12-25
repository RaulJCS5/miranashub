# Email e formulário da Miranas

O endereço oficial é `miranas@dosantos.org`. A caixa existe no Zoho Mail e a receção foi testada. Este endereço recebe o formulário e permite às artesãs responder à pessoa que escreveu. O remetente autenticado do formulário é o mesmo endereço e o `Reply-To` contém o email introduzido pelo visitante.

O site estático continua a ser publicado pela integração Git da Cloudflare Pages. O Worker `miranas-contact`, descrito em `wrangler.contact.jsonc`, serve só o endpoint `/api/contact` no domínio oficial. Não há redeploy automático do Worker no pipeline do Pages. O formulário exige que a verificação de segurança, as credenciais e o limite de pedidos estejam disponíveis. O endereço de email permanece visível durante a configuração.

## Caixa de correio e DNS

1. No Zoho Mail Admin Console, confirma o domínio `dosantos.org` e o utilizador `miranas`. Para recriar uma caixa, adiciona o utilizador ao domínio verificado, atribui a licença correspondente e testa a receção a partir de uma conta externa.
2. Mantém no domínio principal os registos MX indicados pelo Zoho para a região da conta. Verifica também o SPF e o seletor DKIM apresentados no painel do Zoho.
3. No Resend, verifica `dosantos.org` como domínio de envio para autorizar `miranas@dosantos.org`. Usa os registos exatos apresentados no painel. O Resend usa um subdomínio de Return Path para os seus registos de envio. Mantém os MX do Zoho no domínio principal e deixa o recebimento do Resend desativado.
4. Confirma que existe apenas um TXT SPF por nome. Se os fornecedores usarem nomes diferentes, cada nome conserva o SPF indicado no painel correspondente. Os seletores DKIM do Zoho e do Resend podem coexistir. Revê `_dmarc.dosantos.org` e confirma nos cabeçalhos de teste que ambos os emissores passam DMARC. Mantém a política vigente durante a verificação.
5. No Resend, gera uma chave com permissão de envio restrita ao domínio e mantém desativado o seguimento de aberturas e cliques para este formulário.

O **Cloudflare Email Routing** encaminha correio e não fornece uma caixa de correio. A ativação no domínio principal entra em conflito com os MX do Zoho. Numa futura migração autorizada, verifica primeiro o destino da reencaminhação, cria a regra do endereço e só depois muda os MX numa janela planeada. A Miranas usa atualmente o Zoho para receção.

[Zoho Mail em Cloudflare DNS](https://www.zoho.com/mail/help/adminconsole/cloudflare.html) · [DMARC no Zoho](https://www.zoho.com/mail/help/adminconsole/dmarc-policy.html) · [Domínios do Resend](https://resend.com/docs/dashboard/domains/introduction) · [Email Routing e conflitos de MX](https://developers.cloudflare.com/email-service/reference/troubleshooting/)

## Turnstile e variáveis

Cria um widget Turnstile gerido para `miranas.dosantos.org`, com a verificação apresentada em português no site. Usa a configuração sem pre-clearance. O código usa a ação `miranas_contact` e o Worker confirma o hostname e a ação através de Siteverify. A chave pública pode constar do HTML. A chave privada pertence ao Worker.

| Local                     | Nome                         | Valor                                                                                         |
| ------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------- |
| Pages, variável de build  | `MIRANAS_TURNSTILE_SITE_KEY` | Site key do widget                                                                            |
| Pages, variável de build  | `MIRANAS_PRIVACY_CONTROLLER` | Identificação pública do responsável pelo tratamento                                          |
| Worker, secret            | `TURNSTILE_SECRET_KEY`       | Chave privada do widget                                                                       |
| Worker, secret            | `RESEND_API_KEY`             | Chave de envio do Resend                                                                      |
| Worker, variável          | `MIRANAS_EMAIL_PROVIDER`     | `resend`                                                                                      |
| Worker, variável          | `MIRANAS_CONTACT_ENABLED`    | `false` durante a preparação, `true` quando autorizares a ativação                            |
| Worker, variável opcional | `MIRANAS_CONTACT_ORIGIN`     | Origem HTTPS exata de um ambiente de ensaio. Em produção deixa por definir                    |
| Worker, binding           | `CONTACT_RATE_LIMITER`       | Configurado em Wrangler, 5 pedidos por minuto, por origem de rede e localização da Cloudflare |

O Worker omite o corpo das mensagens e os detalhes dos fornecedores nos logs da aplicação. O endereço IP serve de chave temporária do limite e não é enviado como argumento para Siteverify. Confirma os controlos de logs, conservação e tratamento dos prestadores no painel antes de ativar o serviço.

[Configurar Turnstile](https://developers.cloudflare.com/turnstile/get-started/) · [Secrets de Workers](https://developers.cloudflare.com/workers/configuration/secrets/) · [Rate Limiting de Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

## Instalar e validar o Worker

Depois de autorizar a publicação do Worker e confirmar a rota no domínio já alojado no Pages:

```sh
nvm use
npm ci
npx wrangler deploy --dry-run --config wrangler.contact.jsonc
npx wrangler deploy --config wrangler.contact.jsonc
npx wrangler secret put RESEND_API_KEY --config wrangler.contact.jsonc
npx wrangler secret put TURNSTILE_SECRET_KEY --config wrangler.contact.jsonc
```

O primeiro deploy real publica a rota com `MIRANAS_CONTACT_ENABLED=false`. Os comandos `secret put` criam e publicam versões do Worker. Introduz os valores apenas nas perguntas interativas do Wrangler ou no painel, como Secrets. Confirma no painel que a rota aponta para o Worker certo e que o limite está associado. Mantém o domínio em proxy no Cloudflare e conserva os registos DNS usados pelo Pages.

Para ensaiar o percurso real antes do merge, usa um subdomínio de preview sob o teu controlo, se autorizado. Associa-o à branch do Pages e cria um Worker de ensaio com outro nome, rota `<domínio-de-ensaio>/api/contact*`, outro `namespace_id` e `MIRANAS_CONTACT_ORIGIN` igual à origem HTTPS desse preview. Autoriza esse hostname no widget de ensaio e usa a respetiva chave pública nas variáveis Preview do Pages. Os pedidos de ensaio também chegam à caixa oficial. As previews normais, sem um Worker associado, mostram o contacto por email.

Antes de publicar, confirma a identificação do responsável, a conservação, os prestadores e as transferências pertinentes na política de privacidade. Na janela autorizada, ativa o Worker com `MIRANAS_CONTACT_ENABLED=true`. Para continuar a usar o Wrangler em futuros deploys, mantém nesse comando o valor aprovado com `--var MIRANAS_CONTACT_ENABLED:true` ou atualiza a configuração de produção. Em seguida, gera um novo build do Pages com a chave pública Production. Se for necessário suspender o formulário, repõe `MIRANAS_CONTACT_ENABLED=false` no Worker.

[Domínio de preview por branch](https://developers.cloudflare.com/pages/how-to/custom-branch-aliases/) · [Rotas de Workers](https://developers.cloudflare.com/workers/configuration/routing/routes/) · [Informação de privacidade no RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=pt)

## Redes sociais e evolução

Edita `src/lib/social.ts` para substituir um URL, mudar a ordem ou definir `enabled: false`. Só muda `temporary` para `false` depois de confirmar que a conta pertence à marca. Os SVG monocromáticos em `public/social/` seguem os símbolos do conjunto Simple Icons.

O endereço oficial e o contrato do formulário vivem em `src/lib/contact.ts`. Os templates e o adaptador Resend estão em `workers/contact/email.ts`. Um futuro fluxo de reserva pode reutilizar a referência pública da criação, a caixa oficial e um template próprio. Um contacto por email só se torna reserva quando as artesãs a confirmam. Um remetente automático, caso seja necessário, deve ser configurado numa etapa própria.

[Simple Icons](https://simpleicons.org/)

## Checklist externa

- [ ] Manter a receção Zoho e confirmar SPF, DKIM e DMARC.
- [ ] Verificar o envio de `dosantos.org` no Resend e criar a chave com permissões de envio.
- [ ] Criar o widget Turnstile, associar os hostnames autorizados e configurar a site key no Pages.
- [ ] Configurar o Worker, a rota, o binding e os dois Secrets.
- [ ] Rever a política de privacidade e configurar `MIRANAS_PRIVACY_CONTROLLER`.
- [ ] Enviar uma mensagem real de ensaio, confirmar a receção no Zoho e testar o `Reply-To`.
- [ ] Confirmar que o frontend mostra indisponibilidade quando o Worker está desligado.
- [ ] Após validação e aprovação do PR, ativar o Worker e confirmar o envio no domínio oficial.
