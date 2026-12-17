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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Integrar a branch criada no laboratório anterior na `main` e confirmar que o histórico e os ficheiros ficam corretos.

## Cenário

A funcionalidade foi revista e está pronta para entrar na versão principal. O
merge traz os commits da branch para a `main` — a decisão importante é **como**:
avanço direto, commit de integração ou histórico linear.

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
git pull --ff-only
```

O merge faz-se **na** branch que recebe. Se trabalhaste com um remote, atualiza
primeiro a `main`: integrar sobre uma versão antiga cria trabalho duplicado.

### 3. Integrar a funcionalidade

```powershell
git merge feat/pagina-ajuda
```

Se a `main` não recebeu nenhum commit desde que a branch foi criada, o Git
avança o ponteiro (_Fast-forward_) e não cria commit nenhum. Se recebeu, cria um
commit de merge com duas linhas de histórico.

![Verificar o estado antes e depois de integrar](/assets/laboratorios/git/estado-antes-depois.png)

### 4. Validar o resultado

```powershell
Get-Content AJUDA.md
git log --oneline --decorate --all --graph
git status
```

Confirmar o ficheiro não chega: corre os testes do projeto antes de considerar a
integração terminada.

### 5. Eliminar a branch já integrada

```powershell
git branch -d feat/pagina-ajuda
```

`-d` recusa apagar uma branch com commits que não estão na `main` — é uma rede de
segurança. Se o comando disser `not fully merged`, o trabalho não foi integrado:
investiga antes de pensar em `-D`, que apaga sem perguntar.

## Tipos comuns de integração

| Tipo         | Característica                                  | Quando faz sentido                                                                   |
| ------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Fast-forward | A `main` avança diretamente; nenhum commit novo | A `main` não mudou desde a criação da branch                                         |
| Merge commit | Um commit com dois pais, que une as duas linhas | Queres ver no histórico quando a integração aconteceu                                |
| Squash       | Combina os commits num único commit na `main`   | A branch tem commits de trabalho ("wip", "correção") que não interessam ao histórico |

## Validação

- `AJUDA.md` existe na `main` e com o conteúdo esperado;
- O histórico mostra a integração (`--graph`);
- A branch foi eliminada com `-d`, sem usar `-D`;
- `git status` está limpo.

## Problemas comuns

### `CONFLICT (content): Merge conflict in <ficheiro>`

O merge **não** foi abortado: ficou a meio, com marcadores no ficheiro.

```powershell
git status
```

Os ficheiros listados em `both modified` precisam de decisão. Abre cada um,
escolhe o conteúdo final (pode ser uma mistura dos dois lados), apaga os
marcadores `<<<<<<<`, `=======` e `>>>>>>>`, e depois:

```powershell
git add <ficheiro>
git commit
```

O `git commit` sem `-m` abre o editor com a mensagem de merge já preparada.

## Segurança e reversão

- Para abandonar uma integração a meio (antes do commit final de resolução de conflitos), executa `git merge --abort`;
- Se já fizeste commit do merge mas ainda não enviaste para o repositório remoto, podes recuar um commit com `git reset --hard HEAD~1` (apenas em repositórios locais de teste);
- Prefere sempre `git branch -d` em vez de `-D` para evitar apagar commits não integrados.

## O que aprendeste

- O merge acontece na branch que recebe;
- Fast-forward não cria commit; merge commit cria um com dois pais;
- Um conflito pára o merge e exige decisão ficheiro a ficheiro;
- `git branch -d` protege trabalho não integrado.

## Fontes

- [git-merge](https://git-scm.com)
- [Git Branching — Basic Merging](https://git-scm.com)
