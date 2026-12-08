# Mapa do Projeto

> Onde cada coisa vive. Para *contagens* atuais, ver
> [`INVENTARIO.md`](./INVENTARIO.md). Para *listagem de ficheiros*, ver
> [`MANIFESTO-DE-FICHEIROS.txt`](./MANIFESTO-DE-FICHEIROS.txt).

## Rotas (`app/`)

| Caminho | Tipo | Fonte de dados |
|---|---|---|
| `page.tsx` | home | `lib/wiki` + `lib/resources` + `lib/labs` |
| `wiki/page.tsx` | listagem | `lib/wiki` |
| `wiki/[...slug]/page.tsx` | detalhe | `lib/wiki` |
| `recursos/page.tsx` | listagem | `lib/resources` |
| `recursos/[...slug]/page.tsx` | detalhe | `lib/resources` |
| `laboratorios/page.tsx` | listagem | `lib/labs` |
| `laboratorios/[...slug]/page.tsx` | detalhe | `lib/labs` + `lib/wiki` + `lib/resources` |
| `projetos/page.tsx` | placeholder | — |
| `codigo-de-conduta/`, `politica-de-cookies/`, `politica-de-privacidade/`, `regulamento/` | estático | texto inline |
| `layout.tsx`, `globals.css` | shell global | — |

## Componentes (`components/`)

| Pasta | Responsabilidade | Exemplo |
|---|---|---|
| `layout/` | Navegação global fixa | `SiteHeader`, `SiteFooter` |
| `wiki/` | Renderização + pesquisa do domínio Wiki | `WikiSearch`, `MarkdownContent` |
| `resources/` | Renderização + pesquisa do domínio Recursos | `ResourceSearch` |
| `labs/` | Renderização + pesquisa do domínio Laboratórios | `LabSearch` |
| `analytics/` | Analytics com consentimento | `AnalyticsConsentProvider` |
| `cookies/` | Banner + policy UI | `CookieConsentBanner` |
| `ui/` | Peças genéricas sem lógica de domínio | `EmptyState` |

**Regra de colocação:** se um componente importa um tipo de `lib/wiki`, `lib/resources` ou `lib/labs`, pertence ao domínio correspondente. Se não importa nenhum, pertence a `ui/`.

## Conteúdo (`content/`)

Um diretório por módulo, cada um com `README.md` a documentar o frontmatter obrigatório:
content/
├── wiki/ (git, hardware, linux, redes)
├── recursos/ (desenvolvimento, redes, sistemas-operativos, utilitarios, virtualizacao)
├── laboratorios/ (vazio — ver INVENTARIO)
└── projetos/ (vazio — ver INVENTARIO)


## Carregamento (`lib/`)

- `wiki.ts` — lê `content/wiki/**/*.md`, expõe `getWikiArticles` / `getWikiArticle`
- `resources.ts` — lê `content/recursos/**/*.md`, expõe `getResources` / `getResource`
- `labs.ts` — lê `content/laboratorios/**/*.md`, expõe `getLabs` / `getLab`
- `cookieConsent.ts` — persistência do consentimento (localStorage + cookie)

Nenhuma rota lê `content/` diretamente. Nenhum componente importa de `content/`.

## Tipos (`types/`)

Tipos partilhados entre `lib/` e `components/`. Atualmente só tem `README.md` — os tipos vivem nos respetivos `lib/*.ts`. Consolidar quando um terceiro módulo precisar de um tipo comum.

## Documentação (`docs/`)

| Subpasta | Conteúdo |
|---|---|
| `atualizacoes/` | Notas de release (`0.4.0`, `0.4.1`, refactor CSS) |
| `forum/` | Código de conduta + regulamento do fórum (futuro) |
| `legal/` | Versões Markdown das páginas legais |
| `planeamento/` | `CHECKLIST-DE-LANCAMENTO.md` |
| `tecnico/` | Setup técnico, cookies, versões |

## Ativos públicos (`public/`)

Imagens, ícones, manifest, OG image. **Estado atual:** vazio exceto `README.md`.  
**Necessário antes do lançamento:** `favicon.ico`, `apple-touch-icon.png`,
`manifest.webmanifest`, `og/camada-zero.png` (referenciados em `layout.tsx`).