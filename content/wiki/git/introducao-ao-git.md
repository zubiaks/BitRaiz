---
title: Introdução ao Git
description: Compreende o controlo de versões e aprende o fluxo essencial para guardar alterações com segurança.
category: Ferramentas de desenvolvimento
difficulty: Iniciação
tags: git, controlo de versões, github
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---
## O que é o Git?

O **Git** é um sistema de controlo de versões. O Git regista alterações nos ficheiros e permite recuperar estados anteriores, comparar versões e colaborar sem substituir o trabalho de outras pessoas.

> O Git funciona no computador. O GitHub é um serviço online que pode alojar repositórios Git.

## Conceitos essenciais

- **Repositório:** pasta acompanhada pelo Git.
- **Commit:** registo identificado de um conjunto de alterações.
- **Branch:** linha de desenvolvimento separada.
- **Remote:** ligação a uma cópia externa do repositório.
- **Push:** envio de commits locais para o remote.
- **Pull:** obtenção e integração de alterações externas.

## Fluxo inicial

1. Abre o terminal na pasta do projeto.
2. Inicia o repositório com `git init`.
3. Verifica o estado com `git status`.
4. Prepara ficheiros com `git add .`.
5. Cria o commit com `git commit -m "Descrição clara"`.

```powershell
git init
git branch -M main
git add .
git commit -m "Cria a estrutura inicial do projeto"
```

## Antes de cada commit

Confirma sempre:

- Que não existem palavras-passe, tokens ou ficheiros `.env` preparados para commit.
- Que o projeto compila e os testes passam.
- Que o commit contém apenas alterações relacionadas.
- Que a mensagem explica o objetivo da alteração.

## Como confirmar o resultado

Executa:

```powershell
git status
git log --oneline -5
```

O estado esperado depois de um commit completo é `nothing to commit, working tree clean`.

## Fontes recomendadas

- [Documentação oficial do Git](https://git-scm.com/docs)
- [Documentação do GitHub sobre Git](https://docs.github.com/get-started/using-git/about-git)
