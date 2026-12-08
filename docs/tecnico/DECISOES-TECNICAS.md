# Decisões Técnicas

**Versão:** 2.0
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

---

## 1. Stack

1. **Next.js App Router** com **TypeScript estrito**.
2. **Markdown** com **frontmatter YAML** como fonte editorial única.
3. **`react-markdown`** + **`remark-gfm`** para renderização — nunca parser
   próprio. Renderiza para React (não `dangerouslySetInnerHTML`), eliminando XSS.
4. **CSS Modules** por página/componente; `globals.css` só universal.

## 2. Estrutura

5. `content/` nunca é importado por `app/`.
6. Acesso a conteúdo apenas via `lib/`.
7. `components/ui/` não conhece domínios.
8. Rotas dinâmicas via `[...slug]` com `generateStaticParams`.
9. **Loaders deduplicados**: `cache()` do React em `getWikiArticle`, `getResource`, `getLab`.

## 3. Conteúdo

10. Português Europeu (pt-PT).
11. UTF-8, LF, sem BOM.
12. **Referências por `id`** — matcher aceita `id` completo, `slug` completo,
    último segmento do `slug`, ou `id` sem prefixo. **Não usar `endsWith`**
    (falsos positivos `lab-1` → `lab-11`).
13. Imagens em `public/assets/<domínio>/<categoria>/`. Prefixo `/assets/`
    evita colisão com `app/wiki/`. **Dimensões obrigatórias** (ver §6).

## 4. Qualidade

14. Funcionalidades incompletas: placeholder + `robots: noindex`.
15. Documentação acompanha o código.
16. `npm run check:fast` antes de commit (~5s), `npm run check` em CI (~90s).

## 5. Segurança

17. Analytics (GA4) só após consentimento.
18. `target="_blank"` sempre com `rel="noopener noreferrer"`.
19. URLs externas validadas como `http:`/`https:` antes de entrar em `href`.
20. Segredos nunca no Git.

## 6. Imagens em Markdown

**Decisão:** `<img>` nativo com `loading="lazy"`, `decoding="async"`,
**`width` e `height` obrigatórios**.

**Porquê:** `next/image` exigiria dimensões por imagem. O problema real da
ausência de dimensões é **CLS**, não LCP — `lazy`/`async` não previnem CLS.

**Regra ativa:**

- Referências Markdown devem incluir `{width="..." height="..."}`.
- `scripts/check-images.mjs` falha se faltarem.
- CSS fallback em `MarkdownContent.module.css`:
  ```css
  .content img { aspect-ratio: 16 / 9; max-width: 100%; height: auto; }
