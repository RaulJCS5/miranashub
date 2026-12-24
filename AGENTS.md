# Instruções para o MiranasHub

- Escreve a interface e a documentação em português de Portugal. Usa factos confirmados e fotografias autorizadas das criações.
- Preserva `references/miranas-logo.png` como referência canónica. Mantém a geometria da boneca e o coração no peito nas variantes transparentes, em rosa e branco. Usa as variantes documentadas e conserva a assinatura «Só têm olhos, porque falam com o coração.».
- Trabalha em Astro estático, TypeScript strict e CSS com tokens. Mantém conteúdos, domínio e componentes independentes. Preserva URLs publicadas.
- Mantém a navegação utilizável sem JavaScript, o foco por teclado, alternativas textuais e a preferência por movimento reduzido.
- Faz alterações em branches `feature/*`, `fix/*`, `chore/*` ou `docs/*` e usa Conventional Commits. Integra por PR com CI verde. A única exceção é um commit vazio de bootstrap para inicializar uma main inexistente.
- Antes de pedir revisão, executa `npm run lint`, `npm run format:check`, `npm run check`, `npm test`, `npm run build` e `npm run test:e2e`.
- Mantém a montra editorial. Uma evolução comercial requer uma decisão de arquitetura independente.
