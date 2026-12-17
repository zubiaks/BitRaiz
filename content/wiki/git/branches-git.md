---
id: article-git-branches
title: Branches Git
description: Aprende a criar, nomear, sincronizar e integrar branches sem colocar a versão principal em risco.
category: Git e GitHub
difficulty: Intermédio
tags: git, branches, fluxo de trabalho, github
publishedAt: 2026-12-03
updatedAt: 2026-12-03
author: Zubiaks
reviewer:
reviewedAt:
---

## Porque usar branches?

Uma branch permite desenvolver uma alteração sem modificar imediatamente `main`. Isto reduz risco, facilita revisão e mantém a versão publicável estável.

## Convenções úteis

| Prefixo  | Exemplo              | Utilização          |
| -------- | -------------------- | ------------------- |
| `feat/`  | `feat/wiki-pesquisa` | Nova funcionalidade |
| `fix/`   | `fix/banner-cookies` | Correção            |
| `docs/`  | `docs/privacidade`   | Documentação        |
| `chore/` | `chore/dependencias` | Manutenção          |

## Comandos essenciais

```powershell
git switch -c feat/wiki-etiquetas
git branch
git status
git push -u origin feat/wiki-etiquetas
```

| Comando                     | O que faz                                         |
| --------------------------- | ------------------------------------------------- |
| `git switch -c <nome>`      | Cria a branch no commit atual **e** muda para ela |
| `git branch`                | Lista as branches locais; `*` marca a atual       |
| `git push -u origin <nome>` | Publica a branch e passa a acompanhá-la           |

`-u` (_upstream_) fica gravado: a partir daí basta `git push` e `git pull`.

Para mudar de branch:

```powershell
git switch main
git switch feat/wiki-etiquetas
```

A branch é uma **referência a um commit**, não uma cópia da pasta. Ao mudar,
o Git altera os ficheiros no disco para refletir o estado daquela linha de
histórico — é o mesmo diretório, com outro conteúdo.

## Antes de integrar

1. Guardar ou descartar alterações locais;
2. Obter atualizações do remote;
3. Executar lint, tipos, testes e build;
4. Rever o diff;
5. Resolver conflitos;
6. Integrar e testar novamente.

## Merge ou rebase?

| Método | Vantagem                          | Cuidado                                                           |
| ------ | --------------------------------- | ----------------------------------------------------------------- |
| Merge  | Preserva a história de integração | Pode criar mais commits de merge                                  |
| Rebase | História linear                   | Reescreve commits; evitar em branches partilhadas sem coordenação |
| Squash | Um commit limpo por tarefa        | Perde granularidade intermédia                                    |

O procedimento completo está em [Integrar com merge](/wiki/git/merge). Se a integração falhar, o passo a passo seguro está em [Conflitos no Git](/wiki/git/conflitos-git).

## Eliminar branch concluída

```powershell
git branch -d feat/wiki-etiquetas
git push origin --delete feat/wiki-etiquetas
```

Usa `-D` apenas quando compreendes que estás a forçar a eliminação.

## Erros comuns

| Erro                                        | Porque é um problema                | Correção                                     |
| ------------------------------------------- | ----------------------------------- | -------------------------------------------- |
| Trabalhar sempre em `main`                  | Não há revisão nem ponto de retorno | `git switch -c feat/…` antes de editar       |
| Misturar várias funcionalidades numa branch | Um problema bloqueia tudo           | Uma branch por tarefa                        |
| Manter branches sem sincronizar             | Conflitos grandes de uma só vez     | `git switch main && git pull` com frequência |
| Rebase de commits já publicados             | Reescreve o histórico de outros     | Rebase só em branches locais                 |
| Integrar sem executar testes                | A regressão entra na `main`         | `npm run check` antes do merge               |

![Merge: um commit com dois pais](/assets/wiki/git/merge-commit.png)

## Verificar antes de integrar

```powershell
git log --oneline main..HEAD
git diff main...HEAD --stat
```

A primeira linha mostra o que a branch tem e a `main` não; a segunda, os
ficheiros que a integração vai tocar. Se a lista for maior do que esperavas, algo
entrou na branch por engano.

## Fontes

- [Git Branching documentation](https://git-scm.com)
