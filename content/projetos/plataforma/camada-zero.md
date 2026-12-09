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

## A ideia

Uma plataforma que trata o leitor como alguém que quer **compreender**, não
decorar. Três módulos, cada um com um papel:

| Módulo       | Responde a                                                   |
| ------------ | ------------------------------------------------------------ |
| Wiki         | «Como é que isto funciona, e porquê?»                        |
| Laboratórios | «Como é que eu faço isto, e o que é que acontece se falhar?» |
| Recursos     | «Que ferramenta uso, e o que é que me vai custar?»           |

Cada artigo tem uma secção **Fonte** e cada laboratório tem **Fontes**. Não é
formalismo: é a diferença entre uma explicação e uma opinião.

## Decisões técnicas

**Estático, sem base de dados.** Todo o conteúdo é Markdown com frontmatter e é
compilado em tempo de build. Não há contas, não há base de dados, não há dados
pessoais guardados. Uma página que não pode correr código de utilizador não
pode ser atacada por ele.

**Português europeu de referência.** Termos técnicos em inglês quando são os
usados na prática (`commit`, `switch`, `kernel`), mas a explicação é em pt-PT —
não em «brasileiro com sotaque».

**Acessibilidade verificável.** `npm run check:a11y` analisa as 57 páginas do
build: `lang`, `<main>` único, `<h1>`, ligação de salto, níveis de título,
`alt`, rótulos de formulário. Corre dentro de `npm run check`, junto com lint,
tipos, testes e build. O que não é verificado automaticamente está listado em
`docs/tecnico/ACESSIBILIDADE.md`.

**Imagens com regras.** Toda a imagem tem `alt`, é renderizada como linha
isolada e transformada em `<figure>` com legenda. O peso máximo é 500 KB por
ficheiro e 2 MB por artigo, validado por `check:images`. Os diagramas técnicos
são gerados por código (`npm run diagrams`), não desenhados à mão — o que os
torna reprodutíveis e fáceis de corrigir.

## Estado atual

| Área            | Estado                                       |
| --------------- | -------------------------------------------- |
| Wiki            | 15 artigos revistos, com 8 diagramas gerados |
| Laboratórios    | 11 publicados, todos revistos                |
| Recursos        | 20 revistos                                  |
| Acessibilidade  | 57 páginas auditadas, 0 problemas            |
| Testes          | 364, a correr em CI a cada commit            |
| Domínio próprio | Pendente — ainda em `.vercel.app`            |

## O que ainda não está feito

- Domínio próprio: `camada-zero.pt` não está registado.
- Analytics: o código do GA4 está pronto e testado, mas a propriedade ainda não
  está ativa em produção.
- Módulo de projetos: é esta página que estás a ler.
- Contacto: falta um endereço de correio para o formulário de acessibilidade.

## Ligações

- [Wiki](/wiki) — 15 artigos sobre redes, Linux, Git e hardware.
- [Laboratórios](/laboratorios) — 11 exercícios com erro real e diagnóstico.
- [Recursos](/recursos) — 20 ferramentas com licença, limitações e alternativas.
- [Regulamento](/regulamento) e [Código de conduta](/codigo-de-conduta).
