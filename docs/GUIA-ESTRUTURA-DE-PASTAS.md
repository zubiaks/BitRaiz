# Guia de Estrutura de Pastas — BitRaiz

**Versão:** 2.1
**Responsável:** Zubiaks
**Última atualização:** 2026-12-11
**Versão estrutural do projeto:** 0.17.1

---

## 1. Visão Geral do Repositório

```text
BitRaiz/
├── app/                  # Rotas Next.js (App Router)
├── components/           # Componentes React por domínio
├── content/              # Conteúdo editorial (Markdown + frontmatter)
├── docs/                 # Documentação interna
├── lib/                  # Lógica de negócio
├── public/               # Assets públicos
├── scripts/              # Verificação, geração e ferramentas locais
├── tests/                # Testes transversais (frontmatter, links, content)
├── types/                # Tipos TypeScript partilhados
│
├── .env.example
├── .gitignore
├── .nvmrc
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
│
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── LICENSE-CODE.md
├── LICENSE-CONTENT.md
├── MANIFESTO-DE-FICHEIROS.txt
├── README.md
└── SECURITY.md
```

### Estado por módulo (v0.17.1)

| Módulo              | Estado                                               |
| ------------------- | ---------------------------------------------------- |
| Homepage            | ✅ Operacional                                       |
| Wiki                | ✅ Ativo (15 artigos, com pesquisa)                  |
| Recursos            | ✅ Ativo (20 recursos, com pesquisa)                 |
| Laboratórios        | ✅ Ativo (11 laboratórios, com pesquisa e percursos) |
| Projetos            | ✅ Ativo (1 publicado)                               |
| Políticas legais    | ✅ Operacional (fonte única em `docs/legal/`)        |
| Cookies / Analytics | ✅ Operacional (GA4 só com consentimento)            |
| Contribuições       | ✅ Ativo (formulário + mural, revisão humana)        |
| O meu espaço        | ✅ Ativo (estado pessoal no browser)                 |
| Entrar / Perfil     | ✅ Ativo (opcional — depende de OAuth+BD)            |
| Espaços fechados    | ✅ Ativo (opcional — Anel 3, depende de OAuth+BD)    |

**Legenda:**

- ✅ existe e operacional (algumas funcionalidades só com variáveis de ambiente configuradas)
- 🟡 estrutura preparada / a criar
- ⬜ previsto no roadmap

---

## 2. `app/` — Rotas da Aplicação

```text
app/
├── globals.css
├── temas.css                   (tema claro/escuro, contraste, forced-colors)
├── layout.tsx
├── page.tsx
│
├── api/                        (rotas API server-side)
│   ├── auth/
│   │   ├── github/route.ts     (inicia OAuth)
│   │   ├── callback/github/route.ts
│   │   ├── sair/route.ts       (termina sessão)
│   │   └── apagar/route.ts     (elimina conta)
│   ├── contribuicoes/
│   │   └── route.ts
│   ├── espacos/
│   │   ├── entrar/route.ts     (entrar por convite)
│   │   └── materiais/route.ts  (submeter material)
│   └── favoritos/
│       └── route.ts            (GET/POST/DELETE)
│
├── codigo-de-conduta/page.tsx
├── politica-de-cookies/page.tsx
├── politica-de-privacidade/page.tsx
├── regulamento/page.tsx
│
├── contribuir/
│   ├── page.tsx                (formulário)
│   └── mural/page.tsx          (contribuições aceites)
│
├── entrar/page.tsx             (OAuth GitHub)
├── perfil/page.tsx             (perfil da conta)
│
├── espacos/
│   ├── page.tsx                (lista de espaços)
│   ├── entrar/page.tsx         (entrar com convite)
│   └── [slug]/
│       ├── page.tsx
│       └── MaterialForm.tsx
│
├── meu-espaco/
│   ├── page.tsx
│   └── MeuEspacoClient.tsx
│
├── laboratorios/
│   ├── page.tsx
│   └── [...slug]/page.tsx      (SSG)
├── projetos/
│   ├── page.tsx
│   └── [...slug]/page.tsx
├── recursos/
│   ├── page.tsx
│   └── [...slug]/page.tsx      (SSG)
└── wiki/
    ├── page.tsx
    └── [...slug]/page.tsx      (SSG)
```

