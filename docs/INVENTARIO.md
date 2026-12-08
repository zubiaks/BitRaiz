# Inventário

Contagens extraídas de `content/` e dos `lib/*.ts` correspondentes.
Atualizar quando um módulo passa de **preparado** para **ativo**.

## Módulos ativos

| Módulo | Conteúdo | Categorias | Página de detalhe |
|---|---|---|---|
| **Wiki** | 12 artigos | git (4), hardware (1), linux (3), redes (4) | ✅ |
| **Recursos** | 20 recursos| desenvolvimento (5), redes (4), sistemas-operativos (4), utilitarios (4), virtualizacao (3) | ✅ |
| **Legal** | 4 páginas | — | estático |
| **Cookies** | banner + policy | — | ✅ |

## Módulos preparados

Estrutura de código completa, **sem conteúdo**:

| Módulo | Rotas | Componentes | Conteúdo | Bloqueio |
|---|---|---|---|---|
| **Laboratórios** | ✅ listagem + detalhe | `LabSearch` | ⏳ 0 labs | primeiro laboratório revisto |
| **Projetos** | ✅ placeholder | — | ⏳ 0 projetos | definição editorial |

## Infraestrutura

| Item | Estado |
|---|---|
| CI (`npm run check` em GitHub Actions) | ❌ ausente |
| `scripts/check-docs.mjs` (versão sincronizada) | ❌ ausente |
| `app/sitemap.ts` | ❌ ausente |
| `app/robots.ts` | ❌ ausente |
| `app/not-found.tsx` | ❌ ausente |
| `app/error.tsx` | ❌ ausente |
| Favicon / Apple touch icon | ❌ referenciados mas ausentes em `public/` |
| OG image (`/og/camada-zero.png`) | ❌ referenciado mas ausente |
| Testes | ❌ zero |

## Convenções (não são conteúdo)

- Codificação: UTF-8.
- Idioma: pt-PT (ver `content/README.md`).
- Frontmatter obrigatório por ficheiro `.md` — validado em `lib/*.ts`.
- Estilo: CSS Modules por módulo.
- Pré-commit: `npm run check` (ver `CONTRIBUTING.md` para o que inclui).