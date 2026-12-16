# Handoff v0.18.0 — BitRaiz

**Data:** 2026-12-16
**HEAD:** `9b0051f` (tag `v0.18.0`)
**Versão:** `0.18.0`
**Repositório:** `github.com/zubiaks/BitRaiz`
**Produção:** `https://camada-zero-one.vercel.app`

---

## 1. O que a BitRaiz é

Plataforma comunitária modular de conhecimento informático em **português
europeu**. Três camadas opcionais, todas ativas em produção:

| Camada               | O que é                                                                       | Precisa de                                           |
| -------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Anel 1 — Público** | Wiki, Recursos, Laboratórios, Projetos, Contribuições, O meu espaço, Pesquisa | Nada — sempre ativo                                  |
| **Anel 2 — Conta**   | Login OAuth GitHub, perfil, favoritos na conta                                | `COMMUNITY_DATABASE_URL` + `GITHUB_CLIENT_ID/SECRET` |
| **Anel 3 — Espaço**  | Espaços fechados (turmas), convites, membros, materiais com CRUD              | O mesmo que Anel 2                                   |

Sem as variáveis do Anel 2/3, a plataforma degrada para o Anel 1 — não finge
funcionalidades.

---

## 2. Stack técnica

### Runtime

- **Next.js 16.5.1** (App Router + Turbopack)
- **React 19.3.1** · **TypeScript 5.9.3** strict
- **CSS Modules** · `globals.css` com tokens

### Conteúdo

- **Markdown + frontmatter YAML** em `content/`
- **`react-markdown`** + `remark-gfm` + `rehype-slug` + `rehype-autolink-headings`
- **`js-yaml` 5.5.1**

### Base de dados

- **Neon** (Postgres gerido) — `ep-lingering-pine-bhucakwi-pooler.c-10.eu-central-1.aws.neon.tech/neondb`
- **`pg` 8.23.1** · **`@neon/config` 1.14.20**
- Camada SQL própria em `lib/db/` (interface `Dialect` + implementação `postgres` + `memory` para testes)
- 3 migrações: `0001_esquema_inicial`, `0002_contas`, `0003_espacos_e_materiais`

### Autenticação

- **OAuth GitHub com PKCE S256**
- Sessões em tabela (não JWT) — revogáveis
- `state` + cookie de rascunho para o callback

### Qualidade

- **`vitest` 5.1.2** (~644 testes, 25+ ficheiros)
- **`eslint` 10.16.0** + `eslint-config-next`
- **`prettier` 3.4.2**
- **`husky` 9.1.7** + **`lint-staged` 15.3.0**
- **`jsdom` 31.2.0** + **`axe-core` 4.14.1** + **`@napi-rs/canvas` 1.2.1** (a11y)
- **`playwright` 1.66.0** (E2E)

### Assets

- **`sharp` 0.35.6** (ícones, diagramas SVG→PNG)
- **`png-to-ico`** (favicon multi-size)

---

## 3. Infraestrutura

### Deploy

- **Vercel** — projeto `novo-despertar-ti/camada-zero`
- URL de produção: **`https://camada-zero-one.vercel.app`**
- ⚠️ **NÃO é `bitraiz-one`** — essa confusão já custou uma sessão de correções
- 4 variáveis de ambiente em produção:
  - `NEXT_PUBLIC_SITE_URL` = `https://camada-zero-one.vercel.app`
  - `COMMUNITY_DATABASE_URL` = connection string do Neon (pooler)
  - `GITHUB_CLIENT_ID` = OAuth App de produção
  - `GITHUB_CLIENT_SECRET` = secret da OAuth App de produção

### Base de dados (Neon)

- Connection string: `postgresql://neondb_owner:<pass>@ep-lingering-pine-bhucakwi-pooler.c-10.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require`
- **Password foi rodada em 2026-12-16** (a antiga estava em logs)
- **Neon Auth + Data API** ativos no painel mas **não usados pela app** (o login é GitHub)
- `neon.ts` na raiz — política de branches declarada

### OAuth GitHub

- Duas OAuth Apps: `BitRaiz (dev)` para `localhost:3000`, `BitRaiz` para produção
- Callback produção: `https://camada-zero-one.vercel.app/api/auth/callback/github`

### Domínio

- **`bitraiz.pt` — decisão: NÃO registar para já** (2026-12-15)

---

## 4. O que funciona (verificado em produção)

### Anel 1 — sempre ativo

