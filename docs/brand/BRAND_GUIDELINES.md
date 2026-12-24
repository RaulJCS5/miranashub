# Identidade Miranas

A assinatura é «Só têm olhos, porque falam com o coração.». O PNG canónico de 1254 × 1254 está em `references/miranas-logo.png` e conserva o desenho aprovado. As variantes de utilização acrescentam um pequeno coração no peito, inspirado no bordado da Bailarina. O nome em texto usa a fonte editorial do site como complemento.

| Ficheiro em `public/brand/` | Utilização                                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `logo-pink.svg`             | Símbolo principal do site e favicon em interfaces claras.                                                            |
| `logo-white.svg`            | Símbolo para superfícies escuras ou coloridas.                                                                       |
| `favicon.svg`               | Variante branca para separadores com suporte SVG.                                                                    |
| `favicon.ico`               | Alternativa branca com fotogramas de 16, 32 e 48 px.                                                                 |
| `apple-touch-icon.png`      | Variante rosa de 180 × 180 px para atalhos Apple. O dispositivo pode compor a transparência com o seu próprio fundo. |

O rosa `#F09FD1` corresponde à cor dominante nas margens da referência. As variantes têm a mesma geometria e usam apenas o traço vetorial, o coração e um enquadramento quadrado que contém a boneca dentro do círculo inscrito. Nos ícones pequenos, o coração e os olhos podem ficar subtis devido à resolução.

Depois de instalar as dependências do projeto, gera as variantes com `node scripts/derive-brand.mjs`. O script extrai os contornos do PNG canónico, usa o mesmo caminho vetorial para todas as cores e rasteriza os ícones com o Sharp.

A referência Ivory orienta a economia do traço e da composição. A foto original da Bailarina mostra anjos decorativos ao fundo. As imagens importadas das restantes bonecas conservam o cenário visível dentro do recorte. Usa as imagens fornecidas pelo responsável do projeto e confirma os direitos de publicação antes de enviar o repositório ou o site para um serviço público. Mantém as referências de inspiração fora do site gerado. A tipografia usa fontes instaladas no sistema de quem visita o site.
