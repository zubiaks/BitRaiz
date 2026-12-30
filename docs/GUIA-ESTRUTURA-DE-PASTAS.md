# Guia de Estrutura de Pastas — BitRaiz

**Versão:** 2.3
**Responsável:** Zubiaks
**Última atualização:** 2026-12-29
**Versão do projeto:** ver `package.json`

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

### Estado por módulo (v0.32.1)

| Módulo              | Estado                                                                |
| ------------------- | --------------------------------------------------------------------- |
| Homepage            | ✅ Operacional                                                        |
| Wiki                | ✅ Ativo (artigos com pesquisa)                                       |
| Recursos            | ✅ Ativo (recursos verificados, com pesquisa)                         |
| Laboratórios        | ✅ Ativo (laboratórios práticos, com pesquisa e percursos)            |
| Projetos            | ✅ Ativo (projetos publicados)                                        |
| Políticas legais    | ✅ Operacional (fonte única em `docs/legal/`)                         |
| Cookies / Analytics | ✅ Operacional (GA4 só com consentimento)                             |
| Contribuições       | ✅ Ativo (formulário + mural, revisão humana, validação de e-mail)    |
| O meu espaço        | ✅ Ativo (favoritos, tema, histórico, coleções, conta)                |
| Entrar / Perfil     | ✅ Ativo (opcional — GitHub, Google, e-mail, passkey)                 |
| Fórum               | ✅ Ativo (tópicos, respostas, moderação, bans, RBAC, categorias)      |
| Admin               | ✅ Ativo (roles, bans, categorias/prefixes, auditoria, moderação)     |
| Espaços fechados    | ✅ Ativo (opcional — Anel 3, convites, materiais em Markdown)         |

**Legenda:**

- ✅ existe e operacional (algumas funcionalidades só com variáveis de ambiente configuradas)
- 🟡 estrutura preparada / a criar
- ⬜ previsto no roadmap

---

## 2. `app/` — Rotas da Aplicação

```text
app/
├── globals.css
├── temas.css
├── layout.tsx
├── page.tsx
│
├── api/                        (rotas API server-side)
│   ├── auth/
│   │   ├── github/route.ts     (inicia OAuth GitHub)
│   │   ├── callback/github/route.ts
│   │   ├── sair/route.ts       (termina sessão)
│   │   ├── apagar/route.ts     (elimina conta)
│   │   ├── magic-link/route.ts (login por link)
│   │   ├── otp/route.ts        (login por código)
│   │   ├── passkeys/           (WebAuthn)
│   │   ├── link/               (ligação de contas)
│   │   ├── exportar/route.ts   (exportação JSON)
│   │   └── route.ts            (sessão atual)
│   ├── contribuicoes/route.ts  (receber contribuições)
│   ├── espacos/
│   │   ├── entrar/route.ts     (entrar por convite)
│   │   └── materiais/
│   │       ├── route.ts
│   │       └── [id]/route.ts
│   ├── favoritos/route.ts      (GET/POST/DELETE)
│   ├── forum/
│   │   ├── route.ts            (listagem/pesquisa)
│   │   ├── [slug]/route.ts     (tópico individual)
│   │   ├── [slug]/moderate/route.ts (moderação)
│   │   ├── [slug]/replies/[replyId]/route.ts (resposta)
│   │   ├── reads/route.ts      (leituras de tópico)
│   │   ├── notificacoes/route.ts (notificações)
│   │   ├── presenca/route.ts   (presença online)
│   │   ├── bookmarks/route.ts  (guardados)
│   │   └── lab/[...labSlug]/route.ts (tópico por laboratório)
│   ├── admin/
│   │   ├── roles/route.ts      (RBAC)
│   │   ├── users/route.ts      (utilizadores/bans)
│   │   ├── categorias/route.ts (categorias)
│   │   ├── prefixes/route.ts   (prefixos)
│   │   ├── auditoria/route.ts  (auditoria)
│   │   └── moderacao/route.ts  (ações de moderação)
│   ├── media/
│   │   ├── confirm/route.ts
│   │   └── cleanup/route.ts    (cron de uploads)
│   └── progresso/sync/route.ts (sincronização)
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
├── entrar/page.tsx             (login: GitHub, Google, e-mail, passkey)
├── perfil/page.tsx             (perfil da conta)
│
├── espacos/
│   ├── page.tsx                (lista de espaços)
│   ├── entrar/page.tsx         (entrar com convite)
│   └── [slug]/
│       ├── page.tsx
│       ├── MaterialForm.tsx
│       └── SpaceMaterialsClient.tsx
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
├── wiki/
│   ├── page.tsx
│   └── [...slug]/page.tsx      (SSG)
├── forum/
│   ├── page.tsx                (lista de tópicos)
│   ├── t/[shortId]/page.tsx    (página do tópico)
│   ├── c/[slug]/page.tsx       (categoria)
│   └── pesquisa/page.tsx       (pesquisa)
├── admin/page.tsx              (painel de administração)
├── reviews/page.tsx            (análises de ferramentas)
└── sitemap.ts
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
├── admin/                  (painel de administração)
│   ├── roles-section.tsx
│   ├── banned-users-section.tsx
│   ├── categories-prefixes-section.tsx
│   ├── auditoria-section.tsx
│   └── moderacao-section.tsx
├── analytics/
│   ├── AnalyticsConsentProvider.tsx
│   └── GoogleAnalytics.tsx
├── community/
│   └── ContributionForm.tsx
├── cookies/
│   └── CookieConsentBanner.tsx
├── forum/                  (componentes do fórum)
│   ├── AuthorAvatar.tsx
│   ├── ForumPostCard.tsx
│   ├── ForumSidebar.tsx
│   ├── ThreadRow.tsx
│   ├── CategoryRow.tsx
│   ├── ThreadEditInline.tsx
│   ├── ThreadModerationBar.tsx
│   ├── PostModActions.tsx
│   └── Forum.module.css
├── labs/
│   └── LabSearch.tsx
├── layout/
│   ├── SiteFooter.tsx
│   └── SiteHeader.tsx
├── legal/
│   └── LegalPage.tsx
├── personal/
│   ├── FavouriteButton.tsx
│   ├── PersonalProvider.tsx
│   └── ThemeToggle.tsx
├── resources/
│   └── ResourceSearch.tsx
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

- Frontmatter obrigatório em cada `.md`.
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
├── auth/                       (autenticação, sessões, identidades)
│   ├── github.ts
│   ├── index.ts
│   ├── store.ts
│   ├── tokens.ts
│   ├── types.ts
│   ├── email-auth.ts
│   ├── passkeys.ts
│   ├── permissions.ts          (RBAC, roles, ranks)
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
├── forum/                      (lógica do fórum)
│   ├── index.ts
│   ├── store.ts
│   ├── stores/
│   │   └── postgres-store.ts
│   ├── access.ts               (controlo de acesso do fórum)
│   └── queries.ts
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
├── admin/                      (lógica de administração)
│   ├── audit.ts                (ações e tipos de alvo de auditoria)
│   └── modules.ts              (módulos disponíveis por função)
│
├── contributions.ts            (tipos e validação de contribuições)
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
