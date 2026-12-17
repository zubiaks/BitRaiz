---
id: lab-git-001
title: Criar o primeiro repositório Git
description: Inicializar um repositório local, configurar a identidade e criar um primeiro commit verificável.
category: Git
difficulty: Iniciação
estimatedTime: 45
status: Publicado
featured: true
tags:
  - git
  - versionamento
  - commit
relatedArticles:
  - introducao-ao-git
  - github-desktop
relatedResources:
  - git
  - github-desktop
prerequisites: []
nextLab:
  - lab-git-002
publishedAt: 2026-12-06
updatedAt: 2026-12-06
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

No final deverás conseguir:

- Configurar a identidade usada nos commits;
- Inicializar um repositório local;
- Consultar o estado dos ficheiros;
- Criar e verificar um commit.

## Cenário

Recebeste uma pasta de projeto que ainda não tem controlo de versões. Antes de a
publicar, precisas de um histórico local que registe quem mudou o quê — e que não
leve contigo ficheiros com dados confidenciais.

## Pré-requisitos

- Git instalado;
- Terminal PowerShell, Git Bash ou terminal Linux;
- Uma pasta de teste sem informação sensível.

## Recursos necessários

| Recurso         | Finalidade          |
| --------------- | ------------------- |
| Git             | Controlo de versões |
| Editor de texto | Criar o README      |

## Passos

### 1. Confirmar a instalação

```powershell
git --version
```

### 2. Configurar a identidade

O Git grava nome e email em **cada** commit. Se estiverem em falta, o commit é
recusado com `Author identity unknown`.

```powershell
git config --global user.name "Nome do Autor"
git config --global user.email "email@example.com"
git config --global --list
```

`--global` aplica-se a todos os repositórios da tua conta de utilizador. Para
usar uma identidade diferente num projeto, repete os comandos dentro da pasta,
sem `--global`.

> Usa um email que aceites tornar público: fica no histórico de todos os clones
> do repositório, mesmo depois de o apagares.

### 3. Criar a pasta de laboratório

```powershell
New-Item -ItemType Directory -Force git-lab
Set-Location git-lab
```

### 4. Inicializar o repositório

```powershell
git init
git branch -M main
```

`git init` cria a pasta `.git/` com o histórico. A `git branch -M main` renomeia
a branch inicial para `main` — sem isto, versões antigas do Git criam `master`, e
o primeiro push para uma plataforma que espera `main` falha.

### 5. Criar conteúdo

```powershell
Set-Content -Encoding utf8 README.md "# Laboratório Git"
Get-Content README.md
```

`Set-Content` cria o ficheiro se não existir e **substitui** o conteúdo se
existir. Confirma sempre com `Get-Content` antes de continuar.

### 6. Rever e criar o commit

```powershell
git status
git diff
git add README.md
git status
git commit -m "Cria o README inicial"
```

Cada linha tem um propósito:

- `git status` — lista os ficheiros não acompanhados (`Untracked files`);
- `git diff` — mostra alterações em ficheiros **já** acompanhados; num ficheiro
  novo não mostra nada, porque ainda não há versão anterior com que comparar;
- `git add` — move a alteração para a staging area;
- `git commit` — grava a staging area como uma versão imutável, com autor, data
  e mensagem.

### 7. Confirmar o histórico

```powershell
git log --oneline --decorate -5
git status
```

`--decorate` acrescenta `(HEAD -> main)` ao commit atual. `git status` deve
terminar com `nothing to commit, working tree clean`: nada ficou de fora do
commit.

## Validação

- `git --version` devolve uma versão;
- A branch chama-se `main`;
- Existe um commit no histórico;
- `git status` termina com `working tree clean`.

## Problemas comuns

### `Author identity unknown`

O commit foi recusado porque falta nome ou email. Executa os dois `git config --global` do passo 2 e repete o commit — nada se perdeu, a staging area continua intacta.

### Ficheiros indesejados na staging area

`git restore --staged <ficheiro>` retira-o do commit sem apagar o ficheiro do disco. A seguir, acrescenta o padrão ao `.gitignore` para não voltar a entrar.

### A branch chama-se `master`

O `git branch -M main` não foi executado, ou falhou por não haver ainda nenhum commit. Repete-o depois do primeiro commit.

## Segurança e reversão

- Nunca guardes tokens, palavras-passe ou `.env.local` no Git;
- Para remover a pasta de teste no final (se não fores fazer o laboratório seguinte), sai da pasta e apaga-a apenas depois de confirmar o caminho atual (`Get-Location`):

```powershell
Set-Location ..
Remove-Item -Recurse -Force git-lab
```

## O que aprendeste

- A pasta `.git/` guarda o histórico; o resto é a working tree;
- A diferença entre working tree, staging area e commit;
- Que um commit é recusado sem identidade configurada;
- Como confirmar um estado limpo com `git status`.

## Fontes

- [git-init](https://git-scm.com)
- [git-config](https://git-scm.com)
- [git-commit](https://git-scm.com)
