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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Criar uma branch de funcionalidade, fazer uma alteração isolada e regressar à `main` sem perder trabalho.

## Cenário

Precisas de escrever uma secção nova do projeto sem pôr a versão principal em
risco. Uma branch é uma linha de commits que parte de um ponto do histórico e
evolui em paralelo: enquanto estiveres nela, a `main` fica exatamente onde estava.

## Pré-requisitos

- Laboratório Git 001 concluído;
- Repositório com pelo menos um commit.

## Passos

### 1. Confirmar o estado

```powershell
git status
git branch
```

`git branch` mostra a lista de branches e assinala a atual com um asterisco.
`git status` deve indicar working tree limpa: uma troca de branch com alterações
por registar pode falhar ou levar as alterações contigo.

### 2. Criar a branch

```powershell
git switch -c feat/pagina-ajuda
```

`-c` significa _create_: cria a branch no commit atual e muda para ela. O prefixo
`feat/` não é obrigatório — é convenção (`feat/`, `fix/`, `docs/`), e a barra cria
uma pasta lógica na lista de branches.

### 3. Criar uma alteração

```powershell
Set-Content -Encoding utf8 AJUDA.md "# Ajuda"
git add AJUDA.md
git commit -m "Adiciona a página de ajuda"
```

O commit passa a existir **só** nesta branch. A `main` não o vê.

### 4. Alternar entre branches

```powershell
git switch main
Get-ChildItem AJUDA.md
git switch feat/pagina-ajuda
Get-ChildItem AJUDA.md
```

Na `main`, o `Get-ChildItem` falha com `Cannot find path` — é o resultado
esperado: o ficheiro existe apenas no commit da branch. Ao voltar, reaparece.

O Git altera os ficheiros no disco ao mudar de branch. Não é uma cópia nem um
ambiente separado: é o mesmo diretório com outro estado do histórico.

### 5. Comparar

```powershell
git log --oneline --decorate --all --graph
```

`--all` inclui todas as branches; `--graph` desenha as linhas de divergência.
Deves ver dois ramos a sair do mesmo commit, com `HEAD -> feat/pagina-ajuda` no
topo do ramo novo.

## Quadro rápido

| Comando              | Resultado                    |
| -------------------- | ---------------------------- |
| `git branch`         | Lista branches               |
| `git switch -c nome` | Cria e muda                  |
| `git switch nome`    | Muda de branch               |
| `git branch -d nome` | Elimina uma branch integrada |

## Validação

- A branch `feat/pagina-ajuda` existe;
- A alteração tem um commit próprio;
- O gráfico mostra as branches;
- Conseguiste alternar sem erros.

## Problemas comuns

### `error: Your local changes would be overwritten by switch`

Tens alterações por registar num ficheiro que difere entre as branches. Faz
commit se as queres guardar, ou descarta-as com `git restore <ficheiro>` se não.
`git stash` guarda-as à parte e `git stash pop` devolve-as — útil, mas exige saber
recuperar o que ficou guardado.

### `fatal: a branch named '...' already exists`

Já existe uma branch com esse nome. Usa `git switch nome` para entrar nela, ou
escolhe outro nome. `-C` (maiúsculo) recria a branch a partir do commit atual e
descarta os commits que só ela tinha.

## Segurança e reversão

- Cria sempre uma branch por tarefa a partir da `main` atualizada e evita nomes genéricos como `teste2`;
- Evita `git branch -D` (maiúsculo) e `git switch -C` sem confirmar antes com `git log` se existem commits não integrados que possas perder;
- Mantém a branch `feat/pagina-ajuda` criada neste exercício se fores avançar para o Laboratório Git 003.

## O que aprendeste

- Uma branch é uma referência móvel a um commit, não uma cópia da pasta;
- `git switch -c` cria e entra na branch;
- O mesmo diretório mostra estados diferentes conforme a branch;
- `git log --graph --all` mostra a divergência.

## Fontes

- [git-branch](https://git-scm.com)
- [git-switch](https://git-scm.com)
