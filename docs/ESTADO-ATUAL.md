# Estado Atual

**Versão:** ver [`package.json`](../package.json) → `version`
**Última atualização:** 2026-12-09
**Mantenedor atual:** Zubiaks
**Idioma de referência:** pt-PT

---

## Módulos

| Módulo              | Rota                          | Conteúdo                                                                                                             | Estado             |
| ------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Homepage            | `app/page.tsx`                | —                                                                                                                    | ✅ operacional     |
| Wiki                | `app/wiki/`                   | 15 artigos (git: 5, hardware: 1, linux: 4, redes: 5), todos revistos                                                 | ✅ ativo           |
| Recursos            | `app/recursos/`               | 20 recursos (desenvolvimento: 5, redes: 4, sistemas-operativos: 4, utilitarios: 4, virtualizacao: 3), todos revistos | ✅ ativo           |
| Laboratórios        | `app/laboratorios/`           | 11 publicados (git: 3, linux: 5, redes: 3), todos revistos                                                           | ✅ ativo           |
| Projetos            | `app/projetos/`               | 1 publicado (plataforma)                                                                                             | ✅ ativo           |
| Legal               | `app/*/page.tsx`              | 4 páginas                                                                                                            | ✅ operacional     |
| Cookies / Analytics | `app/layout.tsx`              | —                                                                                                                    | ✅ operacional     |
| Contribuições       | `app/contribuir/`             | Formulário + mural; revisão humana, nada publica sem `Aceite`                                                        | ✅ ativo           |
| O meu espaço        | `app/meu-espaco/`             | Favoritos, histórico, preferências; exportar/importar JSON; ligação à conta                                          | ✅ ativo           |
| Entrar / Perfil     | `app/entrar/`, `app/perfil/`  | OAuth com GitHub; sem chaves OAuth, `/entrar` diz «não disponível»                                                   | ✅ ativo (opcional) |
| Espaços fechados    | `app/espacos/`                | Anel 3: grupos por convite, com materiais; invisíveis fora do grupo                                                  | ✅ ativo (opcional) |

**Legenda**

- **ativo** — conteúdo público e pesquisável.
- **ativo (opcional)** — rota existe; funciona apenas quando as variáveis de ambiente da camada correspondente estão definidas. Sem elas, a rota diz que não está disponível e o resto da plataforma não muda.
- **estrutura preparada** — rotas e componentes existem, sem conteúdo publicado.
- **planeado** — sem código.

Contagens exatas: `npm run manifest`.

O que mudou em cada versão: [`CHANGELOG.md`](../CHANGELOG.md). Este ficheiro diz
onde o projeto está; o CHANGELOG diz como aqui chegou. Contagens e números de
testes não se repetem aqui — vivem no `output` do `npm run check`.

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
| `scripts/check-a11y.mjs`                                                                           | ✅ no `npm run check` — audita o build                          |
| `scripts/check-docs.mjs`                                                                           | ✅                                                              |
| `scripts/check-images.mjs`                                                                         | ✅                                                              |
| `scripts/generate-manifest.mjs`                                                                    | ✅                                                              |
| `scripts/gen-diagrams.mjs` (8 diagramas SVG + PNG)                                                 | ✅                                                              |
| `scripts/db-migrate.mjs`                                                                           | ✅ `npm run db:migrate` / `db:status`                           |
| `scripts/espaco.mjs` (gestão local de espaços e convites)                                          | ✅                                                              |
| `lib/loader-utils.ts` (regras de ficheiros e referências partilhadas)                              | ✅                                                              |
| `react-markdown` / `remark-gfm` em `deps`                                                          | ✅                                                              |
| `favicon.ico`                                                                                      | ✅                                                              |
| `lib/site.ts` — identidade (nome, sigla, chaves) num só sítio                                      | ✅                                                              |
| Temas claro / escuro / sistema (`app/temas.css`, `lib/personal/theme.ts`)                          | ✅                                                              |
| `prefers-contrast`, `forced-colors` e contraste medido por teste                                   | ✅                                                              |
| `scripts/check-futuro.mjs`                                                                         | ✅ no `check:fast`                                              |
| `scripts/revisao.mjs` (fila de revisão local)                                                      | ✅                                                              |
| `lib/community/` — contrato de armazenamento de contribuições                                      | ✅                                                              |
| `lib/db/` — camada SQL (`Dialect`), migrações `0001` e `0002`, motor em memória                    | ✅                                                              |
| `lib/auth/` — OAuth GitHub com PKCE + `state`, sessões em tabela, apagar conta                     | ✅                                                              |
| `lib/spaces/` — Anel 3, contrato e implementação (ficheiro e Postgres)                             | ✅                                                              |
| `lib/personal/` — favoritos, histórico, preferências (browser) + `favourites-api.ts` (conta)      | ✅                                                              |
| `app/api/auth/`, `app/api/espacos/`, `app/api/favoritos/` — rotas API server-side                  | ✅                                                              |
| PostgreSQL — esquema, migrações e adaptadores                                                      | ✅ opcional — via `COMMUNITY_DATABASE_URL`                      |
| OAuth GitHub — PKCE + `state`, sessões em tabela                                                   | ✅ opcional — via chaves OAuth no servidor                      |
| Fontes: pilha do sistema (Inter / Space Grotesk se instaladas, sem webfont)                        | ✅ assumido — zero pedidos a fontes externas                    |
| Google Search Console: meta `google-site-verification` em `app/layout.tsx`                         | ✅ no ar — falta confirmar a propriedade na conta Google        |
| GA4: `NEXT_PUBLIC_GA_MEASUREMENT_ID` (código pronto, carrega só com consentimento)                 | ⏳ falta criar a propriedade GA4 e definir a variável na Vercel |
| `app/not-found.tsx`                                                                                | ✅                                                              |
| `app/error.tsx`                                                                                    | ✅                                                              |
| `app/sitemap.ts`                                                                                   | ✅                                                              |
| `app/robots.ts`                                                                                    | ✅                                                              |
| `apple-touch-icon.png`, `manifest.webmanifest`, `og/bitraiz.png`                                   | ✅ gerados por `scripts/generate-assets.mjs`                    |
| Testes                                                                                             | ✅ `npm test` — contagem no output; nunca escrita à mão         |
| CI (GitHub Actions)                                                                                | ✅ `.github/workflows/ci.yml` — `npm run check`                 |

## Convenções

- Codificação: UTF-8 sem BOM.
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

Ver [`ROADMAP.md`](./ROADMAP.md) → secção "Próximo".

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
