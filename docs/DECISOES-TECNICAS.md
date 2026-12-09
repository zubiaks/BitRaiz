### `DECISOES-TECNICAS.md` — revised

````md
# Decisões Técnicas

**Versão:** 2.0
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

---

## 1. Stack

1. **Next.js App Router** com **TypeScript estrito**.
2. **Markdown** com **frontmatter YAML** como fonte editorial única.
3. **`react-markdown`** + **`remark-gfm`** para renderização — nunca um
   parser próprio. Renderiza para elementos React (não `dangerouslySetInnerHTML`),
   eliminando superfície XSS.
4. **CSS Modules** por página/componente; `globals.css` apenas para estilos universais.

## 2. Estrutura

5. Conteúdo separado da interface: `content/` nunca é importado diretamente por `app/`.
6. Acesso a conteúdo apenas via `lib/`.
7. Componentes de `components/ui/` não conhecem domínios.
8. Rotas dinâmicas via `[...slug]` com `generateStaticParams`.
9. **Loaders deduplicados**: `cache()` do React envolve `getWikiArticle`, `getResource`,
   `getLab` — evita dupla leitura entre `generateMetadata` e o componente da página.

## 3. Conteúdo

10. Português Europeu (pt-PT).
11. UTF-8, LF, sem BOM.
12. **Referências por `id`** (`article-*`, `resource-*`, `lab-*`, `project-*`).
    Código de matching aceita quatro formas (ver `lib/relationships.ts` quando existir):
    - `id` completo (`lab-abc123`)
    - caminho de `slug` completo (`linux/lab-001-vm`)
    - último segmento do `slug` (`lab-001-vm`)
    - `id` sem prefixo (`abc123`)
      **Não usar** `endsWith` — causa falsos positivos (`lab-1` → `lab-11`).
13. Imagens em `public/assets/<domínio>/<categoria>/`.
    Prefixo `/assets/` evita colisão de namespace com `app/wiki/`, `app/recursos/`.
    **Dimensões obrigatórias na referência Markdown** (ver §6).

## 4. Qualidade

14. Funcionalidades incompletas **identificadas** (placeholder + `robots: noindex`),
    nunca simuladas (sem fingir que há conteúdo).
15. Documentação mestre acompanha o código.
16. `npm run check:fast` antes de commit (~5s), `npm run check` em CI (~90s).

## 5. Segurança e privacidade

17. Analytics (GA4) só carrega após consentimento expresso.
18. `target="_blank"` em links externos sempre com `rel="noopener noreferrer"`.
19. URLs externas validadas como `http:`/`https:` antes de entrar em `href` —
    nunca aceitar `javascript:` ou `data:`.
20. Espaços privados invisíveis por defeito.
21. Validação de permissões no servidor e na base de dados (quando existir).
22. Segredos nunca entram no Git.

## 6. Imagens em Markdown

**Decisão:** imagens em Markdown usam `<img>` nativo com `loading="lazy"`
e `decoding="async"`, **com `width` e `height` obrigatórios**.

**Contexto:** `next/image` exigiria `width`/`height` por imagem.
O problema real da ausência de dimensões é **CLS** (Cumulative Layout Shift) —
não LCP. `loading="lazy"` e `decoding="async"` **não** previnem CLS.

**Regra ativa:**

- Toda a referência Markdown **deve** incluir `{width="..." height="..."}`.
- `scripts/check-images.mjs` falha se uma imagem não tiver dimensões.
- CSS de fallback em `MarkdownContent.module.css`:
  ```css
  .content img {
    aspect-ratio: 16 / 9;
    max-width: 100%;
    height: auto;
  }
  ```
````
