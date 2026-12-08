---
id: article-linux-comandos-essenciais
title: Comandos essenciais Linux
description: Aprende a navegar, consultar e manipular ficheiros no terminal Linux com exemplos e precauções.
category: Linux
difficulty: Iniciação
tags: linux, bash, terminal, comandos
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## Antes de começar

A linha de comandos executa exatamente o que pedires. Lê o comando, confirma o diretório e compreende os parâmetros antes de carregar Enter.

## Navegação

| Comando | Exemplo | Resultado |
|---|---|---|
| `pwd` | `pwd` | Mostra o diretório atual |
| `ls` | `ls -la` | Lista incluindo ocultos |
| `cd` | `cd /var/log` | Muda de diretório |
| `mkdir` | `mkdir projeto` | Cria diretório |

## Ficheiros

| Comando | Utilização |
|---|---|
| `cp origem destino` | Copiar |
| `mv origem destino` | Mover ou mudar nome |
| `rm ficheiro` | Eliminar ficheiro |
| `cat ficheiro` | Mostrar conteúdo curto |
| `less ficheiro` | Ler conteúdo longo |
| `file nome` | Identificar tipo |

## Pesquisa e filtragem

```bash
find ~/Documentos -type f -name "*.pdf"
grep -R "erro" /var/log 2>/dev/null
```

`find` procura no sistema de ficheiros; `grep` procura texto dentro de dados.

## Espaço e sistema

```bash
df -h
du -sh ~/Downloads
free -h
ps aux
top
```

## Redirecionamento e pipelines

```bash
ls -la > lista.txt
cat /etc/os-release | grep NAME
```

`>` substitui o ficheiro de destino. `>>` acrescenta. O pipe `|` entrega a saída de um comando a outro.

## Privilégios

`sudo` executa uma ação com privilégios elevados quando autorizado. Não coloques `sudo` automaticamente em todos os comandos. Se um comando é perigoso como utilizador normal, pode ser muito mais destrutivo como root.

## Comandos perigosos

- `rm -rf` pode eliminar árvores inteiras;
- `chmod -R` pode alterar permissões massivamente;
- `dd` pode sobrescrever discos;
- Redirecionar `>` para o ficheiro errado destrói conteúdo anterior.

## Laboratório seguro

```bash
mkdir -p ~/laboratorio-camada-zero/origem
cd ~/laboratorio-camada-zero
echo "teste" > origem/nota.txt
cp -r origem copia
mv copia/nota.txt copia/nota-renomeada.txt
find . -type f
```

Depois de verificar o caminho:

```bash
cd ~
rm -r ~/laboratorio-camada-zero
```

## Fontes

- [Ubuntu — The Linux command line for beginners](https://ubuntu.com/tutorials/command-line-for-beginners)
