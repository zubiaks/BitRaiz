---
id: lab-linux-002
title: Primeiros comandos Linux
description: Navegar no sistema de ficheiros e criar, consultar, copiar e remover ficheiros numa área segura.
category: Linux
difficulty: Iniciação
estimatedTime: 45
status: Publicado
featured: false
tags:
  - linux
  - terminal
  - bash
relatedArticles:
  - comandos-essenciais-linux
  - introducao-ao-linux
relatedResources:
  - ubuntu
prerequisites:
  - lab-linux-001
nextLab:
  - lab-linux-003
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Primeiros comandos Linux

## Objetivo

Usar o terminal para navegar, criar conteúdo e eliminar apenas uma pasta de laboratório controlada.

## Cenário

Precisas de trabalhar por SSH ou numa máquina sem interface gráfica. Vais praticar numa pasta dedicada para reduzir o risco.

## Passos

### 1. Identificar contexto

```bash
whoami
pwd
ls -la
```

### 2. Criar a área de trabalho

```bash
mkdir -p ~/camada-zero/lab-linux-002
cd ~/camada-zero/lab-linux-002
```

### 3. Criar e consultar um ficheiro

```bash
echo "Camada Zero" > notas.txt
cat notas.txt
file notas.txt
```

### 4. Copiar e mudar o nome

```bash
cp notas.txt copia.txt
mv copia.txt arquivo.txt
ls -la
```

### 5. Criar subdiretório

```bash
mkdir documentos
mv arquivo.txt documentos/
find . -maxdepth 2 -type f
```

### 6. Limpar apenas a área criada

Primeiro confirma a localização:

```bash
pwd
```

Depois regressa à pasta pessoal e elimina o laboratório:

```bash
cd ~
rm -r ~/camada-zero/lab-linux-002
```

## Quadro de comandos

| Comando | Função |
|---|---|
| `pwd` | Diretório atual |
| `ls -la` | Lista detalhada |
| `cp` | Copia |
| `mv` | Move ou muda nome |
| `find` | Procura ficheiros |
| `rm -r` | Remove uma árvore, com cuidado |

## Validação

- [ ] Criaste `notas.txt`;
- [ ] Copiaste e mudaste o nome;
- [ ] `find` encontrou o ficheiro;
- [ ] Eliminaste apenas a pasta do laboratório.

## Problemas comuns

### Caminho errado

Para imediatamente e executa `pwd`. Nunca uses `rm -r` sem confirmar o caminho.
