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

| Área | Função |
|---|---|
| Current repository | Repositório selecionado |
| Current branch | Branch ativa |
| Changes | Ficheiros alterados |
| History | Commits da branch |
| Fetch/Pull/Push | Sincronização com o remote |

## Fluxo seguro

1. **Fetch origin** para verificar novidades;
2. Criar branch para a tarefa;
3. Alterar ficheiros no editor;
4. Rever cada linha em **Changes**;
5. Escrever Summary e Description;
6. Selecionar apenas ficheiros relacionados;
7. Commit;
8. Push origin;
9. Criar pull request quando aplicável.

Cada um destes passos está detalhado na wiki: [Introdução ao Git](/wiki/git/introducao-ao-git), [Branches no Git](/wiki/git/branches-git) e [Integrar com merge](/wiki/git/merge).

## Não confundas

- **Commit** guarda no repositório local;
- **Push** envia commits para o GitHub;
- **Fetch** verifica alterações remotas;
- **Pull** integra alterações remotas localmente;
- **Publish repository** cria/publica o remote inicial.

## Resolver problemas comuns

### Não aparece o ficheiro
Pode estar ignorado no `.gitignore` ou fora da pasta do repositório.

### Push rejeitado
Faz Fetch/Pull, resolve conflitos, testa e tenta novamente.

### Fiz commit na branch errada
Não cries soluções apressadas. Cria ou muda para a branch correta e usa as opções de cherry-pick ou desfazer conforme o estado do commit.

## Boas práticas

- Confirmar o nome da branch antes do commit;
- Não selecionar `node_modules` ou `.next`;
- Não publicar `.env.local`;
- Escrever Summary curto e Description completa;
- Fazer push regularmente, sem transformar cada tecla num commit.

## Fonte

- [GitHub Docs — GitHub Desktop](https://docs.github.com/desktop)
- [GitHub Docs — Syncing your branch](https://docs.github.com/desktop/guides/contributing-to-projects/syncing-your-branch?platform=windows)
