---
id: article-linux-comandos-essenciais
title: Comandos essenciais Linux
description: Aprende a navegar, consultar e manipular ficheiros no terminal Linux com exemplos e precauções.
category: Linux
difficulty: Iniciação
tags: linux, bash, terminal, comandos
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

## Antes de começar

A linha de comandos executa exatamente o que pedires. Lê o comando, confirma o diretório e compreende os parâmetros antes de carregar Enter.

Se é a tua primeira vez em Linux, começa por [Introdução ao Linux](/wiki/linux/introducao-ao-linux). Os comandos de instalação de pacotes (`apt`, `dnf`, `pacman`) variam por família de distribuição — vê [Distribuições Linux](/wiki/linux/distribuicoes-linux).

## Como o sistema de ficheiros está organizado

Tudo parte da raiz `/` — não há letras de unidade como em Windows.

| Caminho              | O que lá vive                                   | Exemplo                |
| -------------------- | ----------------------------------------------- | ---------------------- |
| `/etc`               | Configurações do sistema                        | `/etc/ssh/sshd_config` |
| `/home/<utilizador>` | A tua área pessoal (`~`)                        | `/home/ana/projetos`   |
| `/var`               | Dados variáveis: logs, cache, filas             | `/var/log/syslog`      |
| `/usr`               | Programas e bibliotecas instalados              | `/usr/bin/python3`     |
| `/tmp`               | Temporários, limpos no reinício                 | `/tmp/relatorio.pdf`   |
| `/opt`               | Software de terceiros fora do gestor de pacotes | `/opt/google/chrome`   |
| `/bin`, `/sbin`      | Comandos essenciais e administrativos           | `/bin/ls`              |
| `/dev`               | Dispositivos (discos, terminais)                | `/dev/sda`             |

A tua área pessoal é `/home/<utilizador>`, abreviada por `~`. Evita trabalhar em
`/` sem necessidade: é aí que os erros fazem mais dano.

## Caminhos absolutos e relativos

| Forma    | Exemplo                        | Começa em            |
| -------- | ------------------------------ | -------------------- |
| Absoluto | `/home/ana/projetos/notas.txt` | Sempre na raiz `/`   |
| Relativo | `projetos/notas.txt`           | No diretório atual   |
| Pessoal  | `~/projetos/notas.txt`         | Na tua pasta pessoal |
| Atual    | `./notas.txt`                  | Exatamente aqui      |
| Anterior | `../notas.txt`                 | Na pasta acima       |

`pwd` mostra onde estás. `cd` sem argumentos leva-te a `~`; `cd -` devolve-te à
pasta anterior.

## Navegação

| Comando    | Exemplo                | Resultado                                     |
| ---------- | ---------------------- | --------------------------------------------- |
| `pwd`      | `pwd`                  | Mostra o diretório atual, por extenso         |
| `ls -la`   | `ls -la /var/log`      | Lista com permissões, dono, tamanho e ocultos |
| `cd`       | `cd /var/log`          | Muda de diretório                             |
| `mkdir -p` | `mkdir -p projeto/src` | Cria a pasta e as intermédias                 |

As opções de `ls` mais úteis: `-l` (lista longa), `-a` (inclui ocultos),
`-h` (tamanhos legíveis), `-t` (mais recentes primeiro).

## Ficheiros

| Comando             | Utilização                              | Cuidado                                |
| ------------------- | --------------------------------------- | -------------------------------------- |
| `cp origem destino` | Copiar (a origem fica)                  | `-r` para pastas                       |
| `mv origem destino` | Mover ou renomear (a origem desaparece) | Sobrescreve o destino sem perguntar    |
| `rm ficheiro`       | Eliminar                                | Não há reciclagem                      |
| `cat ficheiro`      | Mostrar conteúdo curto                  | Enche o terminal com ficheiros grandes |
| `less ficheiro`     | Ler conteúdo longo (`q` para sair)      | —                                      |
| `file nome`         | Identificar o tipo real pelo conteúdo   | Melhor que confiar na extensão         |
| `head` / `tail`     | Primeiras/últimas 10 linhas             | `tail -f` segue um log em direto       |

`cp` e `mv` **substituem** o destino sem perguntar. Para ver o que aconteceria
antes de o fazer, usa `cp -i` (pergunta) ou confirma o destino com `ls`.

## Contar, ver e comparar

| Comando            | Para quê                               |
| ------------------ | -------------------------------------- |
| `wc -l ficheiro`   | Contar linhas                          |
| `diff a.txt b.txt` | Diferenças entre dois ficheiros        |
| `sort` / `uniq -c` | Ordenar / contar ocorrências repetidas |
| `du -sh pasta`     | Tamanho de uma pasta                   |

## Permissões

-Cada ficheiro tem três grupos de permissões — dono, grupo e outros — cada um com leitura (`r`), escrita (`w`) e execução (`x`).
-

| -   | Valor | Notação | Significado típico          |
| --- | ----- | ------- | --------------------------- |
| -   | `7`   | `rwx`   | Leitura, escrita e execução |
| -   | `6`   | `rw-`   | Leitura e escrita           |
| -   | `5`   | `r-x`   | Leitura e execução          |
| -   | `4`   | `r--`   | Apenas leitura              |
| -   | `0`   | `---`   | Sem permissões              |

-

-Exemplos: `chmod 644 ficheiro.txt` (dono lê/escreve, resto lê) e `chmod 755 script.sh` (dono tudo, resto lê/executa). +`chmod` altera permissões, `chown` altera dono. Para ver as permissões atuais, usa `ls -l`. +
+Os detalhes — dono/grupo/outros, notação octal, permissões especiais e casos práticos — estão em [Permissões Linux](/wiki/linux/permissoes-linux).

