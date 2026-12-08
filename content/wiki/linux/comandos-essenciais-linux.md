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

```
/
├── etc/     Configurações do sistema
├── home/    Diretórios dos utilizadores (/home/teu-nome)
├── var/     Dados variáveis (logs, cache, filas)
├── usr/     Programas e bibliotecas instalados
├── tmp/     Ficheiros temporários (limpos no reinício)
├── opt/     Software adicional de terceiros
├── bin/     Comandos essenciais do sistema
├── sbin/    Comandos administrativos
└── dev/     Dispositivos (discos, terminais)
```

A tua área pessoal é `/home/<utilizador>`. Evita trabalhar em `/` sem necessidade.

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

 ## Permissões
 
-Cada ficheiro tem três grupos de permissões — dono, grupo e outros — cada um com leitura (`r`), escrita (`w`) e execução (`x`).
-
-| Valor | Notação | Significado típico |
-|---|---|---|
-| `7` | `rwx` | Leitura, escrita e execução |
-| `6` | `rw-` | Leitura e escrita |
-| `5` | `r-x` | Leitura e execução |
-| `4` | `r--` | Apenas leitura |
-| `0` | `---` | Sem permissões |
-
-Exemplos: `chmod 644 ficheiro.txt` (dono lê/escreve, resto lê) e `chmod 755 script.sh` (dono tudo, resto lê/executa).
+`chmod` altera permissões, `chown` altera dono. Para ver as permissões atuais, usa `ls -l`.
+
+Os detalhes — dono/grupo/outros, notação octal, permissões especiais e casos práticos — estão em [Permissões Linux](/wiki/linux/permissoes-linux).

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

| Comando | O que mostra |
|---|---|
| `df -h` | Espaço livre por partição |
| `du -sh <pasta>` | Tamanho total de uma pasta |
| `free -h` | Memória RAM usada e livre |
| `ps aux` | Processos em execução |
| `top` | Monitor interativo (q para sair) |

## Redirecionamento e pipelines

```bash
ls -la > lista.txt
cat /etc/os-release | grep NAME
```

| Operador | Efeito |
|---|---|
| `>` | Substitui o conteúdo do ficheiro de destino |
| `>>` | Acrescenta ao fim do ficheiro |
| `\|` | Envia a saída de um comando para outro |
| `2>` | Redireciona erros (stderr) |
| `2>/dev/null` | Descarta erros |

`>` substitui o ficheiro de destino. `>>` acrescenta. O pipe `|` entrega a saída de um comando a outro.

## Atalhos úteis do terminal

| Atalho | Função |
|---|---|
| `Tab` | Autocompletar nomes de ficheiros e comandos |
| `Ctrl+C` | Interromper o comando atual |
| `Ctrl+D` | Terminar a sessão de shell |
| `Ctrl+L` | Limpar o ecrã |
| `↑` / `↓` | Percorrer histórico de comandos |
| `Ctrl+R` | Pesquisar no histórico |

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