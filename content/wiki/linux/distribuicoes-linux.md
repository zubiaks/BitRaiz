---
id: article-linux-distribuicoes
title: Distribuições Linux
description: Compara distribuições Linux sem procurar uma vencedora universal e escolhe de acordo com estabilidade, suporte e utilização.
category: Linux
difficulty: Iniciação
tags: linux, ubuntu, debian, fedora, mint
publishedAt: 2026-12-03
updatedAt: 2026-12-08
---

## Porque existem tantas distribuições?

O ecossistema Linux permite combinar componentes diferentes. Projetos escolhem ciclos de lançamento, gestores de pacotes, ambientes gráficos, políticas de suporte e públicos distintos.

Se ainda não tens presentes os conceitos de kernel, shell e repositório, vê primeiro [Introdução ao Linux](/wiki/linux/introducao-ao-linux).

| Distribuição    | Base                | Perfil habitual                                      | Modelo                             |
| --------------- | ------------------- | ---------------------------------------------------- | ---------------------------------- |
| Ubuntu LTS      | Debian              | Iniciantes, desktop, servidor                        | Lançamentos com suporte prolongado |
| Linux Mint      | Ubuntu/Debian       | Desktop familiar                                     | Versões estáveis                   |
| Debian          | Própria             | Servidores e utilizadores que valorizam estabilidade | Stable/Testing/Unstable            |
| Fedora          | Própria/RPM         | Desenvolvimento e tecnologias recentes               | Lançamentos frequentes             |
| Rocky/AlmaLinux | Compatível com RHEL | Servidores empresariais                              | Suporte prolongado                 |
| Arch Linux      | Própria             | Aprendizagem avançada e personalização               | Rolling release                    |

## Qual escolher?

```text
Queres experimentar Linux?
│
├─ É a primeira vez? ──────────────► Ubuntu LTS ou Linux Mint
│
├─ É para servidor estável? ──────► Debian ou Rocky/AlmaLinux
│
├─ Precisas de software recente? ─► Fedora
│
└─ Queres aprender em profundidade? ► Arch Linux
```

Nenhuma destas escolhas é irreversível: a linha de comandos e os conceitos são
os mesmos em todas. Trocar de distribuição resolve problemas de política e
ciclo de vida — não resolve uma configuração errada.

## Critérios de escolha

| Critério                      | Pergunta a fazer                               | Peso típico                    |
| ----------------------------- | ---------------------------------------------- | ------------------------------ |
| Compatibilidade de hardware   | Wi-Fi, GPU e impressora funcionam sem ajustes? | Alto num portátil              |
| Duração do suporte            | Quantos anos de atualizações de segurança?     | Alto em produção               |
| Disponibilidade de aplicações | As que precisas existem nos repositórios?      | Alto em trabalho               |
| Frequência de alterações      | Prefiro estabilidade ou novidade?              | Decide o modelo                |
| Documentação                  | Há respostas para os problemas comuns?         | Médio                          |
| Experiência da equipa         | Alguém já administra isto?                     | Alto em empresa                |
| Requisitos de segurança       | Há certificação ou política interna?           | Eliminatório em alguns setores |

## Modelos de lançamento

| Modelo                   | Como funciona                      | Exemplo       | Consequência                             |
| ------------------------ | ---------------------------------- | ------------- | ---------------------------------------- |
| LTS (suporte prolongado) | Versões espaçadas, suporte de anos | Ubuntu LTS    | Menos surpresas; software mais antigo    |
| Lançamentos regulares    | Nova versão a cada 6–13 meses      | Fedora        | Software recente; atualizações a planear |
| Rolling release          | Atualização contínua, sem "versão" | Arch          | Sempre recente; exige atenção constante  |
| Estável por congelamento | Pacotes testados durante meses     | Debian Stable | Muito estável; menos atual               |

A pergunta que separa os dois mundos: **quem atualiza isto daqui a um ano?** Se a
resposta não existir, um modelo que exija intervenção frequente é uma má
escolha.

## Desktop e servidor

Uma distribuição pode servir ambos, mas a instalação de servidor costuma reduzir componentes gráficos e serviços desnecessários. Em produção, a decisão deve seguir os requisitos da aplicação e capacidade de manutenção.

## Gestores de pacotes

