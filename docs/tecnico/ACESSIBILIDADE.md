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

Corre **depois** do `npm run build` (faz parte de `npm run check`) e lê o HTML
gerado em `.next/server/app/**/*.html`. Não precisa de browser.

### O que verifica

| Regra                                      | Como                                                |
| ------------------------------------------ | --------------------------------------------------- |
| `<html lang>` presente e `pt-PT`           | atributo lido do HTML                               |
| Um único `<main>` por página               | contagem                                            |
| Um `<h1>` por página                       | contagem                                            |
| Ligação "Saltar para o conteúdo principal" | existe e o `#id` de destino existe                  |
| Títulos sem saltos de nível                | `h2 → h4` falha, `h2 → h3` passa                    |
| `<img>` com `alt`                          | atributo presente (vazio é válido para decorativas) |
| Campos com rótulo                          | `<label>` a envolver, `for`/`id`, ou `aria-label`   |
| `role="dialog"`                            | tem `aria-modal` e nome acessível                   |

### O que não verifica

O contraste de cor, o tamanho dos alvos de toque, o comportamento real do foco e
a ordem de leitura de um leitor de ecrã não se medem no HTML estático. Para
esses, o script aceita `jsdom` (`npm i -D jsdom`) e corre então o **axe-core**
com as regras `wcag2a`, `wcag2aa`, `wcag21aa` e `wcag22aa` sobre as mesmas
páginas — cobre contraste, ARIA e estrutura de tabelas.

Enquanto o `jsdom` não estiver instalado, o script diz-no no arranque em vez de
fingir que passou.

---

## 2. O que já está garantido no código

| Requisito                      | Onde                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| Ligação de salto               | `app/layout.tsx` (`.skip-link`, alvo `#conteudo`)                                      |
| Foco visível só com teclado    | `app/globals.css` (`:focus-visible`; o anel de rato é suprimido)                       |
| `prefers-reduced-motion`       | `app/globals.css`, `app/page.module.css`, `CookieConsentBanner.module.css`             |
| Mensagens dinâmicas anunciadas | `role="status"` + `aria-live="polite"` nas três pesquisas e no banner                  |
| Banner de cookies como diálogo | `role="dialog"` + `aria-modal` + fecho com `Esc`                                       |
| Página 404 com `<main>` único  | `app/not-found.tsx` (envolve o conteúdo em `div` para não duplicar o `main` do layout) |
| Erro global com `lang` e tema  | `app/global-error.tsx`                                                                 |
| Sem `div` clicáveis            | navegação por `<a>` e `<button>` em todo o site                                        |
| Sem limites de tempo           | não há sessões nem temporizadores                                                      |

---

## 3. O que falta confirmar à mão

Estes itens não se fecham por código e estão por marcar no
`docs/planeamento/CHECKLIST-DE-LANCAMENTO.md`:

| Teste                         | Como fazer                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------- |
| Navegação por teclado         | `Tab` em cada página: ordem lógica, foco sempre visível, nada inalcançável        |
| Contraste                     | Automático nos dois temas (`lib/personal/contrast.test.ts`); axe confirma o resto |
| Zoom a 200%                   | `Ctrl` + `+` até 200%: nada desaparece nem fica cortado                           |
| 320 px de largura             | DevTools em 320 px: sem deslocamento horizontal                                   |
| Leitor de ecrã                | NVDA + Edge: título, salto, navegação, pesquisas                                  |
| Banner de cookies por teclado | `Tab` até ao banner, `Esc` fecha, o foco regressa                                 |
| Alto contraste do sistema     | modo de contraste do Windows/macOS — `prefers-contrast: more` em `app/temas.css`  |
| Cores forçadas do sistema     | modo de alto contraste do Windows — `forced-colors: active` em `app/temas.css`    |
| Comunicar barreiras           | falta uma página ou `mailto:` de contacto                                         |

---

## 4. Como corrigir o que o script encontra

O relatório dá a rota e o elemento:

```text
Estrutura:
  ✗ /wiki — 2 campo(s) sem rótulo (nem `<label>` a envolver, nem `for`/`id`, nem `aria-label`): q, categoria
```

Regras de correção, por ordem de preferência:

1. **`<label>` a envolver o campo** — é o que o site já faz; não precisa de `id`.
2. **`for`/`id`** — quando o rótulo não pode envolver o campo (tabelas, grelhas).
3. **`aria-label`** — só quando não há espaço para texto visível.

Nunca usar `aria-label` para repetir um texto que já está visível: o leitor de
ecrã passa a ler duas vezes.

Para títulos, o nível seguinte é sempre o correto: depois de `<h1>` vem `<h2>`,
mesmo que visualmente o salto pareça feio. Se a hierarquia visual exigir outra
coisa, ajusta-se o CSS, não a etiqueta.

---

## 5. Exceções conhecidas

- `/_global-error.html` é o fallback **embutido no Next**, usado só se o
  `app/global-error.tsx` rebentar. Não tem `lang` nem `<main>` porque não é
  nosso; o script ignora-o explicitamente.
- `/projetos` está como _placeholder_ com `noindex`; continua a cumprir as
  regras estruturais.

---

## Ver também

- `docs/planeamento/CHECKLIST-DE-LANCAMENTO.md` §6
- `scripts/check-a11y.mjs`
- `docs/BOAS-PRATICAS-DE-CODIGO.md`
