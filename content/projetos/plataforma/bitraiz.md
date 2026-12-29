---
id: bitraiz
title: BitRaiz
description: Plataforma modular de conhecimento de informática em português europeu, com wiki, laboratórios e recursos revistos.
category: Educação
status: Em desenvolvimento
featured: true
tags: Next.js, TypeScript, acessibilidade, conteúdo técnico
stack: Next.js 16, React 19, TypeScript, CSS Modules, Markdown
repository: https://github.com
website: https://vercel.app
license: MIT / CC BY-NC-SA 4.0
publishedAt: 2026-12-09
updatedAt: 2026-12-17
author: Zubiaks
reviewer:
reviewedAt:
---

## O problema

Quem começa em informática em Portugal encontra três tipos de material, e
nenhum serve bem:

- **traduções automáticas** de documentação inglesa, onde «router» e
  «comutador» aparecem no mesmo parágrafo com nomes diferentes;
- **tutoriais soltos**, sem sequência nem verificação — funcionam uma vez, na
  versão de software de quem escreveu;
- **cursos pagos** que escondem o essencial atrás de uma inscrição.

O resultado é o mesmo de sempre: copiar comandos sem perceber, e parar quando
algo falha.

## O que a plataforma faz hoje

Quatro áreas de conteúdo e um canal aberto de contribuição:

| Área         | Responde a                                             |
| ------------ | ------------------------------------------------------ |
| Wiki         | «Como é que isto funciona, e porquê?»                  |
| Laboratórios | «Como é que eu faço isto, e o que acontece se falhar?» |
| Recursos     | «Que ferramenta uso, e o que é que me vai custar?»     |
| Projetos     | «O que foi construído, e o que se aprendeu?»           |
| Comunidade   | «Como é que eu melhoro isto?»                          |

O número de artigos, laboratórios e recursos está calculado a partir do
conteúdo, não escrito à mão — assim não mente quando um ficheiro novo entra. A
comunidade é aberta sem conta obrigatória: ver [Contribuir](/contribuir).

Cada artigo tem uma secção **Fonte** e cada laboratório tem **Fontes**. Não é
formalismo: é a diferença entre uma explicação e uma opinião.

## Decisões técnicas

**Conteúdo estático e serviços opcionais.** A Wiki, os recursos, os laboratórios
e os projetos são Markdown com frontmatter, compilados em tempo de build.
Contas OAuth GitHub, favoritos sincronizados, contribuições persistidas e
espaços fechados são opcionais e ativam-se via PostgreSQL quando as variáveis
de ambiente correspondentes estão configuradas.

**Português europeu de referência.** Termos técnicos em inglês quando são os
usados na prática (`commit`, `switch`, `kernel`), mas a explicação é em pt-PT.

**Acessibilidade verificável.** `npm run check:a11y` analisa as páginas do build
— `lang`, `<main>` único, `<h1>`, ligação de salto, níveis de título, `alt`,
rótulos de formulário — e corre dentro de `npm run check`, junto com lint,
tipos, testes e build.

**Imagens com regras.** Toda a imagem tem `alt`, é renderizada como linha
isolada e transformada em `<figure>` com legenda. Máximo de 500 KB por ficheiro
e 2 MB por artigo, validado por `check:images`. Os diagramas técnicos são
gerados por código (`npm run diagrams`), não desenhados à mão.

## A decisão difícil: comunidade

O Regulamento e o Código de Conduta já descrevem contas, perfis, mensagens
privadas, moderação e espaços fechados. Contas OAuth GitHub, perfis, favoritos
sincronizados, espaços fechados por convite e fórum já estão implementados como
camadas opcionais; mensagens privadas e níveis de participação continuam
fora da versão pública.

Um fórum exige moderação diária e volume inicial de participantes. Um fórum
vazio é pior do que nenhum: quem chega e não encontra resposta não volta, e o
motor de busca regista isso.

A forma aberta da comunidade é o canal de contribuições em `/contribuir`: qualquer
pessoa pode enviar um erro, uma correção, uma sugestão ou uma proposta de
artigo, sem conta e sem registo. O que é aceite entra no mural com o nome de
quem contribuiu.

## O que ainda não está feito

- **Domínio próprio**: `bitraiz.pt` ainda não está registado.
- **Serviços de produção**: o código do GA4, OAuth GitHub, PostgreSQL e espaços
  fechados está pronto; falta configurar as variáveis de ambiente (`COMMUNITY_DATABASE_URL`,
  `GITHUB_CLIENT_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`) no ambiente de produção.
- **Contacto**: falta um endereço de correio dedicado para pedidos de privacidade e acessibilidade.
- **Mensagens privadas e níveis de participação**: fora até haver tração que os justifique.
- **Pesquisa global**: hoje a pesquisa é por área, não no sítio inteiro.

## Ligações

- [Wiki](/wiki) — redes, Linux, Git e hardware.
- [Laboratórios](/laboratorios) — exercícios com erro real e diagnóstico.
- [Recursos](/recursos) — ferramentas com licença, limitações e alternativas.
- [Contribuir](/contribuir) — o canal da comunidade, sem contas.
- [Regulamento](/regulamento) e [Código de conduta](/codigo-de-conduta).
