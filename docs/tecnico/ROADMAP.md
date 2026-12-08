# Roadmap

Versão atual: **0.5.0** (ver [PROJETO-CAMADA-ZERO.md](./PROJETO-CAMADA-ZERO.md)).
Última atualização: 2026-12-08.

## 0.5.1 — concluído (código)

- Módulo de laboratórios completo em código:
  - Página principal com pesquisa, filtros e percursos
  - Rota de detalhe com pré-requisitos e próximos passos
  - `makeMatcher` para referências
  - JSON-LD `LearningResource`

## 0.5.0 — concluído

- Homepage temática com dados reais
- Sistema global de tokens em `globals.css`
- SEO por página (canonical, OpenGraph, Twitter)
- JSON-LD (`Article`, `LearningResource`, `BreadcrumbList`, `SoftwareApplication`, `CollectionPage`)
- ISR (`revalidate`) em rotas de listagem
- `cache()` em loaders de detalhe
- Correção: `makeMatcher` (falsos positivos `lab-1` → `lab-11`)
- Correção: filtro de laboratórios publicados antes de resolver pré-requisitos
- Correção: `formatDate` timezone-safe
- Acessibilidade: landmarks, `<ol>` breadcrumbs, listas de tags/plataformas

## 0.4.x — concluído

- 0.4.1: Laboratórios (código) — conteúdo despublicado
- 0.4.0: Componentes UI base + CSS Modules
- 0.3.1: Refatoração CSS Modules

## Próximo

**Conteúdo editorial:**

- Publicar o primeiro laboratório (marcar `status: 'Publicado'`)
- Publicar primeiro artigo revisto por pares

**Infraestrutura (0.5.2):**

- `app/not-found.tsx`, `app/error.tsx`
- `app/sitemap.ts`, `app/robots.ts`
- `scripts/generate-manifest.mjs`
- `scripts/check-docs.mjs`
- `scripts/check-images.mjs`
- Assets públicos (`favicon.ico`, `apple-touch-icon.png`, `manifest.webmanifest`, `og/camada-zero.png`)
- `next/font/google` para Inter + Space Grotesk (ou remover claim de tipografia)

**Futuro (0.6.0):**

- Fórum técnico e perfis de utilizador
- Espaços privados

## Histórico

- `0.4.2` — relações automáticas + homepage dinâmica (fundido em 0.5.0)
- `0.4.1` — primeira versão de laboratórios (conteúdo revertido)
- `0.4.0` — componentes UI + módulos preparados
- `0.3.1` — refatoração CSS Modules