**Regras**

| ✅ Permitido                                | ❌ Proibido                           |
| ------------------------------------------- | ------------------------------------- |
| Páginas, layouts, `loading/error/not-found` | Conteúdo editorial                    |
| `metadata`, `generateMetadata`              | Acesso direto ao sistema de ficheiros |
| Importar `lib/` e `components/`             | Importar `content/` diretamente       |
| Rotas API em `app/api/`                     | Lógica de negócio (vive em `lib/`)    |

---

## 3. `components/` — Componentes Reutilizáveis

```text
components/
├── analytics/
│   ├── AnalyticsConsentProvider.tsx
│   └── GoogleAnalytics.tsx
│
├── community/
│   └── ContributionForm.tsx
│
├── cookies/
│   └── CookieConsentBanner.tsx
│
├── labs/
│   └── LabSearch.tsx
│
├── layout/
│   ├── SiteFooter.tsx
│   └── SiteHeader.tsx
│
├── legal/
│   └── LegalPage.tsx
│
├── personal/
│   ├── FavouriteButton.tsx
│   ├── PersonalProvider.tsx
│   └── ThemeToggle.tsx
│
├── resources/
│   └── ResourceSearch.tsx
│
└── wiki/
    ├── MarkdownContent.tsx
    └── WikiSearch.tsx
```

Cada componente tem um `.module.css` ao lado com o mesmo nome (omitido na árvore).

**Removidos em v0.17.0:** `components/ui/` (`Badge`, `Card`, `SectionHeader`, `StatCard`). Regra em `PRINCIPIOS.md` §1: sem uso após uma versão completa → remover.

---

## 4. `content/` — Conteúdo Editorial

```text
content/
├── README.md
├── contribuicoes.json          (registo em desenvolvimento — não é conteúdo editorial)
│
├── laboratorios/
│   ├── README.md
│   ├── _templates/
│   ├── git/
│   ├── linux/
│   └── redes/
│
├── projetos/
│   ├── README.md
│   ├── TEMPLATE-PROJETO.md.txt
│   └── plataforma/
│
├── recursos/
│   ├── README.md
│   ├── TEMPLATE-RECURSO.md.txt
│   ├── desenvolvimento/
│   ├── redes/
│   ├── sistemas-operativos/
│   ├── utilitarios/
│   └── virtualizacao/
│
└── wiki/
    ├── README.md
    ├── TEMPLATE-ARTIGO.md.txt
    ├── git/
    ├── hardware/
    ├── linux/
    └── redes/
```

**Categorias ativas:**

- Wiki: `git`, `hardware`, `linux`, `redes`.
- Recursos: `desenvolvimento`, `redes`, `sistemas-operativos`, `utilitarios`, `virtualizacao`.
- Laboratórios: `git`, `linux`, `redes`.
- Projetos: `plataforma`.

**Regras do conteúdo:**

- Frontmatter obrigatório em cada `.md` (ver §9.1).
- Nunca importar `content/` diretamente de `app/` — sempre via `lib/`.
- Ficheiros `_*` e `TEMPLATE-*` são ignorados pelos loaders.

---

## 5. `docs/` — Documentação Interna

```text
docs/
├── ARQUITETURA.md
├── BOAS-PRATICAS-DE-CODIGO.md
├── COMUNIDADE.md
├── DECISOES-TECNICAS.md
├── ESTADO-ATUAL.md
├── GUIA-ESTRUTURA-DE-PASTAS.md
├── GUIA-IMAGENS-E-DIAGRAMAS.md
├── PRINCIPIOS.md
├── ROADMAP.md
│
├── atualizacoes/               (nota por versão — histórico, não se reescreve)
├── legal/
│   ├── CODIGO-DE-CONDUTA.md
│   ├── POLITICA-DE-COOKIES.md
│   ├── POLITICA-DE-PRIVACIDADE.md
│   └── REGULAMENTO.md
├── planeamento/
│   └── CHECKLIST-DE-LANCAMENTO.md
└── tecnico/
    ├── ACESSIBILIDADE.md
    ├── ANALYTICS-SETUP.md
    ├── BASE-DE-DADOS.md
    ├── CONTAS.md
    ├── DECISOES-ARQUITETURA.md
    ├── ESPACOS.md
    ├── GUIA-GA4-E-SEARCH-CONSOLE.md
    ├── VERSOES-TECNICAS.md
    └── VISAO-COMUNIDADE.md
```

