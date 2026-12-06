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

# Criar uma máquina virtual Linux

## Objetivo

Criar uma máquina virtual Ubuntu que possa ser usada nos laboratórios seguintes sem alterar o sistema operativo principal.

## Cenário

Uma organização precisa de um ambiente isolado para formação e testes. A máquina virtual permite repetir experiências e recuperar através de snapshots.

## Requisitos recomendados

| Recurso | Mínimo prático |
|---|---:|
| RAM do computador | 8 GB |
| RAM da VM | 4 GB |
| CPU da VM | 2 processadores virtuais |
| Disco virtual | 25 GB dinâmicos |
| Espaço livre no anfitrião | 30 GB |

## Pré-requisitos

- Virtualização ativada na UEFI/BIOS;
- VirtualBox instalado a partir do website oficial;
- ISO Ubuntu Desktop LTS descarregada e verificada;
- Cópia de segurança dos dados importantes.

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

Seleciona a imagem Ubuntu no leitor ótico virtual e inicia a VM.

### 3. Instalar o sistema

Usa uma conta de laboratório sem credenciais reutilizadas. Não atives acesso remoto nesta fase.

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

Depois de desligar a VM corretamente, cria um snapshot chamado:

```text
Base limpa atualizada
```

## Validação

- [ ] Ubuntu arranca sem a ISO de instalação;
- [ ] `whoami` mostra o utilizador criado;
- [ ] `/etc/os-release` identifica Ubuntu;
- [ ] Existe um snapshot da base limpa.

## Problemas comuns

### Virtualização indisponível

Confirma a opção Intel VT-x ou AMD-V na UEFI/BIOS e verifica se outro hipervisor está a reservar o recurso.

### Pouco espaço em disco

Liberta espaço no anfitrião. Não reduzas o disco virtual abaixo do necessário para atualizações e exercícios.

## Segurança e reversão

- Usa apenas ISOs oficiais;
- Não partilhes a área de transferência ou pastas sem necessidade;
- Reverte para o snapshot se uma experiência comprometer o ambiente.
