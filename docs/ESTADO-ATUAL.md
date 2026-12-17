# Estado Atual

**Versão:** ver [`package.json`](../package.json) → `version`
**Última atualização:** 2026-12-16
**Mantenedor atual:** Zubiaks
**Idioma de referência:** pt-PT

---

## Módulos

| Módulo              | Rota                         | Conteúdo / Estado funcional                                                                      | Estado              |
| ------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------ | ------------------- |
| Homepage            | `app/page.tsx`               | Entrada principal com dados reais e navegação por camadas                                        | ✅ operacional      |
| Wiki                | `app/wiki/`                  | 17 artigos revistos (git, hardware, linux, redes), com pesquisa                                  | ✅ ativo            |
| Recursos            | `app/recursos/`              | 22 recursos revistos (desenvolvimento, redes, sistemas-operativos, utilitarios, virtualizacao)   | ✅ ativo            |
| Laboratórios        | `app/laboratorios/`          | 13 laboratórios publicados e revistos (git, linux, redes), com pesquisa e percursos              | ✅ ativo            |
| Projetos            | `app/projetos/`              | 1 projeto publicado (plataforma)                                                                 | ✅ ativo            |
| Legal               | `app/*/page.tsx`             | 4 páginas legais na v1.3, com fonte única em `docs/legal/`                                       | ✅ operacional      |
| Cookies / Analytics | `app/layout.tsx`             | Consentimento granular; GA4 só carrega após consentimento                                        | ✅ operacional      |
| Contribuições       | `app/contribuir/`            | Formulário sem conta + mural de contribuições aceites; revisão humana, nada publica sem `Aceite` | ✅ ativo            |
| O meu espaço        | `app/meu-espaco/`            | Favoritos, histórico, coleções, preferências; exportar/importar JSON; ligação à conta            | ✅ ativo            |
| Entrar / Perfil     | `app/entrar/`, `app/perfil/` | OAuth GitHub com PKCE S256, sessões em tabela, eliminação de conta; sem chaves, diz indisponível | ✅ ativo (opcional) |
| Espaços fechados    | `app/espacos/`               | Anel 3: grupos fechados por convite, CRUD de materiais em Markdown, autorização no storage       | ✅ ativo (opcional) |

**Legenda**

- **ativo** — conteúdo público e pesquisável.
- **ativo (opcional)** — rota existe; funciona apenas quando as variáveis de ambiente da camada correspondente estão definidas. Sem elas, a rota diz que não está disponível e o resto da plataforma não muda.
- **estrutura preparada** — rotas e componentes existem, sem conteúdo publicado.
- **planeado** — sem código.

Contagens exatas de ficheiros: `npm run manifest` (e `npm run check:a11y` / `npm test` para totais de páginas e testes).

O que mudou em cada versão: [`CHANGELOG.md`](../CHANGELOG.md) e [`ROADMAP.md`](./ROADMAP.md). Este ficheiro diz
onde o projeto está; o `CHANGELOG` diz como aqui chegou.

## Infraestrutura