## Pesquisa e filtragem

```bash
find ~/Documentos -type f -name "*.pdf"
grep -R "erro" /var/log 2>/dev/null
```

`find` procura **ficheiros** no sistema de ficheiros; `grep` procura **texto**
dentro deles.

| Comando                             | Procura                      | Exemplo                             |
| ----------------------------------- | ---------------------------- | ----------------------------------- |
| `find <onde> -type f -name "*.pdf"` | Ficheiros por nome/padrão    | `find . -name "*.log"`              |
| `find <onde> -type d`               | Diretórios                   | `find . -type d -name node_modules` |
| `find <onde> -mtime -1`             | Modificados nas últimas 24 h | Útil para saber o que mudou         |
| `grep -R "texto" <pasta>`           | Texto dentro dos ficheiros   | `grep -R "padrão" src/`             |
| `grep -i`                           | Ignora maiúsculas            | `grep -i "erro" app.log`            |
| `grep -c`                           | Conta linhas                 | `grep -c "404" access.log`          |

O `2>/dev/null` no exemplo do `grep` descarta os erros de "permissão negada" em
pastas do sistema — sem ele, a lista enche-se de ruído.

## Espaço e sistema

```bash
df -h
du -sh ~/Downloads
free -h
ps aux
top
```

| Comando          | O que mostra                     |
| ---------------- | -------------------------------- |
| `df -h`          | Espaço livre por partição        |
| `du -sh <pasta>` | Tamanho total de uma pasta       |
| `free -h`        | Memória RAM usada e livre        |
| `ps aux`         | Processos em execução            |
| `top`            | Monitor interativo (q para sair) |

## Redirecionamento e pipelines

```bash
ls -la > lista.txt
cat /etc/os-release | grep NAME
```

| Operador      | Efeito                                      |
| ------------- | ------------------------------------------- |
| `>`           | Substitui o conteúdo do ficheiro de destino |
| `>>`          | Acrescenta ao fim do ficheiro               |
| `\|`          | Envia a saída de um comando para outro      |
| `2>`          | Redireciona erros (stderr)                  |
| `2>/dev/null` | Descarta erros                              |
| `&>`          | Redireciona saída e erros juntos            |

```text
comando  ──stdout──▶  ecrã        (por omissão)
         ──stderr──▶  ecrã        (por omissão)

comando > ficheiro          stdout para o ficheiro
comando 2> erros.log        stderr para o ficheiro
comando > tudo.log 2>&1     ambos para o mesmo ficheiro
```

`>` substitui o ficheiro de destino — se ele já tiver conteúdo, perde-se sem
aviso. `>>` acrescenta. O pipe `|` entrega a saída de um comando à entrada do
seguinte, e é onde a linha de comandos se torna poderosa:

```bash
grep "404" access.log | sort | uniq -c | sort -rn | head -5
```

Lê-se da esquerda para a direita: filtra os 404, ordena, conta repetições, ordena
por número decrescente e mostra os cinco primeiros.

## Atalhos úteis do terminal

| Atalho    | Função                                      |
| --------- | ------------------------------------------- |
| `Tab`     | Autocompletar nomes de ficheiros e comandos |
| `Ctrl+C`  | Interromper o comando atual                 |
| `Ctrl+D`  | Terminar a sessão de shell                  |
| `Ctrl+L`  | Limpar o ecrã                               |
| `↑` / `↓` | Percorrer histórico de comandos             |
| `Ctrl+R`  | Pesquisar no histórico                      |

## Privilégios

`sudo` executa uma ação com privilégios elevados quando autorizado. Não coloques `sudo` automaticamente em todos os comandos. Se um comando é perigoso como utilizador normal, pode ser muito mais destrutivo como root.

## Comandos perigosos

| Comando          | Risco                                         | Prevenção                                                 |
| ---------------- | --------------------------------------------- | --------------------------------------------------------- |
| `rm -rf <pasta>` | Elimina a árvore inteira, sem reciclagem      | `pwd` antes; caminho absoluto; nunca `rm -rf $VAR/`       |
| `chmod -R`       | Altera permissões de milhares de ficheiros    | Rever com `ls -lR`; tratar ficheiros e pastas em separado |
| `dd of=/dev/sdX` | Sobrescreve um disco inteiro, sem confirmação | Confirmar o dispositivo com `lsblk`                       |
| `> ficheiro`     | Destrói o conteúdo anterior                   | `>>` para acrescentar                                     |
| `mv pasta/*`     | Move tudo, incluindo o que não querias        | `ls` primeiro                                             |

A regra que evita quase todos estes casos: **ver antes de agir**. `pwd`, `ls` e
`echo` custam segundos; recuperar não é possível.

## Laboratório seguro

```bash
mkdir -p ~/laboratorio-bitraiz/origem
cd ~/laboratorio-bitraiz
pwd
echo "teste" > origem/nota.txt
cp -r origem copia
mv copia/nota.txt copia/nota-renomeada.txt
find . -type f
```

Saída esperada de `find . -type f`:

```text
./origem/nota.txt
./copia/nota-renomeada.txt
```

`origem` ficou intacta porque `cp -r` copiou; `copia` ficou sem `nota.txt` porque
`mv` renomeou dentro dela.

Depois de confirmar o caminho com `pwd`:

```bash
cd ~
rm -r ~/laboratorio-bitraiz
```

O procedimento completo está no [Laboratório Linux 002](/laboratorios/linux/laboratorio-002-comandos-basicos).

Para continuar a entender o sistema em execução, consulta
[Processos e serviços Linux](/wiki/linux/processos-e-servicos).

## Fontes

- [Ubuntu — The Linux command line for beginners](https://ubuntu.com/tutorials/command-line-for-beginners)
