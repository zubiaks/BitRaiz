# Mapa do Projeto

> Onde cada coisa vive. Para contagens, ver [`INVENTARIO.md`](./INVENTARIO.md).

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

## Componentes (`components/`)

| Pasta | Responsabilidade | Exemplo |
|---|---|---|
| `layout/` | Navegação global | `SiteHeader`, `SiteFooter` |
| `wiki/` | Domínio Wiki | `WikiSearch`, `MarkdownContent` |
| `resources/` | Domínio Recursos | `ResourceSearch` |
| `labs/` | Domínio Laboratórios | `LabSearch` |
| `analytics/` | Consentimento | `AnalyticsConsentProvider` |
| `cookies/` | Banner | `CookieConsentBanner` |
| `ui/` | Genérico | `EmptyState` |

**Regra:** se importa tipos de `lib/<domínio>`, pertence ao domínio; caso contrário, `ui/`.

## Conteúdo (`content/`)

- `wiki/` — git, hardware, linux, redes
- `recursos/` — desenvolvimento, redes, sistemas-operativos, utilitarios, virtualizacao
- `laboratorios/` — pasta existe, 0 publicados
- `projetos/` — pasta existe, 0 publicados

## Carregamento (`lib/`)

- `wiki.ts` — `getWikiArticles` / `getWikiArticle`
- `resources.ts` — `getResources` / `getResource`
- `labs.ts` — `getLabs` / `getLab`
- `cookieConsent.ts`

Nenhuma rota lê `content/` diretamente.

## Assets (`public/`)

Vazio exceto `README.md`. A criar: `favicon.ico`, `apple-touch-icon.png`,
`manifest.webmanifest`, `og/camada-zero.png`. Ver `GUIA-IMAGENS-E-DIAGRAMAS.md`.
