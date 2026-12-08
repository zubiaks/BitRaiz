# Inventário

Contagens extraídas de `content/` e dos `lib/*.ts` correspondentes.

## Módulos ativos

| Módulo | Conteúdo | Categorias | Detalhe |
|---|---|---|---|
| **Wiki** | ver `npm run manifest` | git, hardware, linux, redes | ✅ |
| **Recursos** | ver `npm run manifest` | desenvolvimento, redes, sistemas-operativos, utilitarios, virtualizacao | ✅ |
| **Laboratórios** | ver `npm run manifest` | (0 publicados) | ✅ código |
| **Legal** | 4 páginas | — | estático |
| **Cookies** | banner + policy | — | ✅ |

## Módulos preparados

| Módulo | Rotas | Componentes | Conteúdo | Bloqueio |
|---|---|---|---|---|
| **Projetos** | ✅ placeholder | `EmptyState` | ⏳ 0 projetos | definição editorial |

## Infraestrutura

| Item | Estado |
|---|---|
| `scripts/generate-manifest.mjs` | ❌ |
| `scripts/check-docs.mjs` | ❌ |
| `scripts/check-images.mjs` | ❌ |
| `app/sitemap.ts` | ❌ |
| `app/robots.ts` | ❌ |
| `app/not-found.tsx` | ❌ |
| `app/error.tsx` | ❌ |
| Assets públicos | ❌ |
| Testes | ❌ |
| CI | ❌ |

## Convenções

- Codificação: UTF-8.
- Idioma: pt-PT.
- Frontmatter obrigatório por `.md` — validado em `lib/*.ts`.
- CSS Modules por módulo.
- Pré-commit: `npm run check:fast`.
