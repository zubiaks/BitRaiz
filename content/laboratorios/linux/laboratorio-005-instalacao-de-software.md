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
nextLab:
  - lab-linux-006
publishedAt: 2026-12-06
updatedAt: 2026-12-06
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Consultar, instalar e remover um pacote proveniente dos repositórios configurados no Ubuntu.

## Cenário

Precisas de instalar uma ferramenta sem descarregar executáveis de sites
desconhecidos. Os repositórios da distribuição assinam os pacotes e gerem
dependências — é a diferença entre instalar software e correr um ficheiro
encontrado na internet.

## Passos

### 1. Atualizar o índice

```bash
sudo apt update
```

`apt update` descarrega a **lista** de pacotes disponíveis; não instala nem
atualiza nada. Se falhar com `Could not resolve`, o problema é DNS ou rede — vê o
laboratório de diagnóstico DNS antes de continuar.

### 2. Procurar e consultar

```bash
apt search tree
apt show tree
```

`apt show` (sem `sudo`) mostra versão, tamanho do download, dependências e origem
do pacote. `apt search` sem argumentos devolve milhares de linhas: filtra com
`apt search ^tree$` ou usa `apt list --installed | grep tree`.

### 3. Instalar

```bash
sudo apt install tree
```

O `apt` pede confirmação e mostra o espaço a ocupar. Se a lista de dependências
parecer estranha, responde `n` e investiga: instalar um pacote com `-y` sem ler é
como assinar um contrato sem o abrir.

### 4. Testar

```bash
tree --version
tree ~/bitraiz
```

A segunda linha mostra a árvore de pastas criada nos laboratórios anteriores —
confirma que os ficheiros continuam lá.

### 5. Remover

```bash
sudo apt remove tree
sudo apt autoremove
```

`autoremove` remove dependências que ficaram sem uso. Lê a lista antes de
confirmar: em sistemas antigos pode propor remover pacotes que ainda queres.

## Diferenças importantes

| Comando       | Função                                                |
| ------------- | ----------------------------------------------------- |
| `apt update`  | Atualiza índices                                      |
| `apt upgrade` | Atualiza pacotes instalados                           |
| `apt install` | Instala pacote                                        |
| `apt remove`  | Remove o programa, mantendo ficheiros de configuração |
| `apt purge`   | Remove também configurações do pacote                 |

## Validação

- O índice foi atualizado;
- Consultaste a informação do pacote;
- `tree` executou;
- O pacote foi removido.

## Problemas comuns

### `E: Could not get lock /var/lib/dpkg/lock-frontend`

Outro processo `apt` está a correr (atualizações automáticas, por exemplo).
Espera ou identifica-o com `ps aux | grep apt`. **Não** apagues o ficheiro de
lock: um `dpkg` interrompido a meio deixa o sistema inconsistente.

### `dpkg was interrupted`

O gestor ficou a meio de uma operação anterior. O próprio `apt` indica o comando
a correr — normalmente `sudo dpkg --configure -a`. Corre-o antes de tentar
instalar mais alguma coisa.

## Segurança e reversão

- Prefere repositórios oficiais e revê sempre a lista de pacotes e espaço antes de confirmar;
- Não adiciones PPAs aleatórios: um PPA concede confiança permanente a uma chave externa;
- Nunca interrompas o gestor de pacotes durante alterações;
- Para reverter completamente a instalação de um pacote (incluindo ficheiros de configuração), usa `sudo apt purge <pacote>`.

## O que aprendeste

- `update` atualiza a lista, `upgrade` atualiza o software;
- `show` permite avaliar antes de instalar;
- `remove` mantém configurações, `purge` apaga tudo;
- Porque não se interrompe nem se destranca um `apt` a correr.

## Fontes

- [Ubuntu — AptGet HowTo](https://ubuntu.com)
- [apt(8)](https://ubuntu.com)