| Item                                                                                               | Estado                                                          |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Next.js App Router + TypeScript estrito                                                            | ✅                                                              |
| CSS Modules                                                                                        | ✅                                                              |
| Markdown + frontmatter YAML                                                                        | ✅                                                              |
| Pesquisa em wiki / recursos                                                                        | ✅                                                              |
| Pesquisa global (`lib/search.ts`)                                                                  | ✅                                                              |
| Metadata SEO por página (canonical, OG, Twitter)                                                   | ✅                                                              |
| JSON-LD (`Article`, `LearningResource`, `BreadcrumbList`, `SoftwareApplication`, `CollectionPage`) | ✅                                                              |
| ISR (`revalidate`) em rotas de listagem                                                            | ✅                                                              |
| `cache()` em loaders de detalhe                                                                    | ✅                                                              |
| Timezone-safe dates (`lib/date.ts`)                                                                | ✅                                                              |
| Acessibilidade (landmarks, `<ol>` breadcrumbs, listas de tags)                                     | ✅                                                              |
| `scripts/check-a11y.mjs`                                                                           | ✅ no `npm run check` — audita páginas estáticas do build       |
| `scripts/check-docs.mjs`                                                                           | ✅                                                              |
| `scripts/check-images.mjs`                                                                         | ✅                                                              |
| `scripts/generate-manifest.mjs`                                                                    | ✅                                                              |
| `scripts/gen-diagrams.mjs` + `scripts/generate-assets.mjs` (diagramas SVG → PNG e assets)          | ✅ `npm run diagrams` e `npm run assets`                        |
| `scripts/db-migrate.mjs`                                                                           | ✅ `npm run db:migrate` / `db:status`                           |
| `scripts/espaco.mjs` (gestão local de espaços e convites)                                          | ✅ `npm run espaco criar\|convidar\|listar`                     |
| `lib/loader-utils.ts` (regras de ficheiros e referências partilhadas)                              | ✅                                                              |
| `react-markdown` / `remark-gfm` em `deps`                                                          | ✅                                                              |
| `favicon.ico`                                                                                      | ✅                                                              |
| `lib/site.ts` — identidade (nome, sigla, chaves) num só sítio                                      | ✅                                                              |
| Temas claro / escuro / sistema (`app/temas.css`, `lib/personal/theme.ts`)                          | ✅                                                              |
| `prefers-contrast`, `forced-colors` e contraste medido por teste                                   | ✅                                                              |
| `scripts/check-futuro.mjs`                                                                         | ✅ no `check:fast`                                              |
| `scripts/revisao.mjs` (fila de revisão local)                                                      | ✅                                                              |
| `lib/community/` — contrato de armazenamento de contribuições                                      | ✅                                                              |
| `lib/db/` — camada SQL (`Dialect`), migrações `0001` a `0003`, motor em memória e Postgres         | ✅                                                              |
| `lib/auth/` — OAuth GitHub com PKCE S256 + `state`, sessões em tabela, apagar conta                | ✅                                                              |
| `lib/spaces/` — Anel 3, contrato, CRUD de materiais e implementação Postgres                       | ✅                                                              |
| `lib/personal/` — favoritos, histórico, coleções, preferências (browser) + `favourites-api.ts`     | ✅                                                              |
| `app/api/auth/`, `app/api/espacos/`, `app/api/favoritos/` — rotas API server-side                  | ✅                                                              |
| PostgreSQL — esquema, migrações e adaptadores                                                      | ✅ opcional — via `COMMUNITY_DATABASE_URL`                      |
| OAuth GitHub — PKCE S256 + `state`, sessões em tabela                                              | ✅ opcional — via chaves OAuth no servidor                      |
| Fontes: pilha do sistema (Inter / Space Grotesk se instaladas, sem webfont)                        | ✅ assumido — zero pedidos a fontes externas                    |
| Google Search Console: meta `google-site-verification` em `app/layout.tsx`                         | ✅ no ar — falta confirmar a propriedade na conta Google        |
| GA4: `NEXT_PUBLIC_GA_MEASUREMENT_ID` (código pronto, carrega só com consentimento)                 | ⏳ falta criar a propriedade GA4 e definir a variável na Vercel |
| `app/not-found.tsx` e `app/global-error.tsx`                                                       | ✅                                                              |
| `app/error.tsx`                                                                                    | ✅                                                              |
| `app/sitemap.ts`                                                                                   | ✅                                                              |
| `app/robots.ts`                                                                                    | ✅                                                              |
| `apple-touch-icon.png`, `manifest.webmanifest`, `og/bitraiz.png`                                   | ✅ gerados por `scripts/generate-assets.mjs`                    |
| Testes                                                                                             | ✅ `npm test` — contagem no output; nunca escrita à mão         |
| CI (GitHub Actions)                                                                                | ✅ `.github/workflows/ci.yml` — `npm run check`                 |

## Convenções

- Codificação: UTF-8 sem BOM, LF.
- Idioma: pt-PT.
- Frontmatter obrigatório por `.md` — validado em `lib/*.ts`.
- CSS Modules por módulo.
- Conteúdo separado da interface: `content/` nunca importado por `app/`.
- Pré-commit: `npm run check:fast`. CI: `npm run check`.

## Regras

1. Conteúdo separado da interface (`lib/*`).
2. CSS Modules por módulo.
3. Documentação atualizada na mesma PR que altera estado.
4. `npm run check:fast` antes de commit — valida versão entre `package.json`
   e `ROADMAP.md`.

## Próximo passo

Ver [`ROADMAP.md`](./ROADMAP.md) → secção "Próximo" e [`HANDOFF-v0.18.0.md`](./HANDOFF-v0.18.0.md) → secção "6. O que fazer a seguir".

## Ver também

- [`ROADMAP.md`](./ROADMAP.md) — trabalho concluído e planeado
- [`GUIA-ESTRUTURA-DE-PASTAS.md`](./GUIA-ESTRUTURA-DE-PASTAS.md) — onde cada pasta vive
- [`ARQUITETURA.md`](./ARQUITETURA.md) — princípios estruturais
- [`DECISOES-TECNICAS.md`](./DECISOES-TECNICAS.md) — decisões técnicas
- [`tecnico/BASE-DE-DADOS.md`](./tecnico/BASE-DE-DADOS.md) — esquema, migrações, adaptadores
- [`tecnico/CONTAS.md`](./tecnico/CONTAS.md) — OAuth GitHub, sessões, o que configurar
- [`tecnico/ESPACOS.md`](./tecnico/ESPACOS.md) — Anel 3, convites, materiais
- [`tecnico/VISAO-COMUNIDADE.md`](./tecnico/VISAO-COMUNIDADE.md) — plano da comunidade

---

**Fim do documento.**
