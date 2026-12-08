# Roadmap

Versão atual: **0.5.2** (ver [ESTADO-ATUAL.md](./ESTADO-ATUAL.md)).
Última atualização: 2026-12-08.

## 0.5.2 — concluído

- `lib/loader-utils.ts`: `shouldIgnoreFile` e `matchesReference` partilhados
  pelos três loaders (fim da duplicação; `lib/resources.ts` passa a ignorar
  templates e ficheiros com `_`).
- Testes de frontmatter sobre `content/`: wiki, recursos e laboratórios
  (campos obrigatórios, datas, IDs, referências cruzadas, ciclos).
- Testes unitários de `matchesReference` (regressão `lab-1` → `lab-11`).
- `.github/workflows/ci.yml`: `npm ci` + `npm run check` em `main` e PRs.
- Total: 351 testes; build com 59 páginas SSG.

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

- Revisão editorial dos 11 laboratórios atuais (ver `ESTADO-ATUAL.md`)
- Publicar primeiro artigo revisto por pares

**Domínio próprio:**

- Apontar `camada-zero.pt` na Vercel e atualizar `NEXT_PUBLIC_SITE_URL`

**Futuro (0.6.0):**

- Autenticação e perfis de utilizador
- Fórum técnico

**Futuro (0.7.0+):**

- Espaços privados, mensagens, recompensas

## Histórico

- `0.5.2` — testes de frontmatter, CI e utilitários dos loaders
- `0.4.2` — relações automáticas + homepage dinâmica (fundido em 0.5.0)
- `0.4.1` — primeira versão de laboratórios (cresceu para 11)
- `0.4.0` — componentes UI + módulos preparados
- `0.3.1` — refatoração CSS Modules
