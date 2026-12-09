# Guia de Estrutura de Pastas — Camada Zero

**Versão:** 1.4
**Responsável:** Zubiaks
**Última atualização:** 2026-12-05
**Versão estrutural do projeto:** 0.4.1

---

## 1. Visão Geral do Repositório

```text
Camada-Zero/
├── app/                  # Rotas Next.js (App Router)
├── components/           # Componentes React
├── content/              # Conteúdo editorial (Markdown + frontmatter)
├── docs/                 # Documentação interna
├── lib/                  # Lógica de negócio
├── public/               # Assets públicos
├── types/                # Tipos TypeScript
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
├── LEIA-ME.md
├── LEIA-ME-ATUALIZACAO.md
├── README.md
├── README-ATUALIZACAO.md
└── SECURITY.md
```

### Estado por módulo (v0.4.1)

| Módulo              | Estado                              |
| ------------------- | ----------------------------------- |
| Homepage            | ✅ Operacional                      |
| Wiki                | ✅ Operacional (13 artigos SSG)     |
| Recursos            | ✅ Operacional (20 recursos SSG)    |
| Laboratórios        | ✅ Operacional (5 laboratórios SSG) |
| Políticas legais    | ✅ Operacional                      |
| Cookies / Analytics | ✅ Operacional                      |
| CSS Modules         | ✅ Concluído (v0.3.1)               |
| Componentes UI      | ✅ v0.4.0                           |
| Projetos            | 🟡 Estrutura preparada              |
| Espaços privados    | ⬜ Previsto                         |
| Comunidade / Fórum  | ⬜ Previsto                         |

---

## 2. `app/` — Rotas da Aplicação

**Estado atual:**

```text
app/
├── globals.css
├── layout.tsx
├── page.tsx
│
├── codigo-de-conduta/page.tsx
├── politica-de-cookies/page.tsx
├── politica-de-privacidade/page.tsx
├── regulamento/page.tsx
│
├── laboratorios/
│   ├── page.tsx
│   └── [...slug]/page.tsx      (SSG)
│
├── projetos/page.tsx
│
├── recursos/
│   ├── page.tsx
│   └── [...slug]/page.tsx      (SSG)
│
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

---

## 3. `components/` — Componentes Reutilizáveis

```text
components/
├── analytics/
│   ├── AnalyticsConsentProvider.tsx
│   └── GoogleAnalytics.tsx
│
├── cookies/
│   ├── CookieConsentBanner.module.css
│   └── CookieConsentBanner.tsx
│
├── layout/
│   ├── SiteFooter.tsx
│   └── SiteHeader.tsx
│
├── resources/
│   ├── ResourceSearch.module.css
│   └── ResourceSearch.tsx
│
└── wiki/
    ├── MarkdownContent.module.css
    ├── MarkdownContent.tsx
    ├── WikiSearch.module.css
    └── WikiSearch.tsx
```

**Previsto:** `components/ui/` e `components/labs/`.

---

## 4. `content/` — Conteúdo Editorial

```text
content/
├── README.md
├── laboratorios/
│   ├── README.md
│   ├── git/
│   ├── linux/
│   └── redes/
│
├── projetos/README.md
│
├── recursos/
│   ├── desenvolvimento/
│   ├── redes/
│   ├── sistemas-operativos/
│   ├── utilitarios/
│   └── virtualizacao/
│
└── wiki/
    ├── git/
    ├── hardware/
    ├── linux/
    └── redes/
```

**Categorias ativas:**

- Wiki: `git`, `hardware`, `linux`, `redes`.
- Recursos: `desenvolvimento`, `redes`, `sistemas-operativos`, `utilitarios`, `virtualizacao`.
- Laboratórios: `git`, `linux`, `redes`.

---

## 5. `docs/` — Documentação Interna

```text
docs/
├── ARQUITETURA.md
├── BOAS-PRATICAS.md
├── BOAS-PRATICAS-DE-CODIGO.md
├── DECISOES-TECNICAS.md
├── ESTADO-ATUAL.md
├── ESTRUTURA-DE-FICHEIROS.md
├── GUIA-ESTRUTURA-DE-PASTAS.md
├── GUIA-IMAGENS-E-DIAGRAMAS.md
├── INVENTARIO.md
├── MANIFESTO-DE-FICHEIROS.txt
├── MAPA-DO-PROJETO.md
├── PROJETO-CAMADA-ZERO.md
├── ROADMAP.md
│
├── atualizacoes/
│   ├── 0.4.0-FUNDACAO.md
│   ├── 0.4.1-LABORATORIOS.md
│   └── REFATORACAO-CSS-MODULES.md
│
├── forum/
├── legal/
├── planeamento/
└── tecnico/
```

---

## 6. `lib/` — Lógica de Negócio

```text
lib/
├── README.md
├── cookieConsent.ts
├── labs.ts
├── resources.ts
└── wiki.ts
```

**Previsto:** `projects.ts`, `relationships.ts`, `images.ts`.

| ✅ Permitido             | ❌ Proibido                   |
| ------------------------ | ----------------------------- |
| Carregar conteúdo        | JSX                           |
| Validar frontmatter      | Componentes visuais           |
| Resolver relações por ID | Dependências de `components/` |

---

## 7. `public/` — Ficheiros Públicos

```text
public/
├── favicon.ico
├── wiki/
├── recursos/
├── laboratorios/
└── projetos/
```

---

## 8. `types/` — Tipos TypeScript Partilhados

```text
types/
├── wiki.ts
├── resources.ts
├── labs.ts
├── projects.ts
└── relationships.ts
```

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

### 9.2 Codificação

UTF-8 · LF · Sem BOM.

### 9.3 Idioma

Português Europeu (pt-PT).

### 9.4 CSS

```text
globals.css        → estilos universais
Nome.module.css    → estilos por componente/módulo
```

### 9.5 Cabeçalho Obrigatório

```ts
/**
 * Camada Zero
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
```

### 9.7 Antes de Commit

```bash
npm run check
```

---

## 10. Regra de Evolução

Sempre que for criado um **novo módulo**, **nova rota** ou **nova funcionalidade**:

```text
docs/PROJETO-CAMADA-ZERO.md
docs/MAPA-DO-PROJETO.md
docs/ROADMAP.md
docs/INVENTARIO.md
docs/ESTADO-ATUAL.md
docs/DECISOES-TECNICAS.md
docs/atualizacoes/<versao>.md
```

**Sem exceções.**

---

## 11. Resumo Visual

```text
Conteúdo (content/)  ──referencia──▶  Imagem (public/)
        │                                    │
        └──carregado por──▶ lib/ ◀──validado──┘
                              │
                              ▼
                          app/ + components/
```

| Domínio      | Conteúdo                | Imagens                | Tipos                | Lógica             | Componentes             |
| ------------ | ----------------------- | ---------------------- | -------------------- | ------------------ | ----------------------- |
| Wiki         | `content/wiki/`         | `public/wiki/`         | `types/wiki.ts`      | `lib/wiki.ts`      | `components/wiki/`      |
| Recursos     | `content/recursos/`     | `public/recursos/`     | `types/resources.ts` | `lib/resources.ts` | `components/resources/` |
| Laboratórios | `content/laboratorios/` | `public/laboratorios/` | `types/labs.ts`      | `lib/labs.ts`      | `components/labs/`      |
| Projetos     | `content/projetos/`     | `public/projetos/`     | `types/projects.ts`  | `lib/projects.ts`  | —                       |

**Legenda:**

- ✅ Existe e operacional
- 🟡 Estrutura preparada / a criar
- ⬜ Previsto no roadmap

---

**Fim do documento.**
