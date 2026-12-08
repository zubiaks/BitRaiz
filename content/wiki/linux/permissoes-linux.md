---
id: article-linux-permissoes
title: Permissões Linux
description: Compreende leitura, escrita e execução, notação octal e simbólica, e como alterar permissões e dono com chmod e chown sem comprometer o sistema.
category: Linux
difficulty: Intermédio
tags: linux, permissoes, chmod, chown, octal
publishedAt: 2026-12-06
updatedAt: 2026-12-08
---

## O que são permissões?

Cada ficheiro e diretório em Linux tem um **dono**, um **grupo** e um conjunto de **permissões**. As permissões definem quem pode ler, escrever ou executar esse recurso. Sem esta camada, qualquer utilizador poderia alterar qualquer ficheiro do sistema.

Se ainda não estás confortável com o terminal, vê primeiro [Comandos essenciais Linux](/wiki/linux/comandos-essenciais-linux).

## Dono, grupo e outros

Cada permissão aplica-se a três destinatários distintos:

```
┌─────────────┬────────────────────────────────────────────┐
│ Dono (u)    │ Utilizador que criou o ficheiro            │
│ Grupo (g)   │ Grupo primário do ficheiro                 │
│ Outros (o)  │ Restantes utilizadores do sistema          │
└─────────────┴────────────────────────────────────────────┘
```

As permissões são atribuídas **por destinatário**, não globalmente. Um ficheiro pode ser legível pelo dono, mas invisível para os outros.

## As três permissões

| Permissão | Símbolo | Valor octal | Função |
|---|---|---|---|
| Leitura | `r` | 4 | Ver conteúdo (ficheiro) ou listar (diretório) |
| Escrita | `w` | 2 | Alterar conteúdo ou criar/remover entradas |
| Execução | `x` | 1 | Executar (ficheiro) ou atravessar (diretório) |

Num **diretório**, a leitura permite listar nomes; a execução permite entrar nele; a escrita permite criar e remover ficheiros. Sem `x`, não consegues `cd` para dentro, mesmo que consigas ver a listagem.

## Ler a saída de `ls -l`

```bash
ls -l script.sh
```

```
-rwxr-xr--  1 ana developers 1234 dez  8 10:00 script.sh
│└┬┘└┬┘└┬┘
│ │  │  └── outros: r--  (só leitura)
│ │  └───── grupo:  r-x  (leitura + execução)
│ └──────── dono:   rwx  (leitura + escrita + execução)
└────────── tipo (- ficheiro, d diretório, l link)
```

## Notação octal

Cada grupo de três bits (r, w, x) traduz-se num dígito de 0 a 7. Somam-se os valores.

| Símbolo | Octal | Permissão |
|---|---|---|
| `---` | 0 | Nenhuma |
| `--x` | 1 | Execução |
| `-w-` | 2 | Escrita |
| `-wx` | 3 | Escrita + execução |
| `r--` | 4 | Leitura |
| `r-x` | 5 | Leitura + execução |
| `rw-` | 6 | Leitura + escrita |
| `rwx` | 7 | Leitura + escrita + execução |

Um modo como `755` significa: dono `7` (rwx), grupo `5` (r-x), outros `5` (r-x).

## Valores mais usados

| Modo | Uso típico |
|---|---|
| `644` | Ficheiros de dados, documentos, código-fonte |
| `600` | Ficheiros privados (chaves SSH, `.env`) |
| `755` | Diretórios, scripts executáveis |
| `700` | Diretório totalmente privado |
| `777` | **Evitar** — acesso total para qualquer utilizador |

## Alterar permissões (`chmod`)

```bash
chmod 755 script.sh          # notação octal
chmod +x script.sh           # adicionar execução ao dono
chmod go-w ficheiro.txt      # remover escrita a grupo e outros
chmod -R 644 pasta/          # recursivo (cuidado)
```

`+` adiciona, `-` remove, `=` define. Os destinatários são `u` (dono), `g` (grupo), `o` (outros) e `a` (todos).

## Alterar dono (`chown`)

```bash
sudo chown ana ficheiro.txt              # mudar dono
sudo chown ana:developers ficheiro.txt   # mudar dono e grupo
sudo chown -R ana:developers pasta/      # recursivo
```

`chown` requer privilégios administrativos — um utilizador normal não pode oferecer os seus ficheiros a outro.

## Permissões especiais

| Bit | Octal | Efeito |
|---|---|---|
| setuid | 4 | Executável corre com privilégios do dono (ex.: `passwd`) |
| setgid | 2 | Ficheiros herdam o grupo do diretório |
| sticky | 1 | Em `/tmp`: só o dono apaga o próprio ficheiro |

Exemplo: `/tmp` costuma ter `chmod 1777` — todos escrevem, mas só o dono elimina o que é seu.

## Casos práticos

| Cenário | Comando |
|---|---|
| Tornar um script executável | `chmod +x script.sh` |
| Proteger uma chave SSH | `chmod 600 ~/.ssh/id_ed25519` |
| Ficheiro de configuração público | `chmod 644 config.yaml` |
| Pasta partilhada por grupo | `chmod 2775 /srv/projetos` |
| Pasta temporária partilhada | `chmod 1777 /tmp/comum` |

## Erros comuns

- **`chmod 777` como atalho.** Resolve o sintoma e expõe o ficheiro a todos.
- **`chmod -R` num diretório errado.** Um `-R 644` numa pasta remove a execução a todos os subdiretórios e tranca o acesso.
- **`chown` sem privilégios adequados.** Falha silenciosa se não usares `sudo`, ou altera o dono errado.
- **Alterar permissões sem `ls -l` antes.** Confirma sempre o estado atual antes de mudar.
- **Confundir permissões de ficheiro com permissões de diretório.** Num diretório, `x` é obrigatório para entrar.

## Mini exercício

1. Cria um ficheiro `nota.txt` e verifica com `ls -l`.
2. Aplica `chmod 600 nota.txt` e confirma a alteração.
3. Cria um diretório `privado` e aplica `chmod 700 privado`.
4. Tenta listar o conteúdo como outro utilizador (se tiveres) e observa a recusa.

## Fontes

- [Ubuntu — File permissions](https://ubuntu.com/tutorials/command-line-for-beginners#4-file-permissions)
- [GNU Coreutils — chmod](https://www.gnu.org/software/coreutils/manual/html_node/chmod-invocation.html)
- [GNU Coreutils — chown](https://www.gnu.org/software/coreutils/manual/html_node/chown-invocation.html)