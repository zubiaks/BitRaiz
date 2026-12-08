# Inventário

Contagens extraídas de `content/` e dos `lib/*.ts` correspondentes.
Atualizar quando um módulo passa de **preparado** para **ativo**.

## Módulos ativos

| Módulo | Conteúdo | Categorias | Detalhe |
|---|---|---|---|
| **Wiki** | 15 artigos | git (5), hardware (1), linux (4), redes (5) | ✅ |
| **Recursos** | 20 recursos | desenvolvimento (5), redes (4), sistemas-operativos (4), utilitarios (4), virtualizacao (3) | ✅ |
| **Laboratórios** | 11 publicados | git (3), linux (5), redes (3) | ✅ |
| **Legal** | 4 páginas | — | estático |
| **Cookies** | banner + policy | — | ✅ |

## Módulos preparados

Estrutura de código completa, **sem conteúdo**:

| Módulo | Rotas | Componentes | Conteúdo | Bloqueio |
|---|---|---|---|---|
| **Projetos** | ✅ placeholder | `EmptyState` | 0 projetos | definição editorial |

## Infraestrutura

| Item | Estado |
|---|---|
| `scripts/generate-manifest.mjs` | ✅ |
| `scripts/check-docs.mjs` | ✅ |
| `scripts/check-images.mjs` | ✅ |
| `app/sitemap.ts` | ❌ |
| `app/robots.ts` | ❌ |
| `app/not-found.tsx` | ❌ |
| `app/error.tsx` | ❌ |
| `apple-touch-icon.png`, `manifest.webmanifest`, `og/camada-zero.png` | ❌ |
| Testes | ⚠️ vitest configurado, 0 testes |
| CI (GitHub Actions) | ❌ |

## Convenções

- Codificação: UTF-8 sem BOM.
- Idioma: pt-PT.
- Frontmatter obrigatório por `.md` — validado em `lib/*.ts`.
- CSS Modules por módulo.
- Pré-commit: `npm run check:fast` (ver `CONTRIBUTING.md`).