- ✅ **Wiki** — 17 artigos (com pesquisa)
- ✅ **Recursos** — 22 recursos (com pesquisa)
- ✅ **Laboratórios** — 13 labs (com pesquisa e percursos)
- ✅ **Projetos editoriais** — 1 (a própria plataforma)
- ✅ **Contribuições** — formulário + mural + revisão humana
- ✅ **O meu espaço** (browser) — favoritos, histórico, **coleções**, progresso, tema, export/import JSON
- ✅ **Pesquisa global** (`lib/search.ts`)
- ✅ **Documentos legais** (4 em v1.3) — fonte única em `docs/legal/`
- ✅ **Consentimento de cookies** com escolha granular
- ✅ **Tema claro/escuro/sistema** (com contraste verificado por testes)

### Anel 2 — contas (ativo em produção)

- ✅ **`/entrar`** com OAuth GitHub + PKCE S256
- ✅ **`/perfil`** com handle, nome, avatar
- ✅ **Sessões em tabela** (revogáveis)
- ✅ **`/api/favoritos`** (GET/POST/DELETE, idempotente)
- ✅ **`/api/auth/apagar`** — eliminação de conta com cascade
- ✅ **Favoritos na conta** — botão Guardar escreve no browser E na conta
- ✅ **Copiar favoritos do browser para a conta**

### Anel 3 — espaços (ativo em produção)

- ✅ **`/espacos`** — lista dos espaços do utilizador
- ✅ **`/espacos/[slug]`** — página do espaço (membro/gestor)
- ✅ **`/espacos/entrar`** — redenção de convite
- ✅ **`npm run espaco criar|convidar|listar`** — gestão via CLI
- ✅ **CRUD de materiais** — criar, editar, apagar (gestores)
- ✅ **Slug gerado do título** (`resolucao-do-exercicio-3`)
- ✅ **Rascunho distinguido** — borda tracejada + badge "Rascunho"
- ✅ **Autorização no storage** (nunca na UI) — `membership(userId, spaceId)` + role

### Infra

- ✅ **`npm run check`** completo — lint, typecheck, docs, images, futuro, manifest, test, build, a11y
- ✅ **`npm run check:a11y`** com axe ativo — 67 páginas estáticas, 0 violações
- ✅ **`npm run manifest`** com `--check` no pre-commit
- ✅ **`.husky/pre-commit`** — guarda de branch (`origin/main` atrasado) + `check:fast` + `manifest`
- ✅ **`npm audit`** — 0 produção, 0 dev
- ✅ **`npm run assets`** — converte `public/assets/**/*.svg` → PNG
- ✅ **`npm run diagrams`** — gera SVG dos 8 diagramas técnicos

---

## 5. O que NÃO funciona / dívidas conhecidas

### 🔴 Crítico

**Materiais de espaço mostram Markdown cru**

- `app/espacos/[slug]/SpaceMaterialsClient.tsx` usa `<pre className={styles.code}>{material.body}</pre>`
- O form pede "Texto (Markdown)" mas o que se vê são os `**asteriscos**` literais
- **A plataforma tem `MarkdownContent` (react-markdown)** para wiki — não é usado nos materiais
- **Fix:** trocar o `<pre>` por `<MarkdownContent>` (~2h)
- **Porquê urgente:** a turma `CET Redes` vai usar os espaços. Antes de entrar, isto tem de estar corrigido

### 🟡 Importantes

**`check:a11y` não cobre rotas `force-dynamic`**

- `/espacos`, `/espacos/[slug]`, `/entrar`, `/perfil`, `/meu-espaco` não são verificadas
- Porque o script lê HTML do build e essas rotas não o têm
- Foi por isso que um `<main>` aninhado escapou
- **Para resolver:** fetch às rotas em execução (servidor arrancado) — PR à parte (~2-3h)

**Sincronização de progresso entre dispositivos**

- Favoritos sincronizam (browser → conta)
- Progresso (artigos lidos, lab steps, coleções) é **só no browser**
- Um utilizador em 2 dispositivos vê favoritos iguais mas progresso diferente
- **Precisa:** migração `0004` + endpoints `/api/progresso` + sync no `PersonalProvider` (~4h)

**Sem observabilidade de erros**

- Erros no cliente: `console.error` → DevTools → ninguém vê
- Erros no servidor: `console.error` → logs da Vercel → ninguém vê
- **Para resolver:** Sentry ou equivalente (~2h)

**Frescura de conteúdo**

