# Email e formulário da Miranas

O endereço oficial é `miranas@dosantos.org`. A caixa existe no Zoho Mail e a receção foi testada. Este endereço recebe o formulário e permite às artesãs responder à pessoa que escreveu. O remetente autenticado do formulário é o mesmo endereço e o `Reply-To` contém o email introduzido pelo visitante.

O Worker `miranashub` publica o site estático e serve o endpoint `/api/contact` no domínio oficial. Os campos podem ser preenchidos em qualquer estado. O botão de envio é disponibilizado quando o Worker está ativo e o Turnstile conclui a verificação. A ligação de email direto permanece acessível.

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

| Local                             | Nome                         | Valor                                                                                         |
| --------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------- |
| Workers Builds, variável de build | `PUBLIC_TURNSTILE_SITE_KEY`  | Site key do widget                                                                            |
| Workers Builds, variável de build | `MIRANAS_PRIVACY_CONTROLLER` | Identificação pública do responsável pelo tratamento                                          |
| Worker, secret                    | `TURNSTILE_SECRET_KEY`       | Chave privada do widget                                                                       |
| Worker, secret                    | `RESEND_API_KEY`             | Chave de envio do Resend                                                                      |
| Worker, variável                  | `MIRANAS_CONTACT_ENABLED`    | `false` durante a preparação, `true` quando autorizares a ativação                            |
| Worker, variável opcional         | `MIRANAS_CONTACT_ORIGIN`     | Origem HTTPS exata de um ambiente de ensaio. Em produção deixa por definir                    |
| Worker, binding                   | `CONTACT_RATE_LIMITER`       | Configurado em Wrangler, 5 pedidos por minuto, por origem de rede e localização da Cloudflare |

O Worker omite o corpo das mensagens e os detalhes dos fornecedores nos logs da aplicação. O endereço IP serve de chave temporária do limite e não é enviado como argumento para Siteverify. Confirma os controlos de logs, conservação e tratamento dos prestadores no painel antes de ativar o serviço.

[Configurar Turnstile](https://developers.cloudflare.com/turnstile/get-started/) · [Secrets de Workers](https://developers.cloudflare.com/workers/configuration/secrets/) · [Rate Limiting de Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

## Ativar o formulário

Configura a chave pública do Turnstile e a identificação do responsável nas variáveis de build. Guarda os dois secrets em **Settings → Variables and Secrets** do Worker `miranashub`. O [guia de publicação](DEPLOYMENT.md) indica a configuração base do Worker.

O formulário só carrega o Turnstile quando a chave pública e a identificação do responsável estão definidas. Se faltar uma delas, o build de produção avisa e publica a montra com o envio indisponível e a ligação de email direto acessível.

Quando a política de privacidade estiver confirmada, ativa o envio com `MIRANAS_CONTACT_ENABLED=true` no painel. Esta variável permite suspender só o envio, com `false`, sem recorrer a um deploy Git ou alterar as credenciais. O endpoint público `GET /api/contact` indica apenas disponibilidade. Um HTTP 200 com `{"available":true}` confirma que as configurações de runtime estão presentes.

### Diagnóstico

- **Campos editáveis e botão indisponível.** Confirma que `PUBLIC_TURNSTILE_SITE_KEY` e `MIRANAS_PRIVACY_CONTROLLER` estão nas variáveis de build e que o build ativo foi realizado depois de as definir. Em caso de HTTP 503 na API, valida a ativação, a presença dos dois secrets e o binding `CONTACT_RATE_LIMITER`.
- **A verificação de segurança falha.** Confirma que a chave pública e a privada pertencem ao mesmo widget Managed e que o widget autoriza `miranas.dosantos.org`. O Worker valida a resposta do Siteverify, o hostname e a ação `miranas_contact` em cada POST. O widget renova desafios expirados.
- **O envio falha ou demora.** Usa **Logs → Live** do Worker durante um único ensaio autorizado. A mensagem `miranas.contact.service_failure` indica apenas a etapa e o estado HTTP, sem IP, conteúdo, credenciais ou respostas dos fornecedores. No Resend, verifica a permissão de envio da chave e o estado do domínio. Um limite temporário pode exigir nova tentativa. A mesma mensagem conserva a referência, a hora da primeira tentativa e a chave de idempotência durante a nova tentativa. O Resend aceita a chave durante 24 horas.
- **A página confirma aceitação, mas a mensagem não chegou.** Consulta o evento de envio no Resend e verifica a caixa e o spam no Zoho. A confirmação no site indica que a API do Resend aceitou o pedido. A entrega e a possibilidade de responder confirmam-se na caixa de correio.

O envio usa a API HTTPS do Resend, com remetente `Miranas <miranas@dosantos.org>` e o email do visitante em `Reply-To`. O Zoho recebe a mensagem e não requer credenciais no Worker. Mantém a configuração já comunicada para `dosantos.org`: região Ireland, Return-Path `send` e seguimento de aberturas e cliques desativado. A referência técnica e a hora UTC da primeira tentativa constam das versões HTML e texto. Usa o [procedimento de verificação em produção](DEPLOYMENT.md#verificar-em-produção) para fechar o ensaio.

[Validação Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) · [Envio por API e formatos de email](https://resend.com/docs/api-reference/emails/send-email) · [Chaves de idempotência](https://resend.com/docs/dashboard/emails/idempotency-keys)

## Redes sociais e evolução

Edita `src/lib/social.ts` para substituir um URL, mudar a ordem ou definir `enabled: false`. Só muda `temporary` para `false` depois de confirmar que a conta pertence à marca. Os SVG monocromáticos em `public/social/` seguem os símbolos do conjunto Simple Icons.

O endereço oficial e o contrato do formulário vivem em `src/lib/contact.ts`. Os templates e o adaptador Resend estão em `workers/contact/email.ts`. Um futuro fluxo de reserva pode reutilizar a referência pública da criação, a caixa oficial e um template próprio. Um contacto por email só se torna reserva quando as artesãs a confirmam. Um remetente automático, caso seja necessário, deve ser configurado numa etapa própria.

[Simple Icons](https://simpleicons.org/)

## Checklist externa

- [ ] Manter a receção Zoho e confirmar SPF, DKIM e DMARC.
- [ ] Verificar o envio de `dosantos.org` no Resend e criar a chave com permissões de envio.
- [ ] Criar o widget Turnstile, associar os hostnames autorizados e configurar a site key no Workers Builds.
- [ ] Confirmar o domínio do Worker, o binding e os dois secrets.
- [ ] Rever a política de privacidade e configurar `MIRANAS_PRIVACY_CONTROLLER`.
- [ ] Enviar uma mensagem real de ensaio, confirmar a receção no Zoho e testar o `Reply-To`.
- [ ] Confirmar que o frontend mostra indisponibilidade quando o Worker está desligado.
- [ ] Confirmar o plano atual do Zoho e a continuidade da caixa oficial antes de terminar uma eventual avaliação.
