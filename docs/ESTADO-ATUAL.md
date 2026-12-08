# Estado Atual

**Versão:** ver `package.json` — **não fixar aqui**
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

---

## Módulos

| Módulo | Rota | Estado |
|---|---|---|
| Homepage | `app/page.tsx` | ✅ operacional |
| Wiki | `app/wiki/` | ✅ operacional (15 artigos) |
| Recursos | `app/recursos/` | ✅ operacional (20 recursos) |
| Laboratórios | `app/laboratorios/` | ✅ operacional (11 publicados) |
| Projetos | `app/projetos/` | 🟡 estrutura preparada (placeholder) |
| Páginas legais | `app/*/page.tsx` | ✅ operacional |
| Cookies / Analytics | `app/layout.tsx` | ✅ operacional |

**Contagens de conteúdo:** ver `INVENTARIO.md` ou correr `npm run manifest`.

## Infraestrutura

| Item | Estado |
|---|---|
| Next.js App Router + TypeScript estrito | ✅ |
| CSS Modules | ✅ |
| Markdown + frontmatter YAML | ✅ |
| Pesquisa em wiki / recursos | ✅ |
| Metadata SEO por página | ✅ |
| JSON-LD | ✅ |
| ISR (`revalidate`) | ✅ |
| `cache()` em loaders | ✅ |
| Timezone-safe dates (`lib/date.ts`) | ✅ |
| Acessibilidade | ✅ |
| `scripts/check-docs.mjs` | ✅ |
| `scripts/check-images.mjs` | ✅ |
| `scripts/generate-manifest.mjs` | ✅ |
| **`next/font/google` (Inter + Space Grotesk)** | ⚠️ verificar |
| `react-markdown` / `remark-gfm` em `deps` | ✅ |
| `app/not-found.tsx` | ❌ a criar |
| `app/error.tsx` | ❌ a criar |
| `app/sitemap.ts` | ❌ a criar |
| `app/robots.ts` | ❌ a criar |
| `favicon.ico` | ✅ |
| `apple-touch-icon.png`, `manifest.webmanifest`, `og/camada-zero.png` | ❌ a criar |
| Testes | ⚠️ vitest configurado, 0 testes |
| CI (GitHub Actions) | ❌ ausente |

## Próximo passo

Ver `ROADMAP.md` → secção "Próximo".

---

**Fim do documento.**