**Regra:** documentos oficiais em `docs/` têm cabeçalho com versão, data e responsável. `scripts/check-docs.mjs` falha se detetar número fixo no lugar da referência a `package.json`.

**Nota:** `docs/legal/*.md` é a **fonte única** dos documentos legais. As rotas `app/<nome>/page.tsx` importam esse Markdown — não duplicam o texto em JSX.

---

## 6. `lib/` — Lógica de Negócio

```text
lib/
├── README.md
│
├── auth/                       (OAuth GitHub, sessões)
│   ├── github.ts
│   ├── index.ts
│   ├── store.ts
│   ├── tokens.ts
│   ├── types.ts
│   └── stores/
│       ├── postgres-account.ts
│       ├── postgres-favourites.ts
│       └── postgres-store.ts
│
├── community/                  (contribuições)
│   ├── index.ts
│   ├── store.ts
│   └── stores/
│       ├── file-store.ts
│       └── postgres-store.ts
│
├── db/                         (camada SQL)
│   ├── dialect.ts
│   ├── memory.ts
│   ├── migrate.ts
│   ├── migrations.ts
│   └── postgres.ts
│
├── personal/                   (estado do browser + favoritos da conta)
│   ├── favourites-api.ts
│   ├── store.ts
│   ├── theme.ts
│   ├── types.ts
│   └── *.test.ts
│
├── spaces/                     (Anel 3: grupos fechados)
│   ├── index.ts
│   ├── store.ts
│   ├── types.ts
│   └── stores/
│       └── postgres-spaces.ts
│
├── contributions.ts            (tipos e validação)
├── cookieConsent.ts
├── date.ts
├── labs.ts                     (loader)
├── legal.ts                    (loader)
├── loader-utils.ts             (regras partilhadas)
├── projects.ts                 (loader)
├── resources.ts                (loader)
├── search.ts                   (pesquisa global)
├── site-url.ts
├── site.ts                     (identidade: nome, sigla, chaves)
└── wiki.ts                     (loader)
```

| ✅ Permitido             | ❌ Proibido                                         |
| ------------------------ | --------------------------------------------------- |
| Carregar conteúdo        | JSX                                                 |
| Validar frontmatter      | Componentes visuais                                 |
| Resolver relações por ID | Dependências de `components/`                       |
| Lógica de autenticação   | Acesso direto a `process.env` sem passar por `lib/` |

**Regra:** `lib/*` não importa de `app/` nem de `components/`. É o sentido único de dependência.

---

## 7. `public/` — Ficheiros Públicos

```text
public/
├── README.md
├── favicon.ico
├── apple-touch-icon.png
├── apple-touch-icon.svg
├── icon-192.png
├── icon-512.png
├── manifest.webmanifest
├── og/
│   ├── bitraiz.png             (1200×630, cartão de partilha)
│   └── bitraiz.svg
└── assets/
    ├── wiki/
    │   ├── git/
    │   ├── hardware/
    │   ├── linux/
    │   └── redes/
    └── laboratorios/
        └── git/
```

**Regra crítica:** imagens vivem em `public/assets/<domínio>/<categoria>/`, **nunca** em `public/<domínio>/`. O prefixo `/assets/` evita colisão de namespace com as rotas `app/wiki/`, `app/recursos/`, etc.

**Categorias preparadas (sem conteúdo):**

