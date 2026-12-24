# Identidade Miranas

A assinatura é «Só têm olhos, porque falam com o coração.». O símbolo oficial está em `references/miranas-logo.png`, um PNG RGB de 1254 × 1254. Tem dois olhos, cabelo com rosa, braços erguidos, saia e pernas alongadas. Preserva os contornos, as proporções e a ausência de boca, nariz e asas. O nome em texto usa a fonte editorial do site como complemento.

| Ficheiro em `public/brand/`            | Utilização                                                       |
| -------------------------------------- | ---------------------------------------------------------------- |
| `navegacao.webp`                       | Símbolo de traço branco sobre rosa para o cabeçalho e rodapé.    |
| `avatar.webp`                          | Variante quadrada redimensionada para perfil e narrativa visual. |
| `simbolo-branco.png`                   | Traço branco com fundo transparente.                             |
| `simbolo-mono.png`                     | Traço castanho com fundo transparente.                           |
| `favicon.ico` e `apple-touch-icon.png` | Ícones PNG/ICO com arredondamento a cargo da plataforma.         |

O rosa `#F09FD1` foi obtido pela cor mais frequente entre amostras regulares das margens do PNG. O original tem variação cromática subtil. As versões transparentes estimam a cobertura do traço pelo canal verde e preservam a sua geometria raster. Nos tamanhos mais pequenos, os pormenores perdem definição. Para regenerar os derivados, usa `python3 scripts/derive-brand.py` com Pillow.

A referência Ivory orienta a economia do traço e da composição. A foto original da Bailarina mostra anjos decorativos ao fundo. As imagens importadas das restantes bonecas conservam o cenário visível dentro do recorte. Usa as imagens fornecidas pelo responsável do projeto e confirma os direitos de publicação antes de enviar o repositório ou o site para um serviço público. Mantém as referências de inspiração fora do site gerado. A tipografia usa fontes instaladas no sistema de quem visita o site.
