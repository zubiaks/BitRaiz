---
id: article-git-introducao
title: Introdução ao Git
description: Aprende controlo de versões, commits, branches e remotes com um fluxo seguro e reproduzível.
category: Git e GitHub
difficulty: Iniciação
tags: git, controlo de versões, github, commits
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## O que é o Git?

Git é um sistema distribuído de controlo de versões. Mantém o histórico do projeto, permite comparar alterações e trabalhar em linhas separadas. Não é o mesmo que GitHub: Git funciona localmente; GitHub aloja e facilita colaboração.

## Conceitos essenciais

| Conceito     | Função                                       | Onde vive               |
| ------------ | -------------------------------------------- | ----------------------- |
| Repositório  | Projeto acompanhado pelo Git                 | Pasta `.git/`           |
| Working tree | Ficheiros que estás a editar                 | A tua pasta de trabalho |
| Staging area | Alterações preparadas para o próximo commit  | `.git/index`            |
| Commit       | Registo imutável, com autor, data e mensagem | Histórico               |
| Branch       | Referência móvel a um commit                 | `.git/refs/heads/`      |
| Remote       | Repositório externo associado (`origin`)     | `.git/config`           |

![Fluxo de um commit: working tree, staging area e histórico](/assets/wiki/git/fluxo-git.png)

A distinção que mais confunde é entre _working tree_ e _staging area_: podes ter
dez ficheiros alterados e escolher que apenas dois entram no próximo commit.

## Primeiro repositório

```powershell
git init
git branch -M main
git status
git add README.md
git commit -m "Cria a documentação inicial"
```

- `git init` cria `.git/` — a partir daqui a pasta tem histórico;
- `git branch -M main` renomeia a branch inicial (`master` em versões antigas);
- `git status` diz sempre o que está por preparar e por gravar;
- `git add` prepara; `git commit` grava.

Se o commit for recusado com `Author identity unknown`, falta configurar a
identidade:

```powershell
git config --global user.name "Nome do Autor"
git config --global user.email "email@example.com"
```

## Fluxo diário

|   # | Passo                          | Comando                                  |
| --: | ------------------------------ | ---------------------------------------- |
|   1 | Atualizar a branch local       | `git switch main` + `git pull --ff-only` |
|   2 | Criar uma branch para a tarefa | `git switch -c feat/descricao`           |
|   3 | Alterar ficheiros relacionados | (editor)                                 |
|   4 | Rever o que mudou              | `git diff`                               |
|   5 | Executar lint, tipos e testes  | `npm run check`                          |
|   6 | Preparar                       | `git add <ficheiros>`                    |
|   7 | Gravar com mensagem clara      | `git commit -m "…"`                      |
|   8 | Publicar                       | `git push -u origin feat/descricao`      |
|   9 | Integrar após revisão          | Pull Request ou `git merge`              |

O passo 5 antes do 6 não é formalidade: um commit que não passa nos testes é uma
regressão registada no histórico.

## `.gitignore`

Usa `.gitignore` para excluir dependências, caches, builds e segredos:

```text
node_modules/
.next/
.env.local
*.log
```

Cada linha é um padrão: `node_modules/` ignora a pasta inteira, `*.log` todos os
ficheiros com essa extensão e `.env.local` um ficheiro específico. O `.gitignore`
não tem efeito retroativo — para um ficheiro já acompanhado:

```powershell
git rm --cached .env.local
```

`--cached` retira-o do controlo de versões **sem** apagar o ficheiro do disco.

Um ficheiro já acompanhado não deixa de ser acompanhado apenas por ser adicionado ao `.gitignore`.

Com a base pronta, o passo seguinte é trabalhar em linhas separadas: vê [Branches no Git](/wiki/git/branches-git) e, quando duas alterações colidirem, [Conflitos no Git](/wiki/git/conflitos-git). Para a interface gráfica, vê [GitHub Desktop](/wiki/git/github-desktop).

## Boas mensagens

| Fraca                | Porquê                             | Melhor                                     |
| -------------------- | ---------------------------------- | ------------------------------------------ |
| `alterações`         | Não diz o quê nem porquê           | `Adiciona pesquisa por etiquetas à Wiki`   |
| `fix`                | Impossível de encontrar mais tarde | `Corrige link partido em /wiki/redes/dhcp` |
| `wip`                | Não devia chegar à `main`          | `Refatora o loader de laboratórios`        |
| `Atualiza ficheiros` | Vago sobre o efeito                | `Atualiza a versão para 0.5.4`             |

A mensagem deve explicar o **resultado**, não que "houve mudanças". Uma regra
útil: completa a frase "se aplicares este commit, ele…".

## Segurança

Nunca faças commit de palavras-passe, tokens, chaves privadas ou ficheiros
`.env` com valores reais. Remover do commit mais recente pode não remover do
histórico e dos clones.

Se um segredo já foi publicado, apagá-lo do commit **não** chega:

1. **Revoga** a credencial no serviço que a emitiu — é o único passo que resolve;
2. Remove-a do histórico (reescreve commits; coordena com quem tem clones);
3. Verifica se o repositório foi copiado ou indexado por terceiros.

Um segredo publicado é um segredo comprometido, mesmo que o apagues em minutos.

## Diagnóstico

```powershell
git status
git diff
git log --oneline --decorate -10
git remote -v
```

| Comando                            | Responde a                                        |
| ---------------------------------- | ------------------------------------------------- |
| `git status`                       | O que está alterado, preparado ou por acompanhar? |
| `git diff`                         | O que mudou exatamente, linha a linha?            |
| `git log --oneline --decorate -10` | Onde estou no histórico?                          |
| `git remote -v`                    | Para onde vai o `push`?                           |

`git diff` mostra alterações **não preparadas**; para ver o que já está na staging
area usa `git diff --staged`.

## Mini exercício

Cria um repositório de teste, adiciona um README, faz dois commits e usa `git log --oneline` para confirmar o histórico.

Depois de praticar, consulta
[Boas mensagens de commit](/wiki/git/boas-mensagens-de-commit) para tornar o
histórico útil a outras pessoas.

## Fontes

- [Git Reference](https://git-scm.com/docs)
- [GitHub Docs — About Git](https://docs.github.com/get-started/using-git/about-git)
