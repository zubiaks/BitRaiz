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

| Destinatário | Letra        | Quem é                                     |
| ------------ | ------------ | ------------------------------------------ |
| Dono         | `u` (_user_) | O utilizador que possui o ficheiro         |
| Grupo        | `g`          | O grupo associado ao ficheiro              |
| Outros       | `o`          | Todos os restantes utilizadores do sistema |

O sistema testa os destinatários **por ordem**: se fores o dono, aplicam-se as
permissões do dono e mais nenhuma. Ser dono com `---` é pior do que ser "outro"
com `r--`.

As permissões são atribuídas **por destinatário**, não globalmente. Um ficheiro pode ser legível pelo dono, mas invisível para os outros.

## As três permissões

| Permissão | Símbolo | Valor octal | Função                                        |
| --------- | ------- | ----------- | --------------------------------------------- |
| Leitura   | `r`     | 4           | Ver conteúdo (ficheiro) ou listar (diretório) |
| Escrita   | `w`     | 2           | Alterar conteúdo ou criar/remover entradas    |
| Execução  | `x`     | 1           | Executar (ficheiro) ou atravessar (diretório) |

Num **diretório**, a leitura permite listar nomes; a execução permite entrar nele; a escrita permite criar e remover ficheiros. Sem `x`, não consegues `cd` para dentro, mesmo que consigas ver a listagem.

## Ler a saída de `ls -l`

```bash
ls -l script.sh
```

![Anatomia da coluna de permissões de ls -l](/assets/wiki/linux/permissoes-octal.png)

```
-rwxr-xr--  1 ana developers 1234 dez  8 10:00 script.sh
│└┬┘└┬┘└┬┘
│ │  │  └── outros: r--  (só leitura)
│ │  └───── grupo:  r-x  (leitura + execução)
│ └──────── dono:   rwx  (leitura + escrita + execução)
└────────── tipo (- ficheiro, d diretório, l link)
```

## Notação octal

Cada grupo de três bits (r, w, x) traduz-se num dígito de 0 a 7. Somam-se os
valores: `rwx` = 4+2+1 = 7, `r-x` = 4+0+1 = 5, `r--` = 4.

| Símbolo | Octal | Permissão                    |
| ------- | ----- | ---------------------------- |
| `---`   | 0     | Nenhuma                      |
| `--x`   | 1     | Execução                     |
| `-w-`   | 2     | Escrita                      |
| `-wx`   | 3     | Escrita + execução           |
| `r--`   | 4     | Leitura                      |
| `r-x`   | 5     | Leitura + execução           |
| `rw-`   | 6     | Leitura + escrita            |
| `rwx`   | 7     | Leitura + escrita + execução |

Um modo como `755` significa: dono `7` (rwx), grupo `5` (r-x), outros `5` (r-x).

|  Modo | Dono  | Grupo | Outros |
| ----: | ----- | ----- | ------ |
| `644` | `rw-` | `r--` | `r--`  |
| `640` | `rw-` | `r--` | `---`  |
| `600` | `rw-` | `---` | `---`  |
| `755` | `rwx` | `r-x` | `r-x`  |
| `750` | `rwx` | `r-x` | `---`  |
| `700` | `rwx` | `---` | `---`  |
| `777` | `rwx` | `rwx` | `rwx`  |

## Valores mais usados

| Modo  | Uso típico                                         |
| ----- | -------------------------------------------------- |
| `644` | Ficheiros de dados, documentos, código-fonte       |
| `600` | Ficheiros privados (chaves SSH, `.env`)            |
| `755` | Diretórios, scripts executáveis                    |
| `700` | Diretório totalmente privado                       |
| `777` | **Evitar** — acesso total para qualquer utilizador |

## Alterar permissões (`chmod`)

```bash
chmod 755 script.sh          # notação octal: substitui o modo inteiro
chmod +x script.sh           # simbólica: acrescenta execução a todos
chmod u+x script.sh          # simbólica: acrescenta execução só ao dono
chmod go-w ficheiro.txt      # remove escrita a grupo e outros
chmod -R 644 pasta/          # recursivo (cuidado)
```

| Operador | Efeito                            |
| -------- | --------------------------------- |
| `+`      | Acrescenta a permissão            |
| `-`      | Remove a permissão                |
| `=`      | Define exatamente (apaga o resto) |

**Octal substitui, simbólica ajusta.** `chmod 750` define o modo completo;
`chmod u+x` mexe só no bit do dono e deixa o resto como estava. Saber qual usar
evita retirar permissões sem querer.

