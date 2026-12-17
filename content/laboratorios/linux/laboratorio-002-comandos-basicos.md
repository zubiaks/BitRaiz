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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Usar o terminal para navegar, criar conteúdo e eliminar apenas uma pasta de laboratório controlada.

## Cenário

Precisas de trabalhar por SSH ou numa máquina sem interface gráfica. Vais praticar
numa pasta dedicada — e no fim apagá-la — para aprenderes os comandos sem risco
para o resto do sistema.

## Passos

### 1. Identificar contexto

```bash
whoami
pwd
ls -la
```

- `whoami` — com que conta estás a trabalhar;
- `pwd` — _print working directory_, o caminho completo onde estás;
- `ls -la` — `-l` mostra permissões, dono, tamanho e data; `-a` inclui os
  ficheiros ocultos (os que começam por `.`).

Faz isto sempre que abrires um terminal. Um `rm` no sítio errado não tem
desfazer.

### 2. Criar a área de trabalho

```bash
mkdir -p ~/bitraiz/lab-linux-002
cd ~/bitraiz/lab-linux-002
pwd
```

`~` é a tua pasta pessoal (`/home/<utilizador>`). `-p` cria as pastas
intermédias que faltarem e não dá erro se já existirem — sem `-p`, `mkdir` falha
quando a pasta anterior não existe.

### 3. Criar e consultar um ficheiro

```bash
echo "BitRaiz" > notas.txt
cat notas.txt
file notas.txt
ls -l notas.txt
```

`>` **substitui** o conteúdo do ficheiro; `>>` acrescenta ao fim. Confundir os
dois é uma das formas mais comuns de perder trabalho.

`file` adivinha o tipo real a partir do conteúdo — um `.txt` que na verdade é
uma imagem é identificado como tal.

### 4. Copiar e mudar o nome

```bash
cp notas.txt copia.txt
mv copia.txt arquivo.txt
ls -la
```

`cp` duplica (origem e destino ficam); `mv` move ou renomeia (o original deixa de
existir). Com `ls -la` deves ver os dois ficheiros — `notas.txt` e `arquivo.txt` —
com a mesma data de modificação.

### 5. Criar subdiretório

```bash
mkdir documentos
mv arquivo.txt documentos/
find . -maxdepth 2 -type f
```

`find . -maxdepth 2 -type f` procura a partir da pasta atual (`.`), no máximo duas
pastas de profundidade, apenas ficheiros (`-type f`). Deves ver
`./documentos/arquivo.txt` na lista.

### 6. Limpar apenas a área criada

Primeiro confirma a localização:

```bash
pwd
```

Depois regressa à pasta pessoal e elimina o laboratório:

```bash
cd ~
rm -r ~/bitraiz/lab-linux-002
```

`rm` não move para a reciclagem: apaga. `-r` é obrigatório para pastas (recursivo).
Duas precauções que evitam desastres:

- Escreve o caminho **absoluto** (`~/bitraiz/lab-linux-002`) em vez de `.`;
- Nunca corras `rm -rf` com uma variável vazia (`rm -rf $PASTA/`) — se a variável
  não estiver definida, o comando aponta para a raiz.

## Quadro de comandos

| Comando  | Função                         |
| -------- | ------------------------------ |
| `pwd`    | Diretório atual                |
| `ls -la` | Lista detalhada                |
| `cp`     | Copia                          |
| `mv`     | Move ou muda nome              |
| `find`   | Procura ficheiros              |
| `rm -r`  | Remove uma árvore, com cuidado |

## Validação

- Criaste `notas.txt`;
- Copiaste e mudaste o nome;
- `find` encontrou o ficheiro;
- Eliminaste apenas a pasta do laboratório.

## Problemas comuns

### `rm: cannot remove '...': Is a directory`

Falta o `-r`. Confirma o caminho antes de o acrescentar.

### Caminho errado

Para imediatamente e executa `pwd`. Nunca uses `rm -r` sem confirmar o caminho
completo.

### `Permission denied`

Estás fora da tua pasta pessoal ou a tentar escrever num sítio do sistema. Volta
a `~/` com `cd ~` — os laboratórios não precisam de `sudo`.

## Segurança e reversão

- Nunca executes `rm -r` sem verificar primeiro `pwd` e o caminho completo do alvo;
- Mantém todas as experiências dentro de `~/bitraiz/` para nunca afetar ficheiros pessoais ou do sistema;
- Se apagares por engano um ficheiro dentro da VM, podes restaurar o snapshot criado no Laboratório Linux 001.

## O que aprendeste

- `pwd`, `ls -la` e `cd` dão-te orientação no sistema de ficheiros;
- `>` substitui, `>>` acrescenta;
- `cp` duplica, `mv` move ou renomeia;
- `find` filtra por profundidade e tipo;
- `rm -r` apaga sem rede — o caminho tem de ser verificado antes.

## Fontes

- [GNU Coreutils — rm](https://gnu.org)
- [Ubuntu — Command line for beginners](https://ubuntu.com)