- `assets/wiki/{seguranca, programacao, virtualizacao}/`
- `assets/recursos/{desenvolvimento, redes, sistemas-operativos, utilitarios, virtualizacao, linux, seguranca}/`
- `assets/laboratorios/{hardware, seguranca, virtualizacao}/`
- `assets/projetos/{pessoais, comunitarios, demonstracao}/`

Ver [`GUIA-IMAGENS-E-DIAGRAMAS.md`](./GUIA-IMAGENS-E-DIAGRAMAS.md) para regras de dimensão, alt, CLS.

---

## 8. `types/` — Tipos TypeScript Partilhados

**Estado:** vazio. Os tipos vivem em `lib/*.ts` (`WikiArticle`, `Resource`, `Lab`, `Project`). Ver [`types/README.md`](../types/README.md).

Este diretório só é ativado quando **dois ou mais módulos** precisarem de um tipo comum que não caiba em `lib/`. Enquanto isso, criar ficheiros aqui viola a regra do `types/README.md` — não se antecipa a necessidade.

**Regra:** tipos derivados de dados (`typeof`, `z.infer`) em vez de reescritos à mão, sempre que possível (ver `PRINCIPIOS.md` §1).

---

## 9. Convenções Obrigatórias

### 9.1 Frontmatter

```yaml
---
id:
title:
description:
category:
difficulty:
tags:
publishedAt:
updatedAt:
---
```

Laboratórios acrescentam: `estimatedTime`, `status`, `featured`, `related*`, `prerequisites[]`, `nextLab[]`.
Projetos acrescentam: `status`, `stack`, `repository`, `website`, `license`, `related*`.

### 9.2 Codificação

UTF-8 · LF · Sem BOM.

### 9.3 Idioma

Português Europeu (pt-PT).

### 9.4 CSS

```text
globals.css        → estilos universais e tokens
temas.css          → blocos de tema (claro, escuro, preferências)
Nome.module.css    → estilos por componente/módulo
```

### 9.5 Cabeçalho Obrigatório

```ts
/**
 * BitRaiz
 *
 * Responsabilidade:
 * Dependências:
 * Utilizado por:
 */
```

### 9.6 Nunca no Git

```text
node_modules/
.next/
.env
.env.local
*.log
estrutura.txt
SHA256SUMS.txt
*.swp, *.swo, *~ (swap de editor)
```

### 9.7 Antes de Commit

```bash
npm run check:fast    # pré-commit (Husky + lint-staged)
npm run check         # antes de push (CI)
```

---

## 10. Regra de Evolução

Sempre que for criado um **novo módulo**, **nova rota** ou **nova funcionalidade**:

```text
docs/ESTADO-ATUAL.md
docs/ROADMAP.md
docs/DECISOES-TECNICAS.md
docs/tecnico/DECISOES-ARQUITETURA.md   (nova ADR, se for decisão estrutural)
docs/atualizacoes/<versao>.md
```

**Sem exceções.**

Documentos legais (`docs/legal/*.md`) só se tocam quando a funcionalidade muda regras, direitos ou obrigações — e nesse caso sobem de versão com nota de alteração.

---

## 11. Resumo Visual

```text
Conteúdo (content/)  ──referencia──▶  Imagem (public/assets/)
        │                                    │
        └──carregado por──▶ lib/ ◀──validado──┘
                              │
                              ▼
                          app/ + components/
```

| Domínio      | Conteúdo                | Imagens                       | Lógica             | Componentes             |
| ------------ | ----------------------- | ----------------------------- | ------------------ | ----------------------- |
| Wiki         | `content/wiki/`         | `public/assets/wiki/`         | `lib/wiki.ts`      | `components/wiki/`      |
| Recursos     | `content/recursos/`     | `public/assets/recursos/`     | `lib/resources.ts` | `components/resources/` |
| Laboratórios | `content/laboratorios/` | `public/assets/laboratorios/` | `lib/labs.ts`      | `components/labs/`      |
| Projetos     | `content/projetos/`     | `public/assets/projetos/`     | `lib/projects.ts`  | —                       |

**Legenda:**

- ✅ Existe e operacional
- 🟡 Estrutura preparada / a criar
- ⬜ Previsto no roadmap

---

**Fim do documento.**
