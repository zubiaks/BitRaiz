---
id: blog-primeiras-impressoes-redesign
kind: blog
title: Primeiras impressões do redesign da BitRaiz
subtitle: O que mudámos na identidade visual, o que mantivemos e o que vem a seguir.
description: Um olhar sobre o redesign das áreas de blogs e reviews, a nova paleta editorial e a abordagem de conteúdo em Markdown com frontmatter.
category: Plataforma
publishedAt: 2026-12-15
updatedAt: 2026-12-15
status: published
reading_time_minutes: 4
author: Zubiaks
tags: redesign, identidade-visual, plataforma, blogs, reviews
featured: true
series_slug: redesign-2026
reading_level: geral
---

O redesign da BitRaiz traz uma identidade visual renovada para as áreas editoriais, com destaque para os novos canais de blogs e reviews. Este artigo explica as decisões de design, as cores por área e a estrutura de conteúdo que passou a ser usada.

## O que mudou

Cada área editorial ganhou a sua própria paleta de marca:

- **Blogs**: vermelho (`#dc2626`) — opinião, notas de lançamento, reflexões.
- **Reviews**: âmbar (`#d97706`) — análises com veredito e pontuação.

A navegação principal passou a incluir `/blogs` e `/reviews`, e o rodapé mantém o link para a página de **Contribuir**.

## Estrutura de conteúdo

Todo o conteúdo editorial vive agora em ficheiros Markdown com frontmatter, em `content/blogs` e `content/reviews`. Cada ficheiro corresponde a um artigo ou análise, validado pelo núcleo editorial partilhado (`lib/editorial.ts`).

O frontmatter define campos obrigatórios como `id`, `title`, `description`, `category`, `publishedAt` e `updatedAt`, além de campos opcionais como `subtitle`, `author`, `tags` e `reading_time_minutes`.

## O que vem a seguir

- Mais artigos de opinião da comunidade.
- Novas reviews com veredito e pontuação detalhada.
- Páginas de autor e série para navegação relacionada.

Escrito em português europeu, sem fluff, para quem constrói a plataforma.
