---
id: lab-linux-004
title: Gerir utilizadores e grupos Linux
description: Criar uma conta e um grupo de laboratório, verificar associações e remover tudo no final.
category: Linux
difficulty: Intermédio
estimatedTime: 50
status: Publicado
featured: false
tags:
  - linux
  - utilizadores
  - grupos
relatedArticles:
  - permissoes-linux
  - introducao-ao-linux
relatedResources:
  - ubuntu
prerequisites:
  - lab-linux-003
nextLab:
  - lab-linux-005
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---

# Gerir utilizadores e grupos Linux

## Objetivo

Criar um grupo e uma conta temporária, associar a conta ao grupo e remover os objetos no final.

## Atenção

Este laboratório altera contas locais. Executa apenas na máquina virtual de laboratório e mantém o snapshot do Lab Linux 001.

## Passos

### 1. Criar o grupo

```bash
sudo groupadd camada-lab
getent group camada-lab
```

### 2. Criar a conta

```bash
sudo useradd --create-home --shell /bin/bash formando-lab
sudo passwd formando-lab
```

Usa uma palavra-passe exclusiva e temporária.

### 3. Associar ao grupo

```bash
sudo usermod --append --groups camada-lab formando-lab
id formando-lab
```

### 4. Testar a conta

```bash
su - formando-lab
whoami
id
exit
```

### 5. Remover a conta e o grupo

```bash
sudo userdel --remove formando-lab
sudo groupdel camada-lab
```

## Validação

- [ ] `id formando-lab` mostrou o grupo;
- [ ] A sessão temporária funcionou;
- [ ] A conta foi removida;
- [ ] `getent group camada-lab` já não devolve resultado.

## Problemas comuns

### Grupo ainda em utilização

Confirma se existem outros membros antes de eliminar.

## Segurança

Nunca cries contas de laboratório em servidores de produção sem autorização, registo e plano de remoção.
