# Gerir o conteúdo

## Adicionar uma boneca

1. Confirma que a peça é das Miranas e que há autorização para mostrar a fotografia. Verifica os elementos do cenário e recorta o enquadramento para retirar elementos identificáveis sempre que possível. Retira os metadados pessoais da cópia de publicação. Guarda o original à parte.
2. Guarda a cópia otimizada em `src/assets/dolls/<slug>.webp`. Podes usar JPEG ou PNG se ajustares a extensão no conteúdo. O Astro gera tamanhos responsivos a partir desta imagem.
3. Copia `src/content/dolls/bailarina.json` para `src/content/dolls/<slug>.json`. Atribui um `id` estável e um `slug` único em cada conjunto. Usa letras minúsculas, algarismos e hífen em ambos. Define `title`, `description`, pelo menos uma imagem com `src` relativo ao JSON e `alt` descritivo. Acrescenta uma legenda quando ajuda a interpretar a imagem.
4. Preenche `materials`, `dimensions` e `details` apenas se os dados forem conhecidos. Ajusta `order` para ordenar a grelha e `featured` para assinalar uma candidata ao destaque da página inicial.
5. Mantém `status: "draft"` enquanto editas. Muda para `"published"`, corre o build e revê o catálogo e a ficha em `/bonecas/<slug>/`. Os IDs e os slugs continuam reservados em rascunho. Para mudar o slug de uma ficha já publicada, cria um redirecionamento em `public/_redirects` e verifica-o no Pages.

## Adicionar uma coleção ou época especial

1. Cria um JSON a partir de `src/content/collections/natal.json` e atualiza o ID, slug, título, descrição e imagem.
2. Se a coleção for sazonal, define `"seasonal": true`. Ordena as coleções publicadas com `order`. A primeira coleção sazonal com peças publicadas é destacada no início.
3. Introduz `collectionId` com o ID da coleção nas fichas relevantes. Publica a coleção e pelo menos uma boneca associada. Revê `/colecoes/`, `/colecoes/<slug>/` e, para uma coleção sazonal, `/epocas-especiais/`. A página da coleção começa pelos cartões das bonecas. Uma fotografia já usada num cartão da mesma coleção é apresentada uma única vez nessa página.

## Fotografias entregues

`miranas_images/` contém os originais de trabalho e está excluída do Git e do deploy. `scripts/prepare-doll-photos.py` regista os recortes das fotografias importadas e pode ser repetido com Pillow quando os originais estão disponíveis. A imagem numerada 3 repete a Bailarina e a 2 mostra outra vista da mesma peça natalícia que a 1. A imagem sem número mostra um ornamento e ficou fora do catálogo de bonecas. Os títulos atuais descrevem as peças visíveis e podem ser revistos pela marca sem mudar os URLs.
