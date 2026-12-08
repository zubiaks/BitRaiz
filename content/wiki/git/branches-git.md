---
id: article-git-branches
title: Branches Git
description: Aprende a criar, nomear, sincronizar e integrar branches sem colocar a versão principal em risco.
category: Git e GitHub
difficulty: Intermédio
tags: git, branches, fluxo de trabalho, github
publishedAt: 2026-12-03
updatedAt: 2026-12-03
---

## Porque usar branches?

Uma branch permite desenvolver uma alteração sem modificar imediatamente `main`. Isto reduz risco, facilita revisão e mantém a versão publicável estável.

## Convenções úteis

| Prefixo | Exemplo | Utilização |
|---|---|---|
| `feat/` | `feat/wiki-pesquisa` | Nova funcionalidade |
| `fix/` | `fix/banner-cookies` | Correção |
| `docs/` | `docs/privacidade` | Documentação |
| `chore/` | `chore/dependencias` | Manutenção |

## Comandos essenciais

```powershell
git switch -c feat/wiki-etiquetas
git branch
git status
git push -u origin feat/wiki-etiquetas
```

Para mudar de branch:

```powershell
git switch main
git switch feat/wiki-etiquetas
```

## Antes de integrar

1. Guardar ou descartar alterações locais;
2. Obter atualizações do remote;
3. Executar lint, tipos, testes e build;
4. Rever o diff;
5. Resolver conflitos;
6. Integrar e testar novamente.

## Merge ou rebase?

| Método | Vantagem | Cuidado |
|---|---|---|
| Merge | Preserva a história de integração | Pode criar mais commits de merge |
| Rebase | História linear | Reescreve commits; evitar em branches partilhadas sem coordenação |
| Squash | Um commit limpo por tarefa | Perde granularidade intermédia |

O procedimento completo está em [Integrar com merge](/wiki/git/merge). Se a integração falhar, o passo a passo seguro está em [Conflitos no Git](/wiki/git/conflitos-git).

## Eliminar branch concluída

```powershell
git branch -d feat/wiki-etiquetas
git push origin --delete feat/wiki-etiquetas
```

Usa `-D` apenas quando compreendes que estás a forçar a eliminação.

## Erros comuns

- Trabalhar sempre em `main`;
- Misturar várias funcionalidades numa branch;
- Manter branches durante demasiado tempo sem sincronizar;
- Fazer rebase de commits já usados por outras pessoas;
- Integrar sem executar testes.

## Fonte

- [Git Branching documentation](https://git-scm.com/docs/git-branch)
