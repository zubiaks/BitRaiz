---
id: lab-git-002
title: Trabalhar com branches Git
description: Criar, alternar e eliminar branches sem alterar diretamente a branch principal.
category: Git
difficulty: Iniciação
estimatedTime: 35
status: Publicado
featured: false
tags:
  - git
  - branches
  - fluxo-de-trabalho
relatedArticles:
  - branches-git
  - introducao-ao-git
relatedResources:
  - git
  - github-desktop
prerequisites:
  - lab-git-001
nextLab:
  - lab-git-003
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Trabalhar com branches Git

## Objetivo

Criar uma branch de funcionalidade, fazer uma alteração isolada e regressar à `main` sem perder trabalho.

## Cenário

Precisas de desenvolver uma nova secção do projeto sem colocar a versão principal em risco.

## Pré-requisitos

- Laboratório Git 001 concluído;
- Repositório com pelo menos um commit.

## Passos

### 1. Confirmar o estado

```powershell
git status
git branch
```

### 2. Criar a branch

```powershell
git switch -c feat/pagina-ajuda
```

### 3. Criar uma alteração

```powershell
Set-Content AJUDA.md "# Ajuda"
git add AJUDA.md
git commit -m "Adiciona a página de ajuda"
```

### 4. Alternar entre branches

```powershell
git switch main
git status
git switch feat/pagina-ajuda
```

### 5. Comparar

```powershell
git log --oneline --decorate --all --graph
```

## Quadro rápido

| Comando | Resultado |
|---|---|
| `git branch` | Lista branches |
| `git switch -c nome` | Cria e muda |
| `git switch nome` | Muda de branch |
| `git branch -d nome` | Elimina uma branch integrada |

## Validação

- [ ] A branch `feat/pagina-ajuda` existe;
- [ ] A alteração tem um commit próprio;
- [ ] O gráfico mostra as branches;
- [ ] Conseguiste alternar sem erros.

## Problemas comuns

### Alterações locais impedem a troca

Faz commit das alterações relacionadas ou usa `git stash` apenas se compreenderes o fluxo de recuperação.

## Boas práticas

- Uma branch por tarefa;
- Nomes curtos e descritivos;
- Evitar branches longas sem sincronização.
