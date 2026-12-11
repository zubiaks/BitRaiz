---
id: article-git-boas-mensagens
title: Boas mensagens de commit
description: Escreve commits que explicam a intenção da alteração e facilitam revisão, reversão e documentação.
category: Git
difficulty: Iniciação
tags: git, commits, colaboração, revisão
publishedAt: 2026-12-11
updatedAt: 2026-12-11
author: Zubiaks
reviewer:
reviewedAt:
---

## Uma mensagem de commit é uma interface

Uma mensagem responde à pergunta “por que razão este conjunto de alterações
existe?”. O diff diz **o que mudou**; a mensagem explica o contexto.

Comandos úteis para rever o histórico:

```bash
git log --oneline
git log --oneline --decorate
git show --stat --oneline HEAD
```

## Estrutura simples

```text
fix: impedir ligação a IP inválido

A validação aceita apenas endereços IPv4.
Sem esta verificação, o pedido falhava durante o envio.
```

- primeira linha curta, idealmente até cerca de 72 caracteres;
- verbo no imperativo ou convenção do projeto;
- corpo separado por linha vazia;
- explicar o motivo, não repetir o nome dos ficheiros;
- não incluir credenciais, mensagens privadas ou dados pessoais.

## Convenções úteis

| Prefixo     | Uso                                      |
| ----------- | ---------------------------------------- |
| `feat:`     | Nova funcionalidade                      |
| `fix:`      | Correção de comportamento                |
| `docs:`     | Documentação                             |
| `test:`     | Testes                                   |
| `chore:`    | Tarefa de manutenção                     |
| `refactor:` | Mudança interna sem alteração pretendida |

Conventional Commits não é obrigatório em todas as equipas. O mais importante é
manter uma regra consistente.

## Exemplos

| Mensagem fraca       | Mensagem melhor                                     |
| -------------------- | --------------------------------------------------- |
| `alterações`         | `fix: impedir timeout de 0 segundos na ligação`     |
| `atualiza ficheiros` | `docs: corrigir instruções de configuração Linux`   |
| `teste`              | `test: cobrir IPs IPv4 inválidos`                   |
| `wip`                | `feat: adicionar filtro por duração no laboratório` |

`WIP` pode ser usado num branch temporário, mas não deve representar a entrega
final sem revisão e reorganização do histórico.

## Separar commits

Um commit deve conter uma intenção compreensível:

- um bug e uma alteração de formatação são commits separados;
- uma migração e a sua aplicação podem fazer parte de uma sequência;
- um ficheiro gerado pode acompanhar a alteração que o determina.

Usa `git add -p` para preparar apenas partes relacionadas de um ficheiro.

```bash
git diff
git diff --cached
git add -p
git diff --cached --stat
git commit
```

## Antes de confirmar

- [ ] O diff contém apenas a intenção desta mensagem;
- [ ] O teste relevante passa;
- [ ] Não existem credenciais ou dados pessoais;
- [ ] O corpo explica o motivo quando necessário;
- [ ] O histórico continua legível.

## Fontes

- [Git — Commit Guidelines](https://git-scm.com/book/en/v2/Distributed-Git-Contributing-to-a-Project)
- [Conventional Commits](https://www.conventionalcommits.org/)
