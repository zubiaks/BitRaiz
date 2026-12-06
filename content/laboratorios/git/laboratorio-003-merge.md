---
id: lab-git-003
title: Integrar branches com Git merge
description: Integrar uma branch de funcionalidade na branch principal e validar o histórico.
category: Git
difficulty: Intermédio
estimatedTime: 40
status: Publicado
featured: false
tags:
  - git
  - merge
  - branches
relatedArticles:
  - merge
  - branches-git
relatedResources:
  - git
  - github-desktop
prerequisites:
  - lab-git-002
nextLab: []
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Integrar branches com Git merge

## Objetivo

Integrar a branch criada no laboratório anterior na `main` e confirmar que o histórico e os ficheiros ficam corretos.

## Cenário

A funcionalidade foi revista e está pronta para entrar na versão principal.

## Pré-requisitos

- Laboratório Git 002 concluído;
- Branch `feat/pagina-ajuda` com um commit;
- Working tree limpa.

## Passos

### 1. Confirmar o estado

```powershell
git status
git branch
```

### 2. Mudar para a main

```powershell
git switch main
```

### 3. Integrar a funcionalidade

```powershell
git merge feat/pagina-ajuda
```

### 4. Validar o resultado

```powershell
Get-Content AJUDA.md
git log --oneline --decorate --all --graph
git status
```

### 5. Eliminar a branch já integrada

```powershell
git branch -d feat/pagina-ajuda
```

## Tipos comuns de integração

| Tipo | Característica |
|---|---|
| Fast-forward | A `main` avança diretamente |
| Merge commit | Cria um commit que une duas linhas |
| Squash | Combina alterações num único commit, quando a plataforma o suporta |

## Validação

- [ ] `AJUDA.md` existe na `main`;
- [ ] O histórico mostra a integração;
- [ ] A branch foi eliminada sem usar `-D`;
- [ ] O repositório está limpo.

## Problemas comuns

### Conflito de merge

Não uses `--force`. Abre os ficheiros indicados por `git status`, resolve o conteúdo, executa os testes e conclui a integração.

### Abandonar uma integração problemática

```powershell
git merge --abort
```

Usa este comando antes de criar novos commits de resolução.
