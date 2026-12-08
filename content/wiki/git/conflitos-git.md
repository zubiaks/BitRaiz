---
id: article-git-conflitos
title: Conflitos Git
description: Percebe porque surgem conflitos, como os resolver e como evitar perdas ao integrar trabalho concorrente.
category: Git e GitHub
difficulty: Intermédio
tags: git, conflitos, merge, resolução
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## O que é um conflito?

Git combina alterações automaticamente quando consegue. Um conflito surge quando não consegue decidir como juntar mudanças, frequentemente porque duas branches alteraram as mesmas linhas ou uma removeu um ficheiro que a outra modificou.

Se ainda não criaste branches, começa por [Branches no Git](/wiki/git/branches-git). A integração sem conflitos está descrita em [Integrar com merge](/wiki/git/merge).

## Como ler os marcadores

```text
<<<<<<< HEAD
Conteúdo da branch atual
=======
Conteúdo da outra branch
>>>>>>> feat/exemplo
```

| Marcador               | Significa                                                 |
| ---------------------- | --------------------------------------------------------- |
| `<<<<<<< HEAD`         | Início do bloco da branch **em que estás** (a que recebe) |
| `=======`              | Fronteira entre os dois lados                             |
| `>>>>>>> feat/exemplo` | Fim do bloco da branch **que estás a integrar**           |

O `HEAD` é a tua posição atual — normalmente a `main`. Não é "o meu" nem "o
deles" em sentido absoluto: depende de onde estás quando fazes o merge.

```diff
<<<<<<< HEAD
Prazo: 30 dias
=======
Prazo: 45 dias
>>>>>>> feat/prazos
```

A resolução não tem de escolher um lado. Se o resultado correto for "Prazo: 45
dias para novos clientes, 30 para os restantes", escreve isso e apaga os três
marcadores.

![Fluxo de um commit: working tree, staging area e histórico](/assets/wiki/git/fluxo-git.png)

## Processo seguro

|   # | Passo                                  | Comando                               |
| --: | -------------------------------------- | ------------------------------------- |
|   1 | Parar e ler a mensagem do Git          | —                                     |
|   2 | Ver que ficheiros estão em conflito    | `git status`                          |
|   3 | Abrir **apenas** os ficheiros listados | (editor)                              |
|   4 | Compreender a intenção de cada lado    | `git log --oneline`                   |
|   5 | Escrever o resultado final             | (editor)                              |
|   6 | Confirmar que não sobram marcadores    | `git diff --check`                    |
|   7 | Executar testes                        | `npm run check`                       |
|   8 | Preparar cada ficheiro resolvido       | `git add <ficheiro>`                  |
|   9 | Concluir a integração                  | `git commit` / `git merge --continue` |

```powershell
git status
git add caminho/do/ficheiro
git merge --continue
```

O passo 4 é o que a maioria salta. `git log --oneline -- caminho/do/ficheiro`
mostra quem alterou aquelas linhas e porquê — a decisão passa a ser informada em
vez de arbitrária.

`git diff --check` é barato e apanha marcadores esquecidos (`<<<<<<<`) e espaços
em fim de linha.

Para abandonar um merge e tentar recuperar o estado anterior:

```powershell
git merge --abort
```

Iniciar um merge com alterações locais importantes não confirmadas pode dificultar a recuperação.

## No GitHub Desktop

A aplicação identifica ficheiros em conflito e permite abrir no editor. Depois da resolução, marca os ficheiros como resolvidos, cria o commit do merge e executa os testes.

## Prevenção

- Branches pequenas e de curta duração;
- Comunicação sobre ficheiros partilhados;
- Atualizações frequentes da branch principal (`git switch main && git pull`);
- Commits focados;
- Formatação automática consistente (Prettier, ESLint) — conflitos de espaços
  desaparecem quando a formatação é automática;
- Evitar alterações massivas sem necessidade.

Uma branch aberta há três semanas sobre um ficheiro que todos editam não é um
problema de conflitos: é um problema de fluxo de trabalho.

## Erros perigosos

| Erro                                        | Efeito                                      | Alternativa                              |
| ------------------------------------------- | ------------------------------------------- | ---------------------------------------- |
| Aceitar "ours"/"theirs" sem ler             | Apaga silenciosamente o trabalho de alguém  | Abrir o ficheiro e decidir linha a linha |
| Apagar marcadores e deixar código duplicado | Compila, mas o comportamento é imprevisível | Ler o diff completo do ficheiro          |
| Fazer commit sem compilar                   | O conflito "resolvido" é uma regressão      | `npm run check` antes de `git add`       |
| Resolver ficheiros gerados                  | A alteração perde-se no próximo build       | Resolver a fonte e regerar               |
| `git push --force`                          | Escreve por cima do trabalho dos outros     | `git revert` ou coordenar com a equipa   |

`git checkout --ours <ficheiro>` e `--theirs` existem e são úteis — mas como
atalho depois de já teres lido a diferença, não em vez de a ler.

## Ligações

- Laboratório com o passo a passo: [Laboratório Git 003 — merge](/laboratorios/git/laboratorio-003-merge);
- Antes do conflito: [Branches no Git](/wiki/git/branches-git);
- Visão geral do merge: [Integrar com merge](/wiki/git/merge).

## Fonte

- [git-merge — CONFLICT](https://git-scm.com/docs/git-merge)
- [Git Tools — Advanced Merging](https://git-scm.com/book/en/v2/Git-Tools-Advanced-Merging)
