# Estado Atual

**Versão:** ver `package.json` — **não fixar aqui**
**Última atualização:** 2026-12-08
**Responsável:** Zubiaks

---

## Módulos

| Módulo | Rota | Estado |
|---|---|---|
| Homepage | `app/page.tsx` | ✅ operacional |
| Wiki | `app/wiki/` | ✅ operacional |
| Recursos | `app/recursos/` | ✅ operacional |
| Laboratórios | `app/laboratorios/` | ✅ código completo · ⏳ 0 publicados |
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
| Timezone-safe dates | ✅ |
| Acessibilidade | ✅ |
| **`next/font/google` (Inter + Space Grotesk)** | ⚠️ **verificar** |
| `react-markdown` / `remark-gfm` em `deps` | ❌ a adicionar |
| `scripts/generate-manifest.mjs` | ❌ a criar |
| `scripts/check-docs.mjs` | ❌ a criar |
| `scripts/check-images.mjs` | ❌ a criar |
| `app/not-found.tsx` | ❌ a criar |
| `app/error.tsx` | ❌ a criar |
| `app/sitemap.ts` | ❌ a criar |
| `app/robots.ts` | ❌ a criar |
| Assets públicos | ❌ referenciados mas ausentes |
| Testes | ❌ zero |
| CI (GitHub Actions) | ❌ ausente |

## Próximo passo

Ver `ROADMAP.md` → secção "Próximo".

---

**Fim do documento.**