> `chmod +x` sem destinatário aplica a **todos** (`a+x`). Num ficheiro partilhado,
> isso pode dar execução a quem não devia. Prefere `u+x`.

## Alterar dono (`chown`)

```bash
sudo chown ana ficheiro.txt              # mudar dono (grupo fica)
sudo chown ana:developers ficheiro.txt   # mudar dono e grupo
sudo chgrp developers ficheiro.txt       # mudar só o grupo
sudo chown -R ana:developers pasta/      # recursivo
```

`chown` requer privilégios administrativos — um utilizador normal não pode
oferecer os seus ficheiros a outro. `chgrp` só exige que pertenças ao grupo de
destino.

Para uma pasta partilhada por equipa, o padrão que funciona é: grupo dono da
pasta, `setgid` para os ficheiros novos herdarem esse grupo, e `umask` a deixar
o grupo escrever.

## Permissões especiais

| Bit    | Octal | Efeito                                                   |
| ------ | ----- | -------------------------------------------------------- |
| setuid | 4     | Executável corre com privilégios do dono (ex.: `passwd`) |
| setgid | 2     | Ficheiros herdam o grupo do diretório                    |
| sticky | 1     | Em `/tmp`: só o dono apaga o próprio ficheiro            |

Exemplo: `/tmp` costuma ter `chmod 1777` — todos escrevem, mas só o dono elimina o que é seu.

## Casos práticos

| Cenário                          | Comando                       | Resultado                                          |
| -------------------------------- | ----------------------------- | -------------------------------------------------- |
| Tornar um script executável      | `chmod u+x script.sh`         | Só o dono o pode executar                          |
| Proteger uma chave SSH           | `chmod 600 ~/.ssh/id_ed25519` | O `ssh` recusa chaves mais abertas                 |
| Ficheiro de configuração público | `chmod 644 config.yaml`       | Todos leem, só o dono escreve                      |
| Pasta partilhada por grupo       | `chmod 2775 /srv/projetos`    | Grupo lê e escreve; novos ficheiros herdam o grupo |
| Pasta temporária partilhada      | `chmod 1777 /tmp/comum`       | Todos escrevem, cada um apaga o seu                |

Repara no `ssh`: se a chave privada tiver permissões mais largas que `600`, ele
recusa-se a usá-la com `WARNING: UNPROTECTED PRIVATE KEY FILE`. Não é
formalismo — uma chave legível por outros é uma chave comprometida.

## Erros comuns

| Erro                             | O que acontece                                            | Como evitar                                                        |
| -------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| `chmod 777` como atalho          | Qualquer conta do sistema escreve no ficheiro             | Identificar quem precisa e dar só a esse (`750`, `770`)            |
| `chmod -R 644 pasta/`            | Os subdiretórios perdem `x` e deixam de ser atravessáveis | Ficheiros `644` e diretórios `755` — nunca o mesmo modo para ambos |
| `chown` sem `sudo`               | `Operation not permitted`, sem alterar nada               | `sudo chown`, ou `chgrp` se só o grupo muda                        |
| Alterar sem ver o estado         | Não sabes o que retiraste                                 | `ls -l` antes e depois                                             |
| Confundir ficheiro com diretório | `x` num diretório é "atravessar", não "executar"          | Pensar nos três bits por tipo de objeto                            |

Um caso que apanha muita gente: `chmod -R 644` numa pasta deixa os ficheiros
corretos e **tranca** a pasta, porque sem `x` nos diretórios não se entra. Para
corrigir:

```bash
find pasta -type d -exec chmod 755 {} \;
find pasta -type f -exec chmod 644 {} \;
```

## Mini exercício

1. Cria um ficheiro `nota.txt` e verifica com `ls -l`.
2. Aplica `chmod 600 nota.txt` e confirma a alteração.
3. Cria um diretório `privado` e aplica `chmod 700 privado`.
4. Tenta listar o conteúdo como outro utilizador (se tiveres) e observa a recusa.

## Fontes

- [Ubuntu — File permissions](https://ubuntu.com/tutorials/command-line-for-beginners#4-file-permissions)
- [GNU Coreutils — chmod](https://www.gnu.org/software/coreutils/manual/html_node/chmod-invocation.html)
- [GNU Coreutils — chown](https://www.gnu.org/software/coreutils/manual/html_node/chown-invocation.html)