| Família       | Ferramentas comuns    | Atualizar                             | Instalar                    |
| ------------- | --------------------- | ------------------------------------- | --------------------------- |
| Debian/Ubuntu | `apt`, pacotes `.deb` | `sudo apt update && sudo apt upgrade` | `sudo apt install <pacote>` |
| Fedora/RHEL   | `dnf`, pacotes `.rpm` | `sudo dnf upgrade`                    | `sudo dnf install <pacote>` |
| Arch          | `pacman`              | `sudo pacman -Syu`                    | `sudo pacman -S <pacote>`   |

Evita misturar instruções destinadas a famílias diferentes. Um tutorial com
`apt` não funciona em Fedora, e uma solução de fórum para Arch raramente se
aplica a Ubuntu sem tradução.

| Tarefa                 | Debian/Ubuntu               | Fedora                      | Arch                      |
| ---------------------- | --------------------------- | --------------------------- | ------------------------- |
| Procurar um pacote     | `apt search <nome>`         | `dnf search <nome>`         | `pacman -Ss <nome>`       |
| Ver detalhes           | `apt show <pacote>`         | `dnf info <pacote>`         | `pacman -Si <pacote>`     |
| Instalar               | `sudo apt install <pacote>` | `sudo dnf install <pacote>` | `sudo pacman -S <pacote>` |
| Atualizar a lista      | `sudo apt update`           | (implícito no upgrade)      | `sudo pacman -Sy`         |
| Atualizar o sistema    | `sudo apt upgrade`          | `sudo dnf upgrade`          | `sudo pacman -Su`         |
| Remover                | `sudo apt remove <pacote>`  | `sudo dnf remove <pacote>`  | `sudo pacman -R <pacote>` |
| Ficheiros de um pacote | `dpkg -L <pacote>`          | `rpm -ql <pacote>`          | `pacman -Ql <pacote>`     |

> Em Arch, `pacman -Sy <pacote>` (atualizar a lista e instalar **um** pacote) é
> uma causa clássica de sistema inconsistente. Usa sempre `-Syu`.

Os comandos base de navegação e manipulação de ficheiros aplicam-se a qualquer família; consulta [Comandos essenciais Linux](/wiki/linux/comandos-essenciais-linux).

## Erros comuns

| Erro                                             | Consequência                                            | Alternativa                                             |
| ------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------- |
| Escolher pela aparência                          | O ambiente gráfico muda-se depois; o ciclo de vida, não | Decidir pelo suporte e pelas aplicações                 |
| Rolling release onde é exigida estabilidade      | Uma atualização parte o sistema em produção             | LTS ou Stable                                           |
| Instalar pacotes de fontes aleatórias            | Código não assinado com acesso total                    | Repositórios oficiais; PPA só com confiança justificada |
| Trocar de distribuição para resolver um problema | O problema reaparece na nova                            | Diagnosticar primeiro                                   |
| Ignorar requisitos de software proprietário      | A aplicação central não corre                           | Verificar antes de migrar                               |

Trocar de distribuição é a solução mais cara para a maioria dos problemas — e
raramente a correta.

## Recomendação prática

| Objetivo                          | Distribuição sugerida                                |
| --------------------------------- | ---------------------------------------------------- |
| Aprendizagem geral                | Ubuntu LTS ou Linux Mint                             |
| Servidores estáveis               | Debian                                               |
| Tecnologias recentes              | Fedora                                               |
| Produção empresarial              | Validar aplicação, suporte e política da organização |
| Compreender Linux em profundidade | Arch Linux                                           |

## Mini exercício

Escolhe três distribuições e compara: ciclo de suporte, gestor de pacotes,
interface predefinida, requisitos e finalidade.

Preenche a tabela com dados das páginas oficiais:

| Distribuição | Suporte | Gestor de pacotes | Interface predefinida | Bom para |
| ------------ | ------- | ----------------- | --------------------- | -------- |
|              |         |                   |                       |          |
|              |         |                   |                       |          |
|              |         |                   |                       |          |

Depois de escolheres, o passo seguinte é instalar numa máquina virtual:
[Laboratório Linux 001](/laboratorios/linux/laboratorio-001-vm-linux).

## Fontes

- [Ubuntu — Release cycle](https://ubuntu.com/about/release-cycle)
- [Debian — Releases](https://www.debian.org/releases/)
- [Fedora — Releases documentation](https://docs.fedoraproject.org/en-US/releases/)
- [Arch Linux Wiki](https://wiki.archlinux.org/title/Arch_Linux)
