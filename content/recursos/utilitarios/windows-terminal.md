---
title: Windows Terminal
description: Emulador moderno de terminal para PowerShell, CMD e ambientes WSL no Windows.
category: Utilitários
license: MIT
platforms: Windows
website: https://aka.ms
difficulty: Iniciação
tags: windows, terminal, powershell, wsl
publishedAt: 2026-12-11
updatedAt: 2026-12-11
featured: false
author: Zubiaks
reviewer:
reviewedAt:
---

## O que é?

O Windows Terminal reúne shells como PowerShell, Prompt de Comando e ambientes
WSL em abas e painéis. É uma aplicação de interface — não substitui o shell
que executa os comandos.

## Funcionalidades

- Abas para vários shells;
- Divisão horizontal e vertical;
- Perfis configuráveis;
- Pesquisa no terminal;
- Esquemas de cor e transparência;
- Integração com VS Code e WSL.

## Para quem é útil?

- Utilizadores Windows que alternam entre PowerShell e Linux;
- Administradores que trabalham com várias máquinas;
- Desenvolvedores que usam WSL;
- Estudantes que seguem laboratórios mistos.

## Cuidados

- A alteração do perfil não muda o shell instalado;
- Comandos destinados a Linux não funcionam no PowerShell sem WSL;
- O caminho `$HOME`, separadores e permissões diferem por ambiente;
- Executar como administrador só quando necessário.

## Instalação segura

1. Instala pela Microsoft Store ou GitHub oficial;
2. Confirma a assinatura e origem;
3. Cria perfis separados;
4. Testa primeiro sem privilégios elevados.

## Alternativas

- [Visual Studio Code](/recursos/desenvolvimento/visual-studio-code);
- Terminal integrado do VS Code;
- ConEmu;
- WSL instalado com um terminal próprio.

## Website oficial

[https://aka.ms](https://aka.ms)
