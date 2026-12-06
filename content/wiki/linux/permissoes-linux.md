---
id: article-linux-permissoes
title: Permissões Linux
description: Compreender leitura, escrita e execução.
category: Linux
difficulty: Intermédio
tags: linux, permissoes, chmod, chown
publishedAt: 2026-12-06
updatedAt: 2026-12-06
---
# Permissões Linux

## O que são?
As permissões definem quem pode ler, alterar ou executar um ficheiro.

## Quadro resumo
| Permissão | Símbolo | Função |
|---|---|---|
| Leitura | r | Ver conteúdo |
| Escrita | w | Alterar conteúdo |
| Execução | x | Executar |

## Exemplo
```bash
chmod 755 script.sh
```

## Erros comuns
- Dar 777 a tudo.
- Alterar permissões sem perceber o impacto.
