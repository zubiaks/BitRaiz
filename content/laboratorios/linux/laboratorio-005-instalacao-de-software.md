---
id: lab-linux-005
title: Instalar e remover software com APT
description: Atualizar índices, consultar pacotes e instalar e remover software através de repositórios oficiais.
category: Linux
difficulty: Iniciação
estimatedTime: 35
status: Publicado
featured: false
tags:
  - linux
  - apt
  - pacotes
relatedArticles:
  - introducao-ao-linux
  - distribuicoes-linux
relatedResources:
  - ubuntu
prerequisites:
  - lab-linux-004
nextLab: []
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Instalar e remover software com APT

## Objetivo

Consultar, instalar e remover um pacote proveniente dos repositórios configurados no Ubuntu.

## Cenário

Precisas de instalar uma ferramenta sem descarregar executáveis de sites desconhecidos.

## Passos

### 1. Atualizar o índice

```bash
sudo apt update
```

### 2. Procurar e consultar

```bash
apt search tree
apt show tree
```

### 3. Instalar

```bash
sudo apt install tree
```

### 4. Testar

```bash
tree --version
tree ~/camada-zero
```

### 5. Remover

```bash
sudo apt remove tree
sudo apt autoremove
```

## Diferenças importantes

| Comando | Função |
|---|---|
| `apt update` | Atualiza índices |
| `apt upgrade` | Atualiza pacotes instalados |
| `apt install` | Instala pacote |
| `apt remove` | Remove programa, mantendo algumas configurações |
| `apt purge` | Remove também configurações do pacote |

## Validação

- [ ] O índice foi atualizado;
- [ ] Consultaste a informação do pacote;
- [ ] `tree` executou;
- [ ] O pacote foi removido.

## Boas práticas

- Preferir repositórios oficiais;
- Rever pacotes e espaço antes de confirmar;
- Não adicionar PPAs aleatórios;
- Não interromper o gestor de pacotes durante alterações.
