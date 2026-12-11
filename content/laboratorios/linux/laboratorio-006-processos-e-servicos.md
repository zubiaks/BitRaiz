---
id: lab-linux-006
title: Processos e serviços Linux
description: Identificar processos, observar recursos, gerir um processo em segundo plano e consultar serviços systemd.
category: Linux
difficulty: Iniciação
estimatedTime: 40
status: Publicado
featured: false
tags:
  - linux
  - processos
  - systemd
  - serviços
relatedArticles:
  - introducao-ao-linux
  - processos-e-servicos
relatedResources:
  - ubuntu
prerequisites:
  - lab-linux-002
nextLab: []
publishedAt: 2026-12-11
updatedAt: 2026-12-11
author: Zubiaks
reviewer:
reviewedAt:
---

## Objetivo

Ver processos ativos, iniciar um processo controlado, terminá-lo corretamente e
consultar o estado de serviços sem alterar a configuração do sistema.

## Cenário

Uma aplicação parece estar presa e tens de encontrar o PID, observar o recurso
que usa e confirmar o estado de um serviço. Vais criar apenas um processo
temporário com `sleep`, fácil de identificar e terminar.

## Pré-requisitos

- Terminal Linux;
- Utilizador com capacidade de abrir sessões;
- VM ou máquina local com `ps`, `top`, `systemctl` e `journalctl`.

## Passos

### 1. Identificar processos

```bash
ps
ps aux
top
```

Sair de `top` com `q`. Não alteres valores nem mates processos neste momento.

### 2. Criar um processo temporário

```bash
sleep 300 &
echo $!
jobs
```

`$!` guarda o PID do último processo iniciado em segundo plano.

### 3. Confirmar o processo

```bash
ps -fp "$!"
ps -o pid,ppid,user,stat,comm -p "$!"
```

Anota o PID, utilizador e estado.

### 4. Enviar uma suspensão temporária

```bash
kill -STOP "$!"
ps -o pid,stat,comm -p "$!"
```

O estado deve incluir `T`. Continua o processo:

```bash
kill -CONT "$!"
```

### 5. Terminar com TERM

```bash
kill -TERM "$!"
wait "$!"
jobs
```

Se `wait` não terminar imediatamente, confirma com `ps -p "$!"`. Não usas
`KILL` porque `TERM` é suficiente para `sleep`.

### 6. Consultar um serviço

```bash
systemctl --type=service --state=running
systemctl status ssh --no-pager
journalctl -u ssh -n 10 --no-pager
```

O serviço `ssh` pode não existir numa instalação mínima. Nesse caso escolhe um
serviço do resultado anterior e substitui o nome.

## Validação

- [ ] O PID do processo temporário foi registado;
- [ ] O processo apareceu em `ps`;
- [ ] A suspensão mudou o estado para `T`;
- [ ] `CONT` retomou o processo;
- [ ] `TERM` terminou o processo;
- [ ] Consultaste o estado e o log de um serviço.

## Problemas comuns

| Sintoma                  | Causa provável                                   | Resolução                               |
| ------------------------ | ------------------------------------------------ | --------------------------------------- |
| `-bash: kill: not found` | Esta prática não é Bash ou o shell está limitado | Confirmar terminal e usar Bash          |
| Processo não termina     | Recebeu TERM mas não o trata                     | Esperar curto período e investigar      |
| `ssh` não existe         | Serviço não instalado ou estado não ativo        | Consultar `systemctl --type=service`    |
| `journalctl` pede sudo   | Política de grupo ou utilizador                  | Não alterar; consultar logs disponíveis |

## Segurança e reversão

- Não mates processos por nome em produção;
- Confirma o PID antes de `kill`;
- Usa `TERM` antes de `KILL`;
- Este laboratório não altera serviços nem configurações.

## O que aprendeste

- Distinguir processo de serviço;
- Ler PID, estado e utilizador;
- Suspender e continuar um processo;
- Terminar um processo pelo PID;
- Consultar estado e logs com systemd.

## Fontes

- [systemd](https://systemd.io/)
- [Ubuntu Server — systemd](https://documentation.ubuntu.com/server/reference/service-management/systemd/)
