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
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Criar um grupo e uma conta temporária, associar a conta ao grupo e remover os objetos no final.

## Cenário

Uma turma vai partilhar ficheiros de um projeto, mas cada pessoa deve poder
escrever apenas no que lhe pertence. O instrumento certo para isso não é uma
permissão `777`: é um grupo.

## Atenção

Este laboratório altera contas locais. Executa apenas na máquina virtual de
laboratório e mantém o snapshot do Lab Linux 001.

## Passos

### 1. Criar o grupo

```bash
sudo groupadd camada-lab
getent group camada-lab
```

`getent group` consulta a base de dados de grupos (não só `/etc/group`, também
fontes remotas). A saída termina com dois pontos e uma lista de membros vazia:
ainda ninguém pertence ao grupo.

### 2. Criar a conta

```bash
sudo useradd --create-home --shell /bin/bash formando-lab
sudo passwd formando-lab
```

- `--create-home` cria `/home/formando-lab` e copia o esqueleto de `/etc/skel`;
- `--shell /bin/bash` evita ficar com o shell predefinido, que pode ser `sh`;
- `passwd` pede a palavra-passe duas vezes e não a mostra no ecrã.

Usa uma palavra-passe exclusiva e temporária. Sem `passwd`, a conta fica com a
palavra-passe bloqueada e não é possível entrar nela.

### 3. Associar ao grupo

```bash
sudo usermod --append --groups camada-lab formando-lab
id formando-lab
```

`--append` é essencial: sem ele, `--groups` **substitui** todos os grupos
secundários da conta e pode retirar acessos que já existiam.

### 4. Testar a conta

```bash
su - formando-lab
whoami
id
exit
```

O hífen em `su -` carrega o ambiente da conta (pasta pessoal, `PATH`); sem ele,
ficarias com o ambiente do utilizador anterior. `exit` devolve-te à tua conta.

### 5. Remover a conta e o grupo

```bash
sudo userdel --remove formando-lab
sudo groupdel camada-lab
```

`--remove` apaga também a pasta pessoal e o correio da conta. Sem ele, os
ficheiros ficam no disco com um UID que já não corresponde a ninguém.

## Validação

- `id formando-lab` mostrou o grupo;
- A sessão temporária funcionou;
- A conta foi removida;
- `getent group camada-lab` já não devolve resultado.

## Problemas comuns

### `groupdel: cannot remove the primary group of user '...'`

O grupo ainda é o grupo principal de alguma conta. Confirma com
`getent group camada-lab` e remove primeiro a conta.

### A conta continua em sessão depois de `userdel`

`userdel` remove a conta, não encerra sessões abertas. Verifica com `who` e, se
necessário, termina os processos com `pkill -u formando-lab`.

## Segurança e reversão

- Nunca cries contas de laboratório em servidores de produção sem autorização, registo e plano de remoção;
- Uma conta esquecida com palavra-passe temporária é uma porta aberta — o passo 5 (`userdel --remove` e `groupdel`) é obrigatório para reverter o ambiente;
- Se algo ficar inconsistente na VM de testes, restaura o snapshot criado no Laboratório Linux 001.

## O que aprendeste

- Grupos são o mecanismo correto para partilhar acesso;
- `--append` preserva os grupos que a conta já tinha;
- `su -` carrega o ambiente da conta;
- Uma conta de laboratório remove-se com `userdel --remove`, sem deixar rasto.

## Fontes

- [useradd(8)](https://ubuntu.com)
- [usermod(8)](https://ubuntu.com)
