# Guia de Estrutura de Pastas — Camada Zero

**Versão:** 1.4
**Responsável:** Zubiaks
**Última atualização:** 2026-12-05
**Versão estrutural do projeto:** 0.4.1

---

## 1. Visão Geral do Repositório

```text
Camada-Zero/
│
├── app/
├── components/
├── content/
├── docs/
├── lib/
├── public/
├── types/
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

**Estado por módulo (v0.4.1):**

| Módulo | Estado |
|---|---|
| Homepage | ✅ Operacional |
| Wiki | ✅ Operacional (pesquisa + CSS Modules + `[...slug]`) |
| Recursos | ✅ Operacional (pesquisa + CSS Modules + `[...slug]`) |
| Políticas legais | ✅ Operacional |
| Cookies / Analytics | ✅ Operacional |
| CSS Modules | ✅ Concluído (v0.3.1) |
| Componentes UI | ✅ v0.4.0 |
| Laboratórios | 🟡 Estrutura preparada |
| Projetos | 🟡 Estrutura preparada |
| Espaços privados | ⬜ Previsto |
| Comunidade/Fórum | ⬜ Previsto |

---

## 2. `app/` — Rotas da Aplicação

**Responsabilidade:** Rotas públicas Next.js (App Router).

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
├── recursos/
│   ├── page.tsx
│   └── [...slug]/page.tsx
│
└── wiki/
    ├── page.tsx
    └── [...slug]/page.tsx
```

**Rotas dinâmicas já implementadas:**
- `/wiki/[...slug]` → artigo individual
- `/recursos/[...slug]` → recurso individual

**Previsto:**
- `/laboratorios/` e `/laboratorios/[...slug]`
- `/projetos/` e `/projetos/[...slug]`

**Regras**

| ✅ Permitido | ❌ Proibido |
|---|---|
| Páginas, layouts, `loading/error/not-found` | Conteúdo editorial |
| `metadata`, `generateMetadata` | Acesso direto ao sistema de ficheiros |
| Importar `lib/` e `components/` | Importar `content/` diretamente |

---

## 3. `components/` — Componentes Reutilizáveis

**Estado atual:**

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

**Previsto:** `components/ui/` (v0.4.0) e `components/labs/`.

**Regras por pasta**

| Pasta | Conhece o domínio? | CSS |
|---|---|---|
| `analytics/` | ❌ | — |
| `cookies/` | ❌ | Module |
| `layout/` | ❌ | Module (futuro) |
| `resources/` | ✅ Recursos | Module |
| `wiki/` | ✅ Wiki | Module |
| `ui/` (previsto) | ❌ | Evitar CSS local |
| `labs/` (previsto) | ✅ Laboratórios | Module |

---

## 4. `content/` — Conteúdo Editorial

**Estado atual:**

```text
content/
├── README.md
├── laboratorios/README.md
├── projetos/README.md
│
├── recursos/
│   ├── README.md
│   ├── desenvolvimento/        (git, github-desktop, node-js, postman, visual-studio-code)
│   ├── redes/                  (putty, rustdesk, winscp, wireshark)
│   ├── sistemas-operativos/    (debian, fedora-workstation, linux-mint, ubuntu)
│   ├── utilitarios/            (7-zip, everything, notepad-plus-plus, ventoy)
│   └── virtualizacao/          (docker-desktop, hyper-v, virtualbox)
│
└── wiki/
    ├── README.md
    ├── git/                    (branches, conflitos, github-desktop, introducao)
    ├── hardware/               (como-funciona-um-computador)
    ├── linux/                  (comandos-essenciais, distribuicoes, introducao)
    └── redes/                  (dhcp, dns-explicado, fundamentos, ipv4-explicado)
```

**Categorias ativas:**

- Wiki: `git`, `hardware`, `linux`, `redes`.
- Recursos: `desenvolvimento`, `redes`, **`sistemas-operativos`** (nova categoria oficial), `utilitarios`, `virtualizacao`.

**Categorias previstas (ainda vazias):**

- Wiki: `programacao`, `seguranca`, `virtualizacao`.
- Recursos: `linux`, `seguranca`.

**Regra fundamental:** alterar conteúdo **não** deve exigir mudanças no código da aplicação.

---

## 5. `docs/` — Documentação Interna

