---
title: Git
description: Sistema distribuído de controlo de versões para acompanhar alterações e colaborar.
category: Desenvolvimento
license: GPL-2.0
platforms: Windows, macOS, Linux
website: https://git-scm.com
difficulty: Iniciação
tags: git, versionamento, código, colaboração
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

Um sistema de controlo de versões **distribuído**: cada clone tem o histórico
completo, e não apenas a versão mais recente. Isso significa que podes fazer
commits, criar branches e comparar versões sem rede — a rede só é precisa para
sincronizar com um servidor.

Foi criado por Linus Torvalds em 2005 para o kernel do Linux, quando o BitKeeper
deixou de ser gratuito. Hoje é a base do GitHub, GitLab, Gitea e de quase todo o
software que usas.

| Característica      | Valor                                                           |
| ------------------- | --------------------------------------------------------------- |
| Modelo              | Distribuído (histórico completo em cada clone)                  |
| Licença             | GPL-2.0                                                         |
| Sistemas            | Windows, macOS, Linux                                           |
| Interface           | Linha de comandos (há clientes gráficos, como o GitHub Desktop) |
| Ficheiros grandes   | Suportados por Git LFS, não pelo Git em si                      |
| Binários e segredos | **Mal servidos** — o histórico guarda tudo para sempre          |

O que distingue o Git de uma pasta com cópias de segurança: uma pasta guarda
estados, o Git guarda **alterações com autoria e mensagem**. Consegues responder
a "quem mudou esta linha e porquê" meses depois, e reverter só essa mudança.

## Para quem é útil?

- **Quem programa sozinho**: permite voltar atrás sem `cópia final v3 (2).zip`,
  e ver o que mudou entre ontem e hoje;
- **Equipas**: dois ramos do trabalho em paralelo, integrados com revisão;
- **Quem escreve texto técnico ou documentação**: o histórico é um registo de
  decisões, não só de código;
- **Estudantes**: os laboratórios de Git desta plataforma assumem o Git instalado.

Não é útil para guardar ficheiros grandes (vídeo, imagens de disco, bases de
dados): o `.git` cresce para sempre e clonar torna-se lento. Para isso há Git
LFS ou armazenamento de objetos.

## Pontos fortes

| Ponto             | Consequência prática                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Distribuído       | Trabalhas offline; o servidor cair não te impede de continuar                                             |
| Histórico íntegro | Cada commit é identificado por um hash derivado do conteúdo — alterar o passado muda o hash e é detetável |
| Branches baratos  | Criar um branch é escrever 41 bytes; por isso se usa um por tarefa                                        |
| Ferramenta padrão | Praticamente todo o alojamento de código fala Git                                                         |
| Reversível        | `git revert` desfaz uma alteração sem apagar o registo dela                                               |
| Verificável       | Assinatura GPG/SSH prova que um commit veio de quem diz                                                   |

## Cuidados e limitações

| Limitação                               | O que acontece                                                                       | Como mitigar                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Guarda tudo para sempre                 | Uma palavra-passe commitada por engano fica no histórico, mesmo que a apagues depois | `.gitignore` antes do primeiro commit; se escapou, **revoga a credencial** |
| Não serve binários grandes              | O `.git` cresce com cada versão de cada imagem                                       | Git LFS, ou não versionar esses ficheiros                                  |
| Curva de aprendizagem real              | `reset`, `revert`, `restore` e `checkout` fazem coisas parecidas                     | Aprende os quatro antes de precisares deles                                |
| Semântica de ficheiros, não de conteúdo | Não faz merge de um `.docx` ou de um `.xlsx`                                         | Evita versionar ficheiros binários editáveis por duas pessoas              |
| Acesso depende do servidor              | Um repositório privado mal configurado expõe o código                                | Confirmar visibilidade e permissões; usar chaves, não palavras-passe       |

A regra prática: **se não o escreverias num cartão, não o commites**. O
`.gitignore` protege-te de ti mesmo, e é mais fácil criá-lo no início do que
limpar o histórico depois.

## Alternativas

| Alternativa          | Quando faz sentido                                                                  | Quando não faz                                 |
| -------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Mercurial**        | Equipa que prefere uma interface mais simples; alguns projetos grandes ainda o usam | Precisa do ecossistema GitHub/GitLab           |
| **Fossil**           | Projeto pequeno que quer versões + issues + wiki num só ficheiro SQLite             | Precisa de integração com ferramentas modernas |
| **Subversion (SVN)** | Repositório centralizado com ficheiros grandes e binários                           | Trabalho offline e branches frequentes         |
| **Git LFS + Git**    | Ficheiros grandes que têm de estar no repositório                                   | Não é alternativa, é complemento               |

Na prática, a escolha raramente é técnica: é o que a equipa e a alojamento já
usam. Migrar de Git para Mercurial para ganhar simplicidade custa mais do que
aprender Git.

## Instalação segura

**Windows:** o instalador oficial vem de `git-scm.com` e é assinado. Aceita as
opções por omissão; a única decisão que importa é o editor predefinido — escolhe
um que saibas usar, porque é onde escreves as mensagens de commit.

**Linux:**

```bash
sudo apt install git        # Debian, Ubuntu, Mint
sudo dnf install git        # Fedora
sudo pacman -S git          # Arch
```

**macOS:** `xcode-select --install` instala a versão da Apple; `brew install git`
instala a mais recente.

Depois de instalar, o Git **não sabe quem és** e recusa o primeiro commit com
`Author identity unknown`. Configura:

```bash
git config --global user.name "O Teu Nome"
git config --global user.email "tu@exemplo.pt"
git config --global init.defaultBranch main
git config --global pull.rebase false
```

Verifica a instalação:

```bash
git --version
git config --global --list
```

**Nunca** coloques palavras-passe em `git config`. Para o GitHub, usa uma chave
SSH ou um token de acesso pessoal com âmbito mínimo.

Continua em [Laboratório 001 — o primeiro repositório](/laboratorios/git/laboratorio-001-primeiro-repositorio)
e no artigo [Introdução ao Git](/wiki/git/introducao-ao-git).

## Website oficial

[https://git-scm.com](https://git-scm.com)
