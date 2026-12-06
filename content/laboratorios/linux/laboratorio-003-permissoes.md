---
id: lab-linux-003
title: Permissões Linux na prática
description: Interpretar e alterar permissões de ficheiros com chmod sem recorrer a permissões excessivas.
category: Linux
difficulty: Intermédio
estimatedTime: 50
status: Publicado
featured: false
tags:
  - linux
  - permissoes
  - chmod
relatedArticles:
  - permissoes-linux
  - comandos-essenciais-linux
relatedResources:
  - ubuntu
prerequisites:
  - lab-linux-002
nextLab:
  - lab-linux-004
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Permissões Linux na prática

## Objetivo

Interpretar `r`, `w` e `x`, alterar permissões e confirmar o efeito com uma conta normal.

## Quadro de permissões

| Valor | Permissão |
|---:|---|
| 4 | Leitura (`r`) |
| 2 | Escrita (`w`) |
| 1 | Execução (`x`) |
| 7 | Leitura, escrita e execução |
| 6 | Leitura e escrita |
| 5 | Leitura e execução |

## Passos

### 1. Preparar um script

```bash
mkdir -p ~/camada-zero/lab-linux-003
cd ~/camada-zero/lab-linux-003
printf '#!/usr/bin/env bash
echo "Olá"
' > ola.sh
ls -l ola.sh
```

### 2. Tentar executar

```bash
./ola.sh
```

A execução deverá falhar enquanto não existir permissão `x`.

### 3. Conceder execução ao proprietário

```bash
chmod u+x ola.sh
ls -l ola.sh
./ola.sh
```

### 4. Aplicar modo numérico seguro

```bash
chmod 750 ola.sh
ls -l ola.sh
```

## Validação

- [ ] Observaste a falha inicial;
- [ ] Interpretaste a saída de `ls -l`;
- [ ] O script executa depois de `chmod u+x`;
- [ ] Não usaste `chmod 777`.

## Problemas comuns

### Permissão negada apesar de `x`

Confirma as permissões dos diretórios superiores e se o sistema de ficheiros permite execução.

## Boas práticas

- Aplicar o mínimo privilégio;
- Evitar alterações recursivas sem revisão;
- Usar `sudo` apenas quando necessário.
