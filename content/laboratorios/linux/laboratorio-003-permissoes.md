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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Interpretar `r`, `w` e `x`, alterar permissões e confirmar o efeito com uma conta normal.

## Como ler `ls -l`

```text
-rwxr-x---  1 ana  devs  214  8 dez 10:00  ola.sh
│└┬┘└┬┘└┬┘     │    │
│ │  │  └─ outros: ---
│ │  └──── grupo: r-x
│ └─────── dono: rwx
└───────── tipo: - ficheiro, d pasta
```

Cada bloco de três letras responde a três perguntas: pode **ler** (`r`), pode
**escrever** (`w`), pode **executar** (`x`)? A ausência da letra é um hífen.

| Valor | Permissão                   |
| ----: | --------------------------- |
|     4 | Leitura (`r`)               |
|     2 | Escrita (`w`)               |
|     1 | Execução (`x`)              |
|     7 | Leitura, escrita e execução |
|     6 | Leitura e escrita           |
|     5 | Leitura e execução          |

Os valores somam-se: `chmod 750` é `rwx` para o dono (4+2+1), `r-x` para o grupo
(4+0+1) e nada para os outros.

## Passos

### 1. Preparar um script

```bash
mkdir -p ~/bitraiz/lab-linux-003
cd ~/bitraiz/lab-linux-003
printf '#!/usr/bin/env bash
echo "Olá"
' > ola.sh
ls -l ola.sh
```

A primeira linha (`#!`) é o _shebang_: diz ao sistema que o ficheiro deve ser
executado pelo `bash` indicado. Sem ela, o shell tenta interpretar o ficheiro
como comandos e o resultado é imprevisível.

### 2. Tentar executar

```bash
./ola.sh
```

A execução deverá falhar com `Permission denied`, porque o ficheiro criado pelo
`printf` nasce sem permissão `x`. É o comportamento correto: um ficheiro
descarregado não se torna executável por si.

### 3. Conceder execução ao proprietário

```bash
chmod u+x ola.sh
ls -l ola.sh
./ola.sh
```

`u` é o dono (_user_), `g` o grupo, `o` os outros e `a` todos. `u+x` acrescenta
execução só ao dono, sem tocar no resto.

### 4. Aplicar modo numérico seguro

```bash
chmod 750 ola.sh
ls -l ola.sh
```

Agora o dono tem `rwx`, o grupo `r-x` e os outros nada (`---`). Repara que o
modo numérico **substitui** o conjunto inteiro — não acrescenta. `750` retira
escrita ao dono, mas mantém a execução.

## Validação

- Observaste a falha inicial;
- Interpretaste a saída de `ls -l`;
- O script executa depois de `chmod u+x`;
- Não usaste `chmod 777`.

## Problemas comuns

### Permissão negada apesar de `x`

Executar exige `x` no ficheiro **e** `x` em todos os diretórios do caminho até
ele. Confirma com `namei -l ./ola.sh`, que mostra as permissões de cada nível.

### `chmod: changing permissions: Operation not permitted`

O ficheiro pertence a outro utilizador. Só o dono ou `root` altera permissões —
usa `sudo` apenas quando é mesmo necessário.

## Segurança e reversão

- Aplica sempre o princípio do mínimo privilégio: `750` ou `640` em vez de `777`;
- `777` dá escrita a qualquer conta do sistema e compromete a integridade dos ficheiros;
- `chmod -R` propaga o modo a tudo o que está dentro — revê o que vais afetar com `ls -lR` antes;
- Para limpar a pasta deste laboratório no final, regressa a `~` e remove-a:

```bash
cd ~
rm -r ~/bitraiz/lab-linux-003
```

## O que aprendeste

- Ler a coluna de permissões de `ls -l`;
- Que `x` num ficheiro só funciona com `x` nos diretórios do caminho;
- A diferença entre `chmod u+x` (acrescenta) e `chmod 750` (substitui);
- Porque `777` não é uma solução.

## Fontes

- [chmod — coreutils manual](https://gnu.org)
- [Ubuntu — Command line for beginners](https://ubuntu.com)
