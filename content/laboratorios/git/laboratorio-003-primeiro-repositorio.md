---
id: lab-git-001

title: Criar o primeiro repositório Git

description: Inicializar um repositório, criar commits e publicar no GitHub.

category: Git e GitHub

difficulty: Iniciação

estimatedTime: 45

status: Publicado

tags:
  - git
  - github
  - versionamento

relatedArticles:
  - article-git-introducao
  - article-github-desktop

relatedResources:
  - resource-git
  - resource-github-desktop

publishedAt: 2026-12-04

updatedAt: 2026-12-04
---

# Criar o primeiro repositório Git

## Objetivo

Aprender a:

- Inicializar Git;
- Criar commits;
- Consultar histórico;
- Publicar no GitHub.

---

## Cenário

Recebeste um novo projeto e precisas de começar a acompanhar alterações desde o primeiro dia.

---

## Pré-requisitos

- Git instalado;
- Conta GitHub;
- GitHub Desktop ou terminal.

---

## Passo 1

Criar pasta.

```powershell
mkdir git-lab
cd git-lab
```

---

## Passo 2

Inicializar Git.

```bash
git init
```

---

## Passo 3

Criar README.

```bash
echo "# Git Lab" > README.md
```

---

## Passo 4

Verificar estado.

```bash
git status
```

---

## Passo 5

Adicionar ficheiros.

```bash
git add .
```

---

## Passo 6

Criar commit.

```bash
git commit -m "Primeiro commit"
```

---

## Passo 7

Consultar histórico.

```bash
git log --oneline
```

---

## Validação Final

- [ ] Repositório criado
- [ ] README criado
- [ ] Commit criado
- [ ] Histórico apresentado

---

## Problemas Comuns

### Autor desconhecido

Configurar:

```bash
git config --global user.name "Nome"
git config --global user.email "email@example.com"
```

### Nada para fazer commit

Confirmar:

```bash
git add .
```

---

## O Que Aprendeste

- Inicializar repositórios;
- Criar commits;
- Consultar histórico;
- Trabalhar localmente com Git.

---

## Artigos Relacionados

- Introdução ao Git
- GitHub Desktop

---

## Próximo Laboratório

Lab Git 002 — Branches e Merge