**Estado atual:**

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
│   ├── CODIGO-DE-CONDUTA-FORUM.md
│   └── REGULAMENTO-FORUM.md
│
├── legal/
│   ├── CODIGO-DE-CONDUTA.md
│   ├── POLITICA-DE-COOKIES.md
│   ├── POLITICA-DE-PRIVACIDADE.md
│   └── REGULAMENTO.md
│
├── planeamento/
│   └── CHECKLIST-DE-LANCAMENTO.md
│
└── tecnico/
    ├── ANALYTICS-SETUP.md
    ├── CookieConsentBanner-USAGE.md
    ├── PROTOTIPO-BANNER-COOKIES.html
    └── VERSOES-TECNICAS.md
```

### Documentos mestre

| Documento | Função |
|---|---|
| `PROJETO-CAMADA-ZERO.md` | Visão geral, módulos, regras |
| `MAPA-DO-PROJETO.md` | Mapa técnico resumido |
| `ROADMAP.md` | Planeamento por versão |
| `INVENTARIO.md` | Ativos e preparados |
| `ESTADO-ATUAL.md` | Situação atual |
| `DECISOES-TECNICAS.md` | Decisões arquiteturais |
| `ARQUITETURA.md` | Módulos e regras |
| `BOAS-PRATICAS.md` | Boas práticas gerais |
| `BOAS-PRATICAS-DE-CODIGO.md` | Convenções de código |
| `ESTRUTURA-DE-FICHEIROS.md` | Estrutura atual |
| `GUIA-ESTRUTURA-DE-PASTAS.md` | Este documento |
| `GUIA-IMAGENS-E-DIAGRAMAS.md` | Gestão de imagens |
| `MANIFESTO-DE-FICHEIROS.txt` | Lista gerada |

---

## 6. `lib/` — Lógica de Negócio

**Estado atual:**

```text
lib/
├── README.md
├── cookieConsent.ts
├── resources.ts
└── wiki.ts
```

**Previsto:**

```text
lib/
├── labs.ts
├── projects.ts
├── relationships.ts
└── images.ts
```

| ✅ Permitido | ❌ Proibido |
|---|---|
| Carregar conteúdo | JSX |
| Validar frontmatter | Componentes visuais |
| Resolver relações por ID | Estilos |
| Gerar metadados | Dependência de `components/` |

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

**Regras**

- Servidos a partir de `/`.
- Referência em Markdown **sem** `public/`.
- ❌ Nunca dados privados.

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

**Regra:** apenas definições. Sem lógica. Sem imports de runtime.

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
globals.css        → apenas estilos universais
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

> `package-lock.json` **deve** entrar no Git.

### 9.7 Antes de Commit

```bash
npm run check
```

---

## 10. Regra de Evolução

Sempre que for criado um **novo módulo**, **nova rota** ou **nova funcionalidade**, atualizar **obrigatoriamente**:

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

| Domínio | Conteúdo | Imagens | Tipos | Lógica | Componentes |
|---|---|---|---|---|---|
| Wiki | `content/wiki/` | `public/wiki/` | `types/wiki.ts` | `lib/wiki.ts` | `components/wiki/` |
| Recursos | `content/recursos/` | `public/recursos/` | `types/resources.ts` | `lib/resources.ts` | `components/resources/` |
| Laboratórios | `content/laboratorios/` | `public/laboratorios/` | `types/labs.ts` | `lib/labs.ts` | `components/labs/` |
| Projetos | `content/projetos/` | `public/projetos/` | `types/projects.ts` | `lib/projects.ts` | — |

**Legenda:**

| Símbolo | Significado |
|---|---|
| ✅ | Existe e operacional |
| 🟡 | Estrutura preparada / a criar |
| ⚠️ | A confirmar / inconsistente |
| ⬜ | Previsto no roadmap |

---

## 12. Checklist de Manutenção Documental

Antes de qualquer commit que altere estrutura:

- [ ] `GUIA-ESTRUTURA-DE-PASTAS.md` reflete a árvore real
- [ ] `MANIFESTO-DE-FICHEIROS.txt` regenerado
- [ ] `ESTRUTURA-DE-FICHEIROS.md` atualizado
- [ ] `ESTADO-ATUAL.md` reflete a versão
- [ ] `DECISOES-TECNICAS.md` atualizado
- [ ] `ROADMAP.md` marca o concluído
- [ ] `INVENTARIO.md` atualizado
- [ ] `PROJETO-CAMADA-ZERO.md` com a versão estrutural correta
- [ ] `docs/atualizacoes/<versao>.md` criado
- [ ] `npm run check` passa

---

**Fim do documento.**