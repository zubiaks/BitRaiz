---
id: article-linux-processos-servicos
title: Processos e serviços Linux
description: Entende processos, processos em primeiro plano e segundo plano, estados e serviços geridos pelo systemd.
category: Linux
difficulty: Iniciação
tags: linux, processos, systemd, terminal
publishedAt: 2026-12-11
updatedAt: 2026-12-11
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é um processo?

Um processo é uma instância de um programa em execução. Tem um identificador
numérico (**PID**) e pertence normalmente a uma sessão e utilizador.

Um serviço é um processo que presta uma função de longa duração — por exemplo,
servidor SSH, impressão ou rede — e costuma ser gerido pelo sistema.

## Identificar o que corre

```bash
ps
ps aux
top
htop
```

`ps` mostra uma fotografia atual. `ps aux` apresenta todos os processos por
utilizador e PID. `top` e `htop` atualizam o estado continuamente.

| Coluna comum | Significado                       |
| ------------ | --------------------------------- |
| PID          | Identificador único do processo   |
| USER         | Utilizador que iniciou o processo |
| %CPU         | Percentagem de CPU usada          |
| %MEM         | Percentagem de memória usada      |
| STAT         | Estado, como executar ou esperar  |
| COMMAND      | Comando ou nome do processo       |

## Estados úteis

- `R` — em execução;
- `S` — a dormir, à espera de um evento;
- `D` — espera não interruptível, normalmente I/O;
- `T` — interrompido ou parado;
- `Z` — zombie, processo terminado cujo estado ainda não foi recolhido.

## Primeiro plano e segundo plano

```bash
sleep 60
sleep 60 &
jobs
fg
bg
```

Um processo em primeiro plano ocupa o terminal. O operador `&` inicia-o em
segundo plano. `jobs` lista trabalhos da sessão atual, `fg` traz um trabalho
para primeiro plano e `bg` continua um trabalho suspenso em segundo plano.

Para suspender o processo atual, usa `Ctrl+Z`. Usa `Ctrl+C` para enviar
`SIGINT`, mas não substituas processos críticos sem compreender o efeito.

## Serviços com systemd

```bash
systemctl status ssh
systemctl --type=service --state=running
systemctl is-enabled ssh
journalctl -u ssh -n 20
```

- `status` mostra estado, PID e uma amostra de mensagens;
- `is-enabled` indica se o serviço inicia com o sistema;
- `journalctl -u` mostra o histórico do serviço;
- reiniciar ou parar serviços pode afetar utilizadores ativos.

Não uses `sudo systemctl restart` apenas para testar: começa por `status` e
consulta o diagnóstico.

## Sinais

```bash
kill -TERM 1234
kill -KILL 1234
```

`TERM` pede uma saída limpa ao processo. `KILL` termina-o imediatamente, mas
não permite fechar ficheiros ou remover recursos próprios. Use-o apenas como
último recurso.

## Mini exercício

1. Lista processos ordenados por utilização de CPU;
2. Inicia `sleep 60` em segundo plano;
3. Localiza o processo com `ps`;
4. Termina-o com `kill`.

Consulta o laboratório [Processos e serviços Linux](/laboratorios/linux/laboratorio-006-processos-e-servicos).

## Fontes

- [systemd System and Service Manager](https://systemd.io/)
- [Ubuntu — systemd](https://documentation.ubuntu.com/server/reference/service-management/systemd/)
- [man7 — ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html)
