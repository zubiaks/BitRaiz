---
id: article-git-github-desktop
title: GitHub Desktop
description: Usa GitHub Desktop para rever alterações, criar commits, branches, pull requests e sincronizar o projeto com segurança.
category: Git e GitHub
difficulty: Iniciação
tags: github desktop, git, commits, branches
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## Para quem é útil?

GitHub Desktop apresenta operações Git numa interface gráfica. É adequado para quem está a começar, mas também é útil para rever alterações e gerir branches sem memorizar comandos.

## Interface principal

| Área               | Função                                        | Equivalente em linha de comandos |
| ------------------ | --------------------------------------------- | -------------------------------- |
| Current repository | Repositório selecionado                       | `git remote -v`                  |
| Current branch     | Branch ativa                                  | `git branch --show-current`      |
| Changes            | Ficheiros alterados, com o diff linha a linha | `git status` + `git diff`        |
| History            | Commits da branch                             | `git log`                        |
| Fetch origin       | Verifica novidades no remote sem integrar     | `git fetch`                      |
| Pull origin        | Integra as novidades na branch local          | `git pull`                       |
| Push origin        | Envia os commits locais                       | `git push`                       |

A interface não faz nada que o Git não faça: é a mesma máquina, com botões. Por
isso os conceitos de [Introdução ao Git](/wiki/git/introducao-ao-git) continuam a
ser necessários.

## Fluxo seguro

|   # | Ação na aplicação                           | Porquê                                             |
| --: | ------------------------------------------- | -------------------------------------------------- |
|   1 | **Fetch origin**                            | Saber se a `main` avançou antes de começares       |
|   2 | **New branch** (a partir de `main`)         | Isolar a tarefa                                    |
|   3 | Editar no teu editor                        | —                                                  |
|   4 | Rever cada linha em **Changes**             | É o último ponto em que vês o que vais gravar      |
|   5 | Escrever Summary e Description              | O histórico é para quem vem depois                 |
|   6 | Marcar **apenas** os ficheiros relacionados | Um commit com 40 ficheiros é impossível de revisar |
|   7 | **Commit to <branch>**                      | Confirmar o nome da branch antes                   |
|   8 | **Push origin**                             | Publicar                                           |
|   9 | **Create pull request**                     | Revisão antes de entrar na `main`                  |

Em **Changes**, o botão direito sobre uma linha oferece _Discard changes_ — é
destrutivo e não tem desfazer. Usa-o só quando tens a certeza de que a alteração
não serve.

Cada um destes passos está detalhado na wiki: [Introdução ao Git](/wiki/git/introducao-ao-git), [Branches no Git](/wiki/git/branches-git) e [Integrar com merge](/wiki/git/merge).

## Não confundas

| Operação               | O que faz                                   | Onde fica o resultado     |
| ---------------------- | ------------------------------------------- | ------------------------- |
| **Commit**             | Grava no repositório **local**              | Só na tua máquina         |
| **Push**               | Envia os commits locais                     | No GitHub                 |
| **Fetch**              | Descarrega informação do remote             | Nada muda no teu trabalho |
| **Pull**               | Fetch + integração na branch atual          | Os ficheiros locais mudam |
| **Publish repository** | Cria o remote inicial e faz o primeiro push | No GitHub                 |

A confusão mais comum: fazer commit e acreditar que o trabalho está "guardado na
nuvem". Sem **Push**, o commit só existe no teu disco.

## Resolver problemas comuns

### Não aparece o ficheiro

Está ignorado no `.gitignore` (a aplicação diz "The following files are ignored")
ou fica fora da pasta do repositório. Confirma o caminho em **Repository → Show
in Explorer**.

### Push rejeitado

O GitHub recusou porque o remote tem commits que não tens. Faz **Fetch origin** e
depois **Pull**; se houver conflitos, resolve-os e testa antes de tentar outra
vez. Nunca uses _force push_ para "resolver" isto: apaga o trabalho dos outros.

### Fiz commit na branch errada

Se ainda **não fizeste push**, o mais simples é: cria a branch correta a partir
do estado atual, confirma que o commit está nela e devolve a branch anterior ao
estado remoto. Se já fizeste push, usa `git revert` — desfaz o efeito sem
reescrever o histórico partilhado.

### A aplicação diz que há alterações que não fiz

Ficheiros gerados (build, cache) ou mudanças de fim de linha (CRLF/LF) podem
aparecer como alterações. Vê o diff antes de as aceitar: um commit de "mil
linhas alteradas" num ficheiro que não tocaste costuma ser fim de linha.

## Boas práticas

- Confirmar o nome da branch antes do commit;
- Não selecionar `node_modules` ou `.next` — se aparecem, falta `.gitignore`;
- Não publicar `.env.local`;
- Escrever Summary curto e Description completa (o "porquê" vai na descrição);
- Fazer push regularmente, sem transformar cada tecla num commit;
- Um commit deve passar nos testes: corre `npm run check` antes de o criar.

## Fonte

- [GitHub Docs — GitHub Desktop](https://docs.github.com/desktop)
- [GitHub Docs — Syncing your branch](https://docs.github.com/desktop/guides/contributing-to-projects/syncing-your-branch?platform=windows)
