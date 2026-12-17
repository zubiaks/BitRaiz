---
title: Debian
description: Distribuição comunitária conhecida por estabilidade, grande arquivo de pacotes e várias arquiteturas.
category: Sistemas Operativos
license: Debian Free Software Guidelines; licenças por pacote
platforms: Desktop, Servidor, Cloud
website: https://debian.org
difficulty: Intermédio
tags: linux, debian, servidor, estabilidade
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

Uma distribuição Linux **comunitária**, conhecida por três coisas: estabilidade,
respeito pelo software livre e um processo de lançamento lento e deliberado.

Um pacote só entra na versão estável do Debian depois de passar tempo na
_testing_ — semanas ou meses — a ser usado. O resultado é um sistema que quase
nunca surpreende, à custa de versões mais antigas do que as de outras
distribuições.

| Característica    | Valor                                                |
| ----------------- | ---------------------------------------------------- |
| Licença           | Debian Free Software Guidelines; licenças por pacote |
| Lançamentos       | Estável (≈2 anos), Testing, Unstable (sid)           |
| Suporte           | Cerca de 5 anos por versão, com LTS comunitária      |
| Gestor de pacotes | `apt` / `dpkg`, com `.deb`                           |
| Arquiteturas      | Ampla, incluindo ARM e arquiteturas antigas          |
| Base de           | Ubuntu, Linux Mint, Kali, Raspberry Pi OS            |

O Debian é a base de metade das distribuições que se usam hoje. Isso importa na
prática: quase todos os tutoriais de `apt` para Ubuntu funcionam no Debian, e
vice-versa.

## Para quem é útil?

- **Servidores** que não podem mudar de comportamento a cada atualização;
- **Quem quer um sistema que não obrigue a mexer** durante anos;
- **Quem administra várias máquinas** e valoriza previsibilidade sobre novidade;
- **Quem usa hardware antigo**: o Debian suporta arquiteturas que outras
  distribuições já abandonaram.

Para um portátil recente com placa gráfica nova, o Debian estável pode ter
drivers demasiado antigos. Nesse caso, Fedora ou Ubuntu são mais adequados.

## Pontos fortes

| Ponto                         | Consequência prática                             |
| ----------------------------- | ------------------------------------------------ |
| Estabilidade                  | Atualizações raramente quebram algo              |
| Software livre por princípio  | Sem componentes proprietários na instalação base |
| Suporte longo                 | Uma instalação de servidor pode durar 5 anos     |
| Documentação madura           | O manual do Debian é uma referência              |
| `apt` previsível              | Comandos iguais há décadas                       |
| Ampla escolha de arquiteturas | Corre em ARM, RISC-V e máquinas antigas          |

## Cuidados e limitações

| Limitação               | O que acontece                                              | Como mitigar                                                   |
| ----------------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| Software antigo         | O browser ou o Python da versão estável podem ter anos      | Backports, Flatpak, ou contentores                             |
| Instalação menos guiada | Não há assistente gráfico de boas-vindas                    | Ler o manual; instalar `firmware-linux-nonfree` quando preciso |
| Firmware não incluído   | Wi-Fi não funciona após instalar                            | Usar a imagem com firmware não livre                           |
| Sem empresa por trás    | O suporte é comunitário                                     | Contratos com empresas de suporte, se for requisito            |
| `sid` é tentador        | Quem ativa `unstable` fica num sistema em mudança constante | Não usar `sid` em produção                                     |

A confusão mais comum: adicionar repositórios de Ubuntu a um Debian. Os pacotes
não são compatíveis e o sistema fica num estado difícil de reparar.

## Alternativas

| Alternativa                   | Quando faz sentido                                            |
| ----------------------------- | ------------------------------------------------------------- |
| **Ubuntu LTS**                | Queres Debian com mais hardware suportado e suporte comercial |
| **Rocky Linux / AlmaLinux**   | Precisas de compatibilidade com Red Hat                       |
| **Fedora Server**             | Queres software mais recente em servidor                      |
| **Alpine Linux**              | Contentores pequenos e segurança mínima                       |
| **Linux Mint Debian Edition** | Debian com um ambiente mais amigável                          |

A escolha entre Debian e Ubuntu é sobretudo de política: Debian decide por
consenso comunitário; Ubuntu decide por empresa.

## Instalação segura

**Instalação:** `debian.org/download` — escolhe a imagem **netinst** (instala
só o essencial e descarrega o resto) ou a imagem completa com firmware.

Durante a instalação:

1. Escolhe o ambiente gráfico (ou nenhum, para servidor);
2. **Não** atives repositórios de terceiros;
3. Para Wi-Fi em portáteis recentes, usa a imagem que inclui firmware não livre.

Depois de instalar:

```bash
sudo apt update
sudo apt upgrade
sudo apt install sudo ufw
sudo ufw enable
```

Verificar versão e suporte:

```bash
lsb_release -a
cat /etc/debian_version
```

Para software mais recente sem quebrar o sistema, ativa **backports** com
prioridade baixa, em vez de misturar repositórios:

```bash
echo 'deb http://debian.org bookworm-backports main' | sudo tee /etc/apt/sources.list.d/backports.list
sudo apt update
sudo apt install -t bookworm-backports <pacote>
```

Segue o [Laboratório 001 — VM Linux](/laboratorios/linux/laboratorio-001-vm-linux)
e a wiki sobre [distribuições Linux](/wiki/linux/distribuicoes-linux).

## Website oficial

[https://debian.org](https://debian.org)
