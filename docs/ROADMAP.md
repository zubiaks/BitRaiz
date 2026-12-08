# Roadmap

Versão atual: **0.5.0** (ver [PROJETO-CAMADA-ZERO.md](./PROJETO-CAMADA-ZERO.md)).
Última atualização: 2026-12-08.

## 0.5.1 — concluído

- Módulo de laboratórios completo:
  - Página principal com pesquisa, filtros e percursos
  - Rota de detalhe com pré-requisitos e próximos passos
  - `makeMatcher` para referências
  - JSON-LD `LearningResource`
- 11 laboratórios publicados (git: 3, linux: 5, redes: 3)

## 0.5.0 — concluído

- Homepage temática com dados reais
- Sistema global de tokens em `globals.css`
- SEO por página (canonical, OpenGraph, Twitter)
- JSON-LD (`Article`, `LearningResource`, `BreadcrumbList`, `SoftwareApplication`, `CollectionPage`)
- ISR (`revalidate`) em rotas de listagem
- `cache()` em loaders de detalhe
- Correção: `makeMatcher` (falsos positivos `lab-1` → `lab-11`)
- Correção: filtro de laboratórios publicados antes de resolver pré-requisitos
- Correção: `formatDate` timezone-safe (centralizado em `lib/date.ts`)
- Acessibilidade: landmarks, `<ol>` breadcrumbs, listas de tags/plataformas

## 0.4.x — concluído

- 0.4.1: Laboratórios (código) — conteúdo cresceu para 11
- 0.4.0: Componentes UI base (5) + CSS Modules
- 0.3.1: Refatoração CSS Modules

## Próximo

**Conteúdo editorial:**

- Revisão editorial dos 11 laboratórios atuais (ver `INVENTARIO.md`)
- Publicar primeiro artigo revisto por pares

**Infraestrutura (0.5.2):**

- `app/not-found.tsx`, `app/error.tsx`
- `app/sitemap.ts`, `app/robots.ts`
- Assets públicos (`apple-touch-icon.png`, `manifest.webmanifest`, `og/camada-zero.png`)
- `next/font/google` para Inter + Space Grotesk (ou remover claim de tipografia)
- 3 testes mínimos: `lib/wiki`, `lib/resources`, `lib/labs` (frontmatter válido)
- `.github/workflows/ci.yml` a correr `npm run check`

**Futuro (0.6.0):**

- Autenticação e perfis de utilizador
- Fórum técnico

**Futuro (0.7.0+):**

- Espaços privados, mensagens, recompensas

## Histórico

- `0.4.2` — relações automáticas + homepage dinâmica (fundido em 0.5.0)
- `0.4.1` — primeira versão de laboratórios (cresceu para 11)
- `0.4.0` — componentes UI + módulos preparados
- `0.3.1` — refatoração CSS Modules