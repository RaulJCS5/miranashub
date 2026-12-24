# GitHub e proteção da main

Quando a pasta ainda não tiver histórico e permitir escrita em `.git`, estabelece a base com:

```sh
git init -b main
git commit --allow-empty -m "chore: initialize repository"
git switch -c feature/initial-website
```

O commit vazio é a exceção de bootstrap. Depois, inclui a implementação e o lockfile na branch de desenvolvimento. Se já existir histórico, inspeciona `git status`, `git branch` e `git remote -v` e inicia a branch a partir da base existente. Nesta sessão `.git` estava em modo só de leitura e a inicialização foi recusada. O nome indicado para a branch ainda é a intenção de integração.

Com acesso de administração ao GitHub, cria um branch ruleset ativo para a `main` em **Settings → Rules → Rulesets**:

- Exige pull requests.
- Exige o status check **Qualidade**, do workflow **CI**, publicado por GitHub Actions. Seleciona o nome apresentado no GitHub depois de uma execução. Pede que a branch esteja atualizada.
- Bloqueia force-push e eliminação da branch. Mantém a lista de bypass vazia quando o plano permitir.
- Numa equipa, exige revisão conforme a disponibilidade real. Num repositório individual, usa zero aprovações formais e mantém obrigatório o PR com CI bem-sucedida.

A disponibilidade de rulesets depende da visibilidade e do plano. Confirma essa disponibilidade no [GitHub Docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets). Aplica as equivalentes em **Branch protection rules** quando estiverem disponíveis. A proteção só pode ser dada como ativa após verificação no repositório remoto.
