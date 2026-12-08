---
id: article-git-merge
title: Git Merge
description: Integrar alterações entre branches.
category: Git e GitHub
difficulty: Intermédio
tags: git, merge
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

## O que é um merge

Um merge junta duas linhas de histórico. O Git procura o **commit base comum**
(onde as branches se separaram), compara as duas pontas com ele e aplica as
diferenças. Só há conflito quando as duas pontas alteraram **a mesma região** do
mesmo ficheiro.

![Merge: um commit com dois pais](/assets/wiki/git/merge-commit.png)

## Fluxo

```bash
git switch main
git pull --ff-only
git merge feat/wiki
```

O merge faz-se **na** branch que recebe: estando na `main`, é a `main` que
integra. Atualizar antes evita integrar sobre uma versão antiga.

## Os três resultados possíveis

| Situação                                     | O que o Git faz                       | Como fica o histórico                |
| -------------------------------------------- | ------------------------------------- | ------------------------------------ |
| A `main` não mudou desde a criação da branch | _Fast-forward_: avança o ponteiro     | Linear, sem commit novo              |
| A `main` recebeu commits entretanto          | Cria um commit de merge com dois pais | Mostra quando a integração aconteceu |
| As duas pontas mudaram a mesma região        | Pára e marca conflitos                | Fica a meio até resolveres           |

## Vantagens

- Mantém o histórico real: vês que a funcionalidade foi desenvolvida em paralelo;
- Não reescreve commits que outras pessoas já podem ter;
- É reversível com `git revert -m 1 <commit>`.

## Cuidados

- Commits de merge frequentes tornam o histórico ruidoso — em projetos com
  revisão por Pull Request, a plataforma costuma oferecer squash;
- Um merge de uma branch longa e desatualizada gera conflitos grandes de uma só
  vez: sincroniza a branch com a `main` ao longo do trabalho.

## Verificar

```bash
git log --oneline --graph --decorate -10
git branch --merged
```

`git branch --merged` lista as branches já integradas na atual — as que podes
eliminar com segurança (`git branch -d`).

## Ligações

- Procedimento completo e resolução de conflitos: [Laboratório Git 003](/laboratorios/git/laboratorio-003-merge);
- Antes de integrar: [Branches no Git](/wiki/git/branches-git);
- Quando falha: [Conflitos no Git](/wiki/git/conflitos-git).

## Fonte

- [git-merge](https://git-scm.com/docs/git-merge)
- [Git Branching — Basic Merging](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging)
