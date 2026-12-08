---
id: article-linux-introducao
title: Introdução ao Linux
description: Descobre o que são Linux, kernel, distribuição e shell, onde são usados e como começar com segurança.
category: Linux
difficulty: Iniciação
tags: linux, kernel, distribuição, sistema operativo
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## Linux, kernel e distribuição

Linux é rigorosamente o kernel: o componente que gere CPU, memória, dispositivos e processos. Uma distribuição junta o kernel, ferramentas, bibliotecas, instalador, gestor de pacotes e normalmente uma interface gráfica.

| Termo | Explicação |
|---|---|
| Kernel | Núcleo que comunica com o hardware |
| Distribuição | Sistema completo preparado para instalação |
| Shell | Ambiente que interpreta comandos |
| Terminal | Aplicação onde interages com a shell |
| Pacote | Conjunto instalável de software |
| Repositório | Fonte de pacotes assinados e organizados |

## Onde é usado?

- Servidores web e bases de dados;
- Cloud e contentores;
- Equipamentos de rede e IoT;
- Android, que utiliza o kernel Linux;
- Postos de trabalho técnicos e domésticos;
- Supercomputação e investigação.

## Linux não é “só terminal”

GNOME, KDE Plasma, Cinnamon e outros ambientes disponibilizam interfaces gráficas completas. O terminal continua relevante porque oferece automação, acesso remoto e instruções reproduzíveis.

## Escolher uma primeira distribuição

Para uma primeira experiência, Ubuntu ou Linux Mint oferecem instalação simples e documentação abundante. Debian privilegia estabilidade. Fedora apresenta tecnologias recentes. A escolha depende do equipamento e objetivo.

## Experimentar sem apagar o sistema

1. Máquina virtual com VirtualBox, Hyper-V ou VMware Workstation;
2. Sessão live por USB;
3. WSL no Windows para linha de comandos;
4. Equipamento secundário com cópia de segurança.

## Segurança inicial

- Instalar atualizações;
- Usar conta normal e `sudo` apenas quando necessário;
- Instalar software dos repositórios oficiais;
- Confirmar comandos antes de copiar e colar;
- Fazer cópias de segurança;
- Evitar executar scripts desconhecidos como administrador.

## Comandos de identificação

```bash
uname -a
cat /etc/os-release
whoami
pwd
```

## Mini exercício

Identifica a distribuição, versão, utilizador atual e diretório atual. Regista o resultado sem alterar o sistema.

## Fontes

- [The Linux Kernel documentation](https://docs.kernel.org/)
- [Ubuntu documentation — Command line for beginners](https://ubuntu.com/tutorials/command-line-for-beginners)
