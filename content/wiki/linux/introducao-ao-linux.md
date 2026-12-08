---
id: article-linux-introducao
title: Introdução ao Linux
description: Descobre o que são Linux, kernel, distribuição e shell, onde são usados e como começar com segurança.
category: Linux
difficulty: Iniciação
tags: linux, kernel, distribuição, sistema operativo
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

## Linux, kernel e distribuição

Se o objetivo é entender primeiro o equipamento, começa por [Como funciona um computador](/wiki/hardware/como-funciona-um-computador).

Linux é rigorosamente o kernel: o componente que gere CPU, memória, dispositivos e processos. Uma distribuição junta o kernel, ferramentas, bibliotecas, instalador, gestor de pacotes e normalmente uma interface gráfica.

| Termo | Explicação |
|---|---|
| Kernel | Núcleo que comunica com o hardware |
| Distribuição | Sistema completo preparado para instalação |
| Shell | Ambiente que interpreta comandos |
| Terminal | Aplicação onde interages com a shell |
| Pacote | Conjunto instalável de software |
| Repositório | Fonte de pacotes assinados e organizados |

## Como as camadas se organizam

```
┌─ Aplicações (browser, editor, jogos)
│
├─ Ambiente gráfico (GNOME, KDE, Cinnamon)
│
├─ Shell (bash, zsh) + terminal
│
├─ Bibliotecas e ferramentas do sistema
│
├─ Kernel Linux
│
└─ Hardware
```

O utilizador interage no topo; o kernel fala com o hardware no fundo. O terminal não é uma camada separada — é uma aplicação que corre sobre o ambiente gráfico (ou diretamente sobre a shell, em modo texto).

## Onde é usado?

| Domínio | Exemplos |
|---|---|
| Servidores | Web, bases de dados, DNS, correio |
| Cloud e contentores | AWS, GCP, Azure, Docker, Kubernetes |
| Rede e IoT | Routers, firewalls, Raspberry Pi, TVs |
| Mobilidade | Android (baseado no kernel Linux) |
| Postos de trabalho | Desktop pessoal, estações técnicas |
| Investigação | Supercomputação, HPC, ciência de dados |

## Linux não é "só terminal"

GNOME, KDE Plasma, Cinnamon e outros ambientes disponibilizam interfaces gráficas completas. O terminal continua relevante porque oferece automação, acesso remoto e instruções reproduzíveis.

## Escolher uma primeira distribuição

Para uma primeira experiência, Ubuntu ou Linux Mint oferecem instalação simples e documentação abundante. Debian privilegia estabilidade. Fedora apresenta tecnologias recentes. A escolha depende do equipamento e objetivo.

Depois de instalares, o passo seguinte são os [Comandos essenciais de Linux](/wiki/linux/comandos-essenciais-linux) e as [Permissões de ficheiros](/wiki/linux/permissoes-linux).

Para uma comparação mais detalhada, consulta [Distribuições Linux](/wiki/linux/distribuicoes-linux).

## Experimentar sem apagar o sistema

| Método | Vantagem | Limitação |
|---|---|---|
| Máquina virtual (VirtualBox, Hyper-V, VMware) | Isolamento total, fácil de apagar | Consome RAM/CPU do hospedeiro |
| Sessão live por USB | Sem instalação, testa hardware real | Desempenho limitado pelo USB |
| WSL no Windows | Linha de comandos Linux nativa | Sem ambiente gráfico por defeito |
| Equipamento secundário | Experiência real completa | Requer hardware dedicado |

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

| Comando | O que revela |
|---|---|
| `uname -a` | Kernel, arquitetura e versão |
| `cat /etc/os-release` | Distribuição e versão |
| `whoami` | Utilizador atual |
| `pwd` | Diretório atual |

Estes e outros comandos do dia a dia estão reunidos em [Comandos essenciais Linux](/wiki/linux/comandos-essenciais-linux).

## Mini exercício

Identifica a distribuição, versão, utilizador atual e diretório atual. Regista o resultado sem alterar o sistema.

## Fontes

- [The Linux Kernel documentation](https://docs.kernel.org/)
- [Ubuntu documentation — Command line for beginners](https://ubuntu.com/tutorials/command-line-for-beginners)