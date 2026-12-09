---
title: Fedora Workstation
description: Desktop Linux com GNOME e tecnologias open source recentes.
category: Sistemas Operativos
license: Software livre; licenças por componente
platforms: Desktop
website: https://fedoraproject.org/workstation/download/
difficulty: Intermédio
tags: linux, fedora, gnome, desenvolvimento
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

Uma distribuição Linux **patrocinada pela Red Hat** e usada como campo de
testes do que aparece depois no Red Hat Enterprise Linux. É onde o systemd, o
Wayland e o PipeWire foram adotados por omissão antes das outras.

O que a define: **software recente com um ritmo previsível**. Uma versão nova
sai a cada 6 meses e cada uma recebe suporte cerca de 13 meses. Não é um sistema
para esquecer durante anos — é um sistema para acompanhar.

| Característica            | Valor                                                   |
| ------------------------- | ------------------------------------------------------- |
| Licença                   | Várias licenças livres; política da Fedora              |
| Lançamentos               | Nova versão a cada ~6 meses; suporte ~13 meses          |
| Gestor de pacotes         | `dnf` / `rpm`, com `.rpm`                               |
| Ambientes                 | GNOME por omissão; KDE, Xfce, Sway e outros _spins_     |
| Relação com RHEL          | É a base do desenvolvimento do Red Hat Enterprise Linux |
| Atualização entre versões | `dnf system-upgrade`, sem reinstalar                    |

O nome do ciclo confunde muita gente: o Fedora é a montra, o RHEL é o produto
estável, e o CentOS Stream é o ponto intermédio entre os dois.Experiência atual, boa integração com contentores e virtualização.

## Para quem é útil?

- **Quem desenvolve** e quer compiladores, linguagens e ferramentas atuais;
- **Quem usa hardware recente**: drivers novos chegam primeiro aqui;
- **Quem quer Wayland e PipeWire** a funcionar sem configuração;
- **Quem administra RHEL** e quer testar comportamento antes da versão estável.

Não é a melhor escolha para um servidor que deve ficar três anos sem ser
tocado: para isso existe o Rocky Linux ou o AlmaLinux.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                            | Consequência prática                                     |
| -------------------------------- | -------------------------------------------------------- |
| Software recente                 | GNOME, kernel e compiladores quase na versão de upstream |
| Política clara de software livre | Só software livre nos repositórios principais            |
| `dnf` com histórico              | `dnf history undo` desfaz uma transação inteira          |
| SELinux ativo por omissão        | Barreira real contra comprometimento de serviços         |
| Atualização entre versões        | Sem reinstalar o sistema                                 |
| Wayland por omissão              | Melhor gestão de ecrãs múltiplos e de HiDPI              | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Sistemas Operativos**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                                    | O que acontece                                                               | Como mitigar                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------- |
| Ciclo curto                                  | Cada versão dura ~13 meses; parar de atualizar deixa o sistema sem correções | Atualizar a cada 6–12 meses, ou escolher outra base     |
| SELinux bloqueia o que funciona noutro sítio | Serviços próprios falham com `Permission denied`                             | Ler `ausearch -m AVC`, criar política com `audit2allow` |
| Codecs em falta                              | Vídeo MP4 e H.264 não funcionam após instalar                                | Ativar o repositório RPM Fusion e instalar os codecs    |
| Software de terceiros                        | Alguns `.rpm` assumem RHEL e falham                                          | Preferir Flatpak para aplicações de desktop             |
| Não é suportado para produção                | Não há contrato de suporte                                                   | Rocky/AlmaLinux, se for requisito                       |

O erro clássico: desativar o SELinux para «resolver» um problema. Isso resolve o
sintoma e remove a proteção. O comando `setenforce 0` serve para diagnóstico
temporário, nunca para ficar.O ciclo é mais curto que uma LTS; planeia atualizações regulares e verifica o checksum.

## Alternativas

| Alternativa                 | Quando faz sentido                                  |
| --------------------------- | --------------------------------------------------- |
| **Rocky Linux / AlmaLinux** | Precisa de estabilidade tipo RHEL com suporte longo |
| **Ubuntu**                  | Quer software recente com ciclo LTS                 |
| **openSUSE Tumbleweed**     | Quer _rolling release_ com testes automáticos       |
| **Arch Linux**              | Quer controlo total e software ainda mais recente   |
| **Debian Testing**          | Software recente sem o ciclo da Fedora              |

Fedora e Ubuntu são as duas escolhas mais comuns para desktop com software
recente; a diferença está no ciclo e no ecossistema de pacotes.Ubuntu, openSUSE Tumbleweed, Debian. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `fedoraproject.org/workstation/download` — o _spin_ com GNOME.
Para outro ambiente, procura a página de _spins_.

Depois de instalar, três passos úteis:

```bash
# 1. Atualizar tudo
sudo dnf upgrade --refresh

# 2. Codecs e software adicional (RPM Fusion)
sudo dnf install https://mirrors.rpmfusion.org/free/fedora/rpmfusion-free-release-$(rpm -E %fedora).noarch.rpm
sudo dnf install https://mirrors.rpmfusion.org/nonfree/fedora/rpmfusion-nonfree-release-$(rpm -E %fedora).noarch.rpm
sudo dnf groupupdate multimedia --setop="install_weak_deps=False"

# 3. Estado do SELinux
getenforce
```

`getenforce` deve responder `Enforcing`. Se responder `Permissive`, alguém o
desativou — vale a pena perceber porquê antes de o reativar.

Para atualizar de versão sem reinstalar:

```bash
sudo dnf system-upgrade download --releasever=41
sudo dnf system-upgrade reboot
```

Segue a wiki sobre [distribuições Linux](/wiki/linux/distribuicoes-linux) para
comparar com as outras famílias.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://fedoraproject.org/workstation/download/](https://fedoraproject.org/workstation/download/)