- Frontmatter tem `updatedAt` (mudança de conteúdo) mas não `reviewedAt` (revisão técnica)
- Não há alerta de "este artigo tem X meses, revê"
- Conteúdo errado é pior que conteúdo ausente
- **Para resolver:** campo `reviewedAt` em frontmatter + `check:futuro` regra (~2h)

**`VERSOES-TECNICAS.md` drift**

- `typescript` 5.9.2 no doc vs 5.9.3 no `package.json`
- `@playwright/test` 1.65.2 no doc vs 1.66.0 no `package.json`
- Fix: 2 substituições no VS Code (~5 min)

**Testes do store de spaces**

- `lib/spaces/stores/postgres-spaces.ts` sem testes unitários próprios
- O CRUD é novo (v0.18.0) e não tem rede de segurança dedicada
- Fix: `lib/spaces/store.test.ts` no padrão do `collections.test.ts` (~2h)

### 🟢 Menores

- **CSP com `unsafe-inline`** para scripts e estilos — derrota parte do objetivo
- **Sem páginas de autor** — frontmatter tem `author` mas não há `/autores/<slug>`
- **Sem documentação de backup/restore** do Neon (o serviço faz backups, o procedimento não está escrito)
- **Rate limiting** só em `/api/contribuicoes` — `/api/favoritos` e `/api/espacos/materiais` não têm
- **CI status desconhecido** — não sei se há workflow que corre `npm run check` em PRs
- **Search quality** — provavelmente substring matching simples; sem ranking/fuzzy/destaque

---

## 6. O que fazer a seguir (priorizado)

### Curto prazo — esta semana

| #   | Item                                  | Tempo  | Impacto                        |
| --- | ------------------------------------- | ------ | ------------------------------ |
| 1   | **Renderizar Markdown nos materiais** | 2h     | 🔴 Bloqueia uso real do Anel 3 |
| 2   | **GA4 + Search Console**              | 30 min | 🟡 Dados reais de uso          |
| 3   | **`check:a11y` para `force-dynamic`** | 2-3h   | 🟡 Fecha lacuna de a11y        |
| 4   | **Bump `VERSOES-TECNICAS`**           | 5 min  | 🟢 Coerência de docs           |
| 5   | **Testes `spaces store`**             | 2h     | 🟡 Rede de segurança           |

### Médio prazo — próxima sessão

| #   | Item                                      | Tempo |
| --- | ----------------------------------------- | ----- |
| 6   | **Sincronização de progresso com contas** | 4h    |
| 7   | **Sentry / error tracking**               | 2h    |
| 8   | **Frescura de conteúdo (`reviewedAt`)**   | 2h    |
| 9   | **Projetos de utilizador (Passo 4)**      | 4h    |
| 10  | **Search quality**                        | 2h    |

### Longo prazo — roadmap

| #   | Item                                                | Esforço                                          |
| --- | --------------------------------------------------- | ------------------------------------------------ |
| 11  | **Notificações de resposta** (a contribuições)      | 2h                                               |
| 12  | **Perfis públicos** (requer decisão de privacidade) | 4h                                               |
| 13  | **Mensagens privadas**                              | 4h+                                              |
| 14  | **Níveis e distintivos**                            | 4h                                               |
| 15  | **Fórum / discussão por artigo**                    | 30h+                                             |
| 16  | **Exercícios com validação automática**             | ⚠️ **Inviável** sem sandbox dedicado (2-3 meses) |
| 17  | **Organização de materiais** (categorias/ordem/pin) | migração `0004`                                  |

---

## 7. Como trabalhar no projeto

### Comandos essenciais

```bash
# Desenvolvimento
npm run dev                    # Next.js dev server
npm run build                  # build de produção
npm run check:fast             # lint + typecheck + docs + images + futuro + manifest (~5s)
npm run check                  # check:fast + test + build + a11y (~90s)
npm run test                   # vitest run
npm run manifest               # regenerar MANIFESTO-DE-FICHEIROS.txt
npm run assets                 # gerar PNGs de SVGs (ícones, diagramas)
npm run diagrams               # gerar SVGs dos diagramas técnicos

# Base de dados
npm run db:migrate             # aplicar migrações
npm run db:status              # ver estado
npm run espaco criar -- --slug <slug> --nome "<nome>"
npm run espaco convidar -- --espaco <slug> --usos 30 --dias 30
npm run espaco listar

# Qualidade
npm run check:a11y             # a11y (67 páginas estáticas)
npm run check:docs             # docs válidos
npm run check:images           # imagens existem
npm run check:futuro           # dívida técnica
npm run check:manifest         # manifesto em sincronia
```
