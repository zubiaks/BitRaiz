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

## Marcadores

```text
<<<<<<< HEAD
Conteúdo da branch atual
=======
Conteúdo da outra branch
>>>>>>> feat/exemplo
```

Estes marcadores devem ser removidos depois de escolher ou combinar o conteúdo correto.

## Processo seguro

1. Parar e ler a mensagem do Git;
2. Executar `git status`;
3. Abrir apenas os ficheiros em conflito;
4. Compreender a intenção das duas alterações;
5. Editar o resultado final;
6. Procurar marcadores restantes;
7. Executar testes;
8. Preparar os ficheiros;
9. Continuar o merge ou rebase.

```powershell
git status
git add caminho/do/ficheiro
git merge --continue
```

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
- Atualizações frequentes da branch principal;
- Commits focados;
- Formatação automática consistente;
- Evitar alterações massivas sem necessidade.

## Erros perigosos

- Aceitar “ours” ou “theirs” sem ler;
- Apagar marcadores mas deixar código duplicado;
- Fazer commit sem compilar;
- Resolver ficheiros gerados em vez da respetiva fonte;
- Usar `--force` para esconder o problema.

## Fonte

- [Git merge documentation](https://git-scm.com/docs/git-merge)
