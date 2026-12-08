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

| Conceito | Função |
|---|---|
| Repositório | Projeto acompanhado pelo Git |
| Working tree | Ficheiros que estás a editar |
| Staging area | Alterações preparadas para o próximo commit |
| Commit | Registo identificado e descritivo |
| Branch | Linha de desenvolvimento |
| Remote | Repositório externo associado |

## Primeiro repositório

```powershell
git init
git branch -M main
git status
git add README.md
git commit -m "Cria a documentação inicial"
```

## Fluxo diário

1. Atualizar a branch local;
2. Criar uma branch para a tarefa;
3. Alterar ficheiros relacionados;
4. Rever `git diff`;
5. Executar testes;
6. Preparar com `git add`;
7. Criar commit claro;
8. Fazer push;
9. Integrar após revisão.

## `.gitignore`

Usa `.gitignore` para excluir dependências, caches, builds e segredos:

```text
node_modules/
.next/
.env.local
*.log
```

Um ficheiro já acompanhado não deixa de ser acompanhado apenas por ser adicionado ao `.gitignore`.

Com a base pronta, o passo seguinte é trabalhar em linhas separadas: vê [Branches no Git](/wiki/git/branches-git) e, quando duas alterações colidirem, [Conflitos no Git](/wiki/git/conflitos-git). Para a interface gráfica, vê [GitHub Desktop](/wiki/git/github-desktop).

## Boas mensagens

Fraca: `alterações`

Melhor: `Adiciona pesquisa por etiquetas à Wiki`

A mensagem deve explicar o resultado, não apenas indicar que “houve mudanças”.

## Segurança

Nunca faças commit de palavras-passe, tokens, chaves privadas ou ficheiros `.env` com valores reais. Remover do commit mais recente pode não remover do histórico e dos clones.

## Diagnóstico

```powershell
git status
git diff
git log --oneline --decorate -10
git remote -v
```

## Mini exercício

Cria um repositório de teste, adiciona um README, faz dois commits e usa `git log --oneline` para confirmar o histórico.

## Fontes

- [Git Reference](https://git-scm.com/docs)
- [GitHub Docs — About Git](https://docs.github.com/get-started/using-git/about-git)
