---
id: camada-zero
title: Camada Zero
description: Plataforma estática de conhecimento de informática em português europeu, com wiki, laboratórios e recursos revistos.
category: Educação
status: Em desenvolvimento
featured: true
tags: Next.js, TypeScript, acessibilidade, conteúdo técnico
stack: Next.js 16, React 19, TypeScript, CSS Modules, Markdown
repository: https://github.com/zubiaks/Camada-Zero
website: https://camada-zero-one.vercel.app
license: Código aberto
publishedAt: 2026-12-09
updatedAt: 2026-12-09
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

Quatro áreas, cada uma com uma pergunta própria. Nenhuma delas se chama
«comunidade» — e isso é deliberado, como se explica mais abaixo.

| Área         | Responde a                                             | Estado        |
| ------------ | ------------------------------------------------------ | ------------- |
| Wiki         | «Como é que isto funciona, e porquê?»                  | 15 artigos    |
| Laboratórios | «Como é que eu faço isto, e o que acontece se falhar?» | 11 publicados |
| Recursos     | «Que ferramenta uso, e o que é que me vai custar?»     | 20 revistos   |
| Projetos     | «O que foi construído, e o que se aprendeu?»           | esta página   |

Cada artigo tem uma secção **Fonte** e cada laboratório tem **Fontes**. Não é
formalismo: é a diferença entre uma explicação e uma opinião.

## Decisões técnicas

**Estático, sem base de dados.** Todo o conteúdo é Markdown com frontmatter e é
compilado em tempo de build. Não há contas, não há base de dados, não há dados
pessoais guardados. Uma página que não pode correr código de utilizador não
pode ser atacada por ele.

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
privadas, moderação e espaços privados. Nada disso existe — e o roadmap da
plataforma anunciava «fórum» e «espaços» como próximos passos.

Essa ordem estava errada, e o motivo não é técnico.

Um fórum exige contas, o que muda a natureza do projeto: passa a haver dados
pessoais a proteger, autenticação a manter, moderação a fazer todos os dias e
uma superfície de ataque que hoje não existe. Um fórum vazio é pior do que
nenhum: quem chega e não encontra resposta não volta, e o motor de busca
registra isso.

Por isso, a comunidade **saiu do roadmap** e passou a condição: só entra quando
houver um motivo para alguém lá estar — tráfego, perguntas repetidas que valham
arquivo, e uma pessoa com tempo para moderar. Até lá, o Regulamento descreve uma
comunidade que ainda não existe, e isso está dito com clareza nas próprias
páginas legais.

## O que ainda não está feito

- **Domínio próprio**: `camada-zero.pt` não está registado.
- **Analytics**: o código do GA4 está pronto e testado; falta ativar a
  propriedade em produção.
- **Contacto**: falta um endereço de correio para o formulário de acessibilidade.
- **Comunidade**: contas, perfis, fórum e espaços privados — deliberadamente
  fora do roadmap até haver tração.
- **Pesquisa global**: hoje a pesquisa é por área, não no sítio inteiro.

## Ligações

- [Wiki](/wiki) — 15 artigos sobre redes, Linux, Git e hardware.
- [Laboratórios](/laboratorios) — 11 exercícios com erro real e diagnóstico.
- [Recursos](/recursos) — 20 ferramentas com licença, limitações e alternativas.
- [Regulamento](/regulamento) e [Código de conduta](/codigo-de-conduta).
