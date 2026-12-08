---
id: lab-linux-001
title: Criar uma máquina virtual Linux
description: Preparar uma máquina virtual Ubuntu segura para os exercícios de Linux.
category: Linux
difficulty: Iniciação
estimatedTime: 75
status: Publicado
featured: true
tags:
  - linux
  - ubuntu
  - virtualizacao
relatedArticles:
  - introducao-ao-linux
  - distribuicoes-linux
relatedResources:
  - virtualbox
  - ubuntu
prerequisites: []
nextLab:
  - lab-linux-002
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

## Objetivo

Criar uma máquina virtual Ubuntu que possa ser usada nos laboratórios seguintes sem alterar o sistema operativo principal.

## Cenário

Uma organização precisa de um ambiente isolado para formação e testes. A máquina
virtual dá-te um Linux completo dentro de uma janela, com duas vantagens que
importam num laboratório: os erros ficam dentro dela, e um snapshot devolve-te
ao estado anterior em segundos.

## Requisitos recomendados

| Recurso                   |           Mínimo prático |
| ------------------------- | -----------------------: |
| RAM do computador         |                     8 GB |
| RAM da VM                 |                     4 GB |
| CPU da VM                 | 2 processadores virtuais |
| Disco virtual             |          25 GB dinâmicos |
| Espaço livre no anfitrião |                    30 GB |

## Pré-requisitos

- Virtualização ativada na UEFI/BIOS;
- VirtualBox instalado a partir do website oficial;
- ISO Ubuntu Desktop LTS descarregada e verificada;
- Cópia de segurança dos dados importantes.

### Verificar a ISO antes de a usar

Descarregar 4 GB pode corromper-se a meio. Compara o SHA-256 com o publicado em
`https://releases.ubuntu.com/`:

```powershell
Get-FileHash -Algorithm SHA256 .\ubuntu-24.04-desktop-amd64.iso
```

Se os valores não coincidirem, descarrega outra vez. Uma ISO corrompida dá erros
de instalação que parecem problemas de hardware.

## Passos

### 1. Criar a VM

Configura:

```text
Nome: Ubuntu-Lab
Tipo: Linux
RAM: 4096 MB
CPU: 2
Disco: 25 GB, dinamicamente alocado
```

### 2. Montar a ISO

Seleciona a imagem Ubuntu no leitor ótico virtual e inicia a VM. Se a VM arrancar
sem encontrar o instalador, confirma em _Definições → Armazenamento_ que a ISO
está ligada ao controlador IDE/SATA e que a ordem de arranque não põe o disco à
frente.

### 3. Instalar o sistema

Usa uma conta de laboratório sem credenciais reutilizadas. Não atives acesso
remoto nesta fase. Se o instalador propuser instalação completa com software de
terceiros, podes recusar: os laboratórios seguintes instalam o que precisarem.

### 4. Atualizar o sistema

```bash
sudo apt update
sudo apt upgrade
```

### 5. Recolher informação

```bash
whoami
pwd
cat /etc/os-release
```

### 6. Criar um snapshot

Depois de desligar a VM corretamente (_Ficheiro → Fechar → Desligar_), cria um
snapshot chamado:

```text
Base limpa atualizada
```

Um snapshot guarda o estado do disco naquele instante. É a tua rede de segurança:
nos laboratórios de utilizadores, permissões e pacotes, podes estragar o sistema
à vontade e voltar aqui. Um snapshot tirado com a VM ligada pode incluir dados a
meio de escrita.

## Validação

- [ ] Ubuntu arranca sem a ISO de instalação;
- [ ] `whoami` mostra o utilizador criado;
- [ ] `/etc/os-release` identifica Ubuntu;
- [ ] Existe um snapshot da base limpa.

## Problemas comuns

### `VT-x is not available` / `AMD-V is disabled`

Confirma a opção Intel VT-x ou AMD-V na UEFI/BIOS. No Windows, se o Hyper-V estiver
ativo, o VirtualBox pode não conseguir o acesso exclusivo: desativa o Hyper-V (ou
usa o próprio Hyper-V como hipervisor) e reinicia.

### Pouco espaço em disco

Liberta espaço no anfitrião. Não reduzas o disco virtual abaixo do necessário para
atualizações e exercícios. Um disco _dinamicamente alocado_ só ocupa o que usa —
mas cresce e não encolhe sozinho.

### A VM está lenta

Verifica se atribuíste mais memória do que o anfitrião pode dispensar. Uma VM com
4 GB num portátil com 8 GB compete com o sistema principal, que passa a usar o
disco como memória.

## Segurança e reversão

- Usa apenas ISOs oficiais e verifica o hash;
- Não partilhes a área de transferência ou pastas partilhadas sem necessidade —
  uma VM comprometida chega assim ao anfitrião;
- Reverte para o snapshot se uma experiência comprometer o ambiente;
- A rede em modo _NAT_ (predefinição) isola a VM da tua rede local; _Bridge_
  põe-na na mesma rede que o teu computador.

## O que aprendeste

- Diferença entre anfitrião e convidado;
- Porque se verifica uma ISO antes de instalar;
- Para que serve um snapshot e quando o tirar;
- Como recolher a identidade do sistema (`whoami`, `/etc/os-release`).

## Fontes

- [VirtualBox — User Manual](https://www.virtualbox.org/manual/)
- [Ubuntu — Download](https://ubuntu.com/download/desktop)
