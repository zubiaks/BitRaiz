---
title: Ubuntu
description: Distribuição Linux acessível para desktop, desenvolvimento, servidores e cloud.
category: Sistemas Operativos
license: Software livre com componentes sob licenças diversas
platforms: Desktop, Servidor, Cloud
website: https://ubuntu.com/download
difficulty: Iniciação
tags: linux, ubuntu, desktop, servidor
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Uma distribuição Linux mantida pela **Canonical**, baseada no Debian e pensada
para ter uma versão com suporte de cinco ou dez anos. É a distribuição mais
usada em servidores na nuvem e a que mais tutoriais tem — o que, na prática,
resolve metade dos problemas de quem está a começar.

O que a distingue hoje: as versões **LTS** (abril dos anos pares) com suporte
longo, o formato **Snap** para aplicações, e um conjunto de ferramentas de
gestão (MAAS, Landscape, Ubuntu Pro) orientadas a organizações.

| Característica    | Valor                                                                       |
| ----------------- | --------------------------------------------------------------------------- |
| Licença           | Várias licenças livres; componentes da Canonical com termos próprios        |
| Lançamentos       | LTS a cada 2 anos (suporte 5 anos, 10 com Pro); intercalares a cada 6 meses |
| Gestor de pacotes | `apt` / `dpkg`, com `.deb`; Snap por omissão                                |
| Ambientes         | GNOME por omissão; flavors com KDE, Xfce, MATE e outros                     |
| Servidor          | Imagens para nuvem, contentores e bare metal                                |
| Suporte comercial | Sim, pela Canonical                                                         |

A decisão que gera mais discussão: o Ubuntu instala aplicações de desktop como
Snap por omissão. Não é um detalhe — muda o arranque das aplicações, o consumo
de disco e a forma como se instala software.Disponibiliza versões LTS e documentação ampla.

## Para quem é útil?

- **Quem está a começar em Linux** e quer a maior quantidade de documentação
  disponível;
- **Quem administra servidores na nuvem**: é a imagem por omissão em quase todos
  os fornecedores;
- **Organizações** que precisam de suporte comercial;
- **Quem usa hardware recente** e quer drivers incluídos.

Para um servidor minimalista, Alpine ou Debian ocupam menos. Para quem não quer
Snap, Linux Mint ou Debian evitam o problema.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                  | Consequência prática                                 |
| ---------------------- | ---------------------------------------------------- |
| Documentação abundante | Quase qualquer erro tem uma resposta testada         |
| LTS de 5 anos          | Um servidor pode ficar anos sem reinstalar           |
| Imagens para nuvem     | Funciona em AWS, Azure, GCP e Proxmox sem ajustes    |
| Drivers incluídos      | Wi-Fi e gráficas recentes funcionam à primeira       |
| Ubuntu Pro gratuito    | Até 5 máquinas, com correções de segurança alargadas |
| Flavors oficiais       | Xubuntu, Kubuntu, Lubuntu com o mesmo núcleo         | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Sistemas Operativos**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                               | O que acontece                                                     | Como mitigar                                               |
| --------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Snap por omissão                        | Aplicações demoram mais a abrir; `df` mostra muitos _loop devices_ | Instalar o `.deb` do fornecedor, ou usar outro sistema     |
| Software do repositório pode ser antigo | Versões LTS mantêm versões fixas                                   | Snap/Flatpak para aplicações de desktop                    |
| Decisões da Canonical                   | Mudanças impostas (Snap, telemetria) geram contestação             | Ler as notas de versão antes de atualizar                  |
| Atualização entre LTS                   | Nem sempre trivial, sobretudo com software de terceiros            | Testar numa VM primeiro                                    |
| Telemetria do instalador                | O instalador pergunta se envia dados                               | Responder «No» se preferires                               |
| Pacotes híbridos                        | `.deb` e Snap da mesma aplicação coexistem e confundem             | `snap list` e `apt list --installed` para saber o que tens |

O erro mais comum em servidores: usar a versão intercalar (não-LTS) e ficar sem
atualizações nove meses depois. Em servidor, usa sempre LTS.Verifica requisitos, checksum da ISO e compatibilidade de hardware antes de instalar.

## Alternativas

| Alternativa           | Quando faz sentido                                 |
| --------------------- | -------------------------------------------------- |
| **Debian**            | Queres a base sem a camada da Canonical            |
| **Linux Mint**        | Queres Ubuntu sem Snap e com interface tradicional |
| **Rocky / AlmaLinux** | Precisas de compatibilidade RHEL                   |
| **Fedora Server**     | Queres software mais recente em servidor           |
| **Alpine**            | Contentores com o mínimo de superfície de ataque   |
| **Pop!\_OS**          | Desktop com foco em desenvolvimento                |

Para quem administra servidores, Ubuntu LTS e Rocky Linux cobrem a maioria dos
casos; a escolha depende da ferramenta que a organização já usa.Linux Mint, Debian, Fedora. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `ubuntu.com/download` — versão **Desktop** ou **Server**, e
sempre **LTS** (24.04, por exemplo).

Depois de instalar um servidor:

```bash
sudo apt update && sudo apt upgrade
sudo apt install ufw
sudo ufw allow OpenSSH
sudo ufw enable
sudo adduser novo-utilizador
sudo usermod -aG sudo novo-utilizador
```

Desativar o acesso SSH por palavra-passe (depois de confirmar que a chave
funciona):

```bash
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl reload ssh
```

Verificar o estado do sistema e do suporte:

```bash
lsb_release -a
sudo apt list --upgradable
pro status          # se o Ubuntu Pro estiver ativado
```

Para ativar o Ubuntu Pro gratuito (até 5 máquinas):

```bash
sudo pro attach <token>
```

Segue o [Laboratório 001 — VM Linux](/laboratorios/linux/laboratorio-001-vm-linux)
para praticar numa máquina virtual antes de mexer num servidor real.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://ubuntu.com/download](https://ubuntu.com/download)
