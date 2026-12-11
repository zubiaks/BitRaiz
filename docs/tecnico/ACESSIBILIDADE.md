# Acessibilidade — estado e método

**Versão:** 1.1
**Última atualização:** 2026-12-11
**Objetivo de conformidade:** **WCAG 2.2, nível AA**

---

## Porque este documento existe

A acessibilidade é a única área do projeto onde "parece bem" não é verificável
por inspeção visual: um `main` a mais, um `<h3>` depois de um `<h1>` ou um campo
sem rótulo não se vê no ecrã e quebra a navegação por leitor de ecrã.

Por isso há duas coisas separadas:

1. **O que o código garante** — verificado automaticamente em cada `npm run check`.
2. **O que só um humano confirma** — teclado, leitor de ecrã, contraste real,
   zoom a 200%.

Este documento regista as duas, para não se confundir "o CI passa" com "está
acessível".

---

## 1. Verificação automática

```bash
npm run check:a11y          # todas as páginas do build
npm run check:a11y -- --only /wiki
npm run check:a11y -- --json
```
