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
---

# Criar o primeiro repositório Git

## Objetivo

No final deverás conseguir:

- Configurar a identidade usada nos commits;
- Inicializar um repositório local;
- Consultar o estado dos ficheiros;
- Criar e verificar um commit.

## Cenário

Recebeste uma pasta de projeto que ainda não tem controlo de versões. Vais criar um histórico local sem publicar dados confidenciais.

## Pré-requisitos

- Git instalado;
- Terminal PowerShell, Git Bash ou terminal Linux;
- Uma pasta de teste sem informação sensível.

## Recursos necessários

| Recurso | Finalidade |
|---|---|
| Git | Controlo de versões |
| Editor de texto | Criar o README |

## Passos

### 1. Confirmar a instalação

```powershell
git --version
```

### 2. Configurar a identidade

Usa o teu nome e email reais de autoria Git.

```powershell
git config --global user.name "Nome do Autor"
git config --global user.email "email@example.com"
```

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

### 5. Criar conteúdo

```powershell
Set-Content README.md "# Laboratório Git"
```

### 6. Rever e criar o commit

```powershell
git status
git diff
git add README.md
git commit -m "Cria o README inicial"
```

### 7. Confirmar o histórico

```powershell
git log --oneline --decorate -5
git status
```

## Validação

- [ ] `git --version` devolve uma versão;
- [ ] A branch chama-se `main`;
- [ ] Existe um commit no histórico;
- [ ] `git status` termina com `working tree clean`.

## Problemas comuns

### Autor desconhecido

Repete `git config --global user.name` e `git config --global user.email`.

### Ficheiros indesejados preparados

Usa `git restore --staged <ficheiro>` antes do commit e cria um `.gitignore` adequado.

## Boas práticas

- Nunca guardes tokens, palavras-passe ou `.env.local` no Git;
- Faz commits pequenos e descritivos;
- Revê `git diff` antes de preparar alterações.

## O que aprendeste

- Estrutura básica de um repositório;
- Diferença entre ficheiros alterados, staging e commit;
- Como confirmar um estado limpo.
