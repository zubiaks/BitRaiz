# Handoff v0.18.0 — BitRaiz

**Versão do handoff:** 1.0
**Data:** 2026-12-15
**Responsável:** Zubiaks
**HEAD:** `cd8771c` (a confirmar — `git log --oneline -1`)
**Versão alvo:** `0.18.0` (por bumpar + tag — ver §7)

---

## 1. Onde o projeto está

**BitRaiz** — plataforma comunitária modular de conhecimento informático em
pt-PT. Sítio estático (SSG) com três camadas **todas ativas em produção**:

- **Anel 1** — sempre ativo, sem conta: wiki, recursos, laboratórios, projetos,
  contribuições, o meu espaço, pesquisa.
- **Anel 2** — **ativo em produção**: OAuth GitHub (PKCE S256), sessões em
  tabela, favoritos na conta, copiar favoritos do browser para a conta.
- **Anel 3** — **ativo em produção**: espaços fechados, convites, membros
  (membro/gestor), materiais em Markdown com **CRUD completo** (criar, editar,
  apagar, distinguir rascunho).

**REPO:** `github.com/zubiaks/BitRaiz` (branch `main`)
**LOCAL:** `C:\Users\Zubiaks\Documents\GitHub\Camada-Zero` (nome antigo da
pasta — `origin` aponta para `BitRaiz.git`; não renomear sem pedir)
**DEPLOY:** Vercel em `https://camada-zero-one.vercel.app`
**DOMÍNIO:** `bitraiz.pt` — **decisão: não registar para já** (15/dez)
**VERSÃO ATUAL:** `0.17.2` no `package.json`. **O `feat(espacos)` ficou depois
da tag — precisa de `0.18.0`** (ver §7).

### Stack real

- Next.js 16.5.1 (App Router + Turbopack) · React 19.3.1 · TypeScript 5.9.2 strict
- CSS Modules · `react-markdown` + `remark-gfm` + `rehype-slug/autolink-headings`
- `js-yaml` **5.5.1** · `vitest` **5.1.2** · `eslint` **10.16.0** · `@types/node` 26.6.11
- Husky + lint-staged (pre-commit: guarda de branch + `check:fast` + `manifest`)
- `pg` 8.23.1 (ativo — `COMMUNITY_DATABASE_URL` definida em prod)
- OAuth GitHub (PKCE S256) — **ativo em prod**
- `jsdom` + `axe-core` + `@napi-rs/canvas` — `check:a11y` com axe ativo
- **Neon** (Postgres gerido) — `ep-lingering-pine-bhucakwi-pooler.c-10.eu-central-1.aws.neon.tech/neondb`
- `@neon/config` — `neon.ts` com a política de branches (TTL 7d, computa até 0)

**`npm audit`: 0 em produção, 0 em desenvolvimento.**

### Base de dados

- **Neon** — 3 migrações aplicadas: `0001_esquema_inicial`, `0002_contas`, `0003_espacos_e_materiais`
- Scripts: `npm run db:migrate`, `npm run db:status`, `npm run espaco criar|convidar|listar`
- Todos os scripts carregam `.env.local` via `--env-file-if-exists` (Node 22+)
- `neon.ts` na raiz — `auth: true`, `dataApi: true` (o projeto tem esses ativos no Neon; **não** são usados pela app — o OAuth é GitHub)
- ⚠️ **O password do Neon (`npg_K4msMtv1CDGc`) foi colado em logs de conversa. Precisa de rotação — ver §6.1.**

### Anel 3 — espaços (código + produção)

- `cet-redes` — espaço de teste criado (`CET Redes 2026/27`), vazio
- CRUD de materiais: `MaterialForm` (modo create/edit), `SpaceMaterialsClient` (lista + editar/apagar), `[id]/route.ts` (PATCH + DELETE)
- Rascunho distinguido: borda tracejada + badge "Rascunho"
- Slug gerado do título (`resolucao-do-exercicio-3`), não editável (não quebra links)
- Autorização no storage (`membership` + role `gestor`), nunca na UI

---

## 2. Sessão de 2026-12-13/15 — o que ficou fechado

### Infra

- **Neon configurado** — `neon env pull`, `db:migrate` → 3 migrações, `db:status` verde
- **OAuth GitHub em produção** — 4 env vars na Vercel (`NEXT_PUBLIC_SITE_URL`, `COMMUNITY_DATABASE_URL`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`); login testado e funciona
- **Scripts carregam `.env.local`** — `--env-file-if-exists=.env.local` em `db:migrate`, `db:status`, `espaco`
- **`neon.ts`** — política de branches declarada (TTL 7d, computa 0.25–1 CU)
- **`.gitignore`** — `.env*` + `!.env.example`; `.neon/`, `.vercel/`, `AGENTS.md`; `docs/MANIFESTO` stale removido
- **`generate-manifest.mjs`** — IGNORE com `.neon`, `.vercel`, `AGENTS.md`
- **`generate-assets.mjs`** — converte `public/assets/**/*.svg` → PNG (antes era manual)
- **`memory.ts`** — comparação numérica (`String(10) > String(9)` era `false`)

### Anel 3 — CRUD + bug fixes

- `lib/spaces/store.ts` — `updateMaterial`, `deleteMaterial`
- `lib/spaces/stores/postgres-spaces.ts` — implementações (membership + role `gestor`)
- `app/api/espacos/materiais/[id]/route.ts` — **novo**: `PATCH` (update) + `DELETE`
- `app/api/espacos/materiais/route.ts` — slug gerado do título (slugify + retry em colisão com `-2`, `-3`, …)
- `app/espacos/[slug]/MaterialForm.tsx` — modo create/edit; `event.currentTarget` capturado antes do `await` (bug); erro do servidor agora visível (`response.json()` → `error`); campo "Endereço" removido
- `app/espacos/[slug]/SpaceMaterialsClient.tsx` — **novo**: lista com botões Editar/Apagar; estado `editing`; `router.refresh()` após mutação
- `app/espacos/[slug]/page.tsx` — `<main>` → `<div>` (aninhado); `lede` → `lead`; usa `SpaceMaterialsClient`
- `app/espacos/Espacos.module.css` — `.badge`, `.materialHeader`, `.materialActions`, `.danger`, `.formActions`, `[data-draft="true"]`

### Documentos

- `CHANGELOG.md` `[Não publicado]` — entradas de Coleções, indicador de leitura, assets, dns, Anel 3 (a confirmar)
- `BOAS-PRATICAS-DE-CODIGO.md` — v1.0 (§1–§10)
- `VERSOES-TECNICAS.md` — v3.1 (deps reais: vitest 5.1.2, eslint 10.16.0, js-yaml 5.5.1, @types/node 26.6.11)
- `lib/personal/collections.test.ts` — **novo** (15 testes)
- `wiki/dns-resolucao.png` — removida (órfã, colidia com `wiki/redes/dns-resolucao.png`)
- `treino/` — apagada

### Testes

- `npm run check` (completo): 617 → **644 testes**, 25 ficheiros, 0 violações axe

---

## 3. Decisões tomadas — não voltar a perguntar

1. **URL de produção = `camada-zero-one.vercel.app`** (projeto Vercel chama-se `camada-zero`)
2. **Domínio `bitraiz.pt`** — não registar para já (decidido 15/dez)
3. **Neon Auth + Data API** — ativos no painel mas **não usados pela app** (o login é OAuth GitHub). Deixados como estão (declarar o estado real)
4. **Slug de material** — gerado do título, **não editável** (não quebra links)
5. **Estados de material** — `published boolean` (rascunho/publicado). `arquivado` fica para migração `0004` futura
6. **Form de edição** — acima da lista, não inline
7. **Coleções: privadas por omissão** — sem opção pública até decisão de privacidade
8. **Notas de release: `CHANGELOG.md` é a fonte.** `docs/atualizacoes/` só para mudança de contrato público
9. **Imagens: `width`/`height` recomendado, não obrigatório.** CSS `aspect-ratio` mitiga CLS
10. **Ficheiros vazios: apagar sempre, referências removidas na mesma alteração**
11. **`check:a11y` cobre só páginas estáticas** (build HTML). `force-dynamic` (`/espacos`, `/espacos/[slug]`, `/entrar`, `/perfil`, `/meu-espaco`) **não** é verificado — dívida técnica

---

## 4. Convenções (não violar)

- **Idioma:** pt-PT · **Conventional Commits** · **SEM H1 em `content/*.md`**
- **UTF-8 sem BOM · LF · newline final**
- **`git --no-pager diff` antes de `git add`** — se vazio, não editou
- **Antes de commitar `.md` grande:** `--stat` e ler o diff se rácio "X insertions, Y deletions"
- **Push: `git push`** (nunca `mainm`)
- **Um ficheiro por commit** (o Husky faz stash de tudo o que está modified — ficheiros unstaged perdem alterações)

---

## 5. Gotchas

### PowerShell 5.1 (não 7)

- `Set-Content -Encoding utf8NoBOM` — não existe. Usar `[System.IO.File]::WriteAllText((Resolve-Path 'f'), $p, (New-Object System.Text.UTF8Encoding $false))`
- `Get-Content -Raw` lê UTF-8 como ANSI → `-replace "rodapé"` falha silenciosamente. Usar `[System.IO.File]::ReadAllText(..., UTF8)`
- `Select-String` com `[slug]` no caminho — `[s,l,u,g]` é wildcard. Usar **`-LiteralPath`**
- Um comando por linha. Nunca colar dois seguidos

### Husky + lint-staged

- Pre-commit faz `git stash` de **tudo** modified, aplica só os staged, **não restaura o resto**. Ficheiros modified não-staged perdem alterações
- Desde `ad07554`: bloqueia commits se `origin/main` estiver à frente (guarda de branch)
- Regra: **um ficheiro por commit**, sempre

### Mojibake

- Sintoma: `VersÃ£o` em vez de `Versão`. Causa: UTF-8 lido como Latin-1
- Prevenção: **VS Code para tudo > 50 linhas**, ou `[System.IO.File]::ReadAllText` com encoding explícito

### Next.js

- `next dev` gera `AGENTS.md` em cada arranque → no `.gitignore` e no `IGNORE` do manifesto
- Chunks JS com `last-modified` antigo em CDN não significam cache — o hash é o mesmo
- `force-dynamic` routes não são verificadas pelo `check:a11y` (não há HTML no build)
- `<Link>` prefetch gera avisos "preload not used" na consola — benigno

### check-manifest

- `npm run manifest` regenera; `--check` compara
- Criar/apagar ficheiros invalida o manifesto → correr `manifest` no mesmo commit
- Modificar conteúdo (não lista de ficheiros) **não** invalida

### check:futuro

- Varre `app/`, `components/`, `content/`, `lib/` — **não `docs/`**
- Regras: promessas sem data, placeholders, contagens manuais, TODO

---

## 6. Dívidas conhecidas

### 🔴 6.1 — Password do Neon (CRÍTICO, 5 min)

O `npg_K4msMtv1CDGc` foi colado em logs de conversa múltiplas vezes.
Está em `.env.local`, Vercel `COMMUNITY_DATABASE_URL`, e histórico.

**Rotação:** Neon dashboard → Settings → Database → **Reset password** do
`neondb_owner` → copiar nova connection string → atualizar:

1. `.env.local` (`DATABASE_URL` **e** `COMMUNITY_DATABASE_URL`)
2. Vercel → Environment Variables → `COMMUNITY_DATABASE_URL`
3. `vercel --prod` (redeploy lê a nova env)
4. `npm run db:status` (confirma)

### 🟡 6.2 — Docs desatualizados

| Doc                              | O que falta                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| `docs/tecnico/ESPACOS.md`        | Secção "Gestão de materiais": editar/apagar/rascunho/slug gerado; CRUD completo          |
| `CHANGELOG.md` `[Não publicado]` | Entradas do `feat(espacos)` CRUD, bug do `currentTarget`, slug gerado, `<main>` aninhado |
| `docs/HANDOFF-v0.17.2.md`        | (histórico — manter; este v0.18.0 substitui)                                             |

### 🟡 6.3 — Versão 0.18.0 (release)

- `package.json` diz `0.17.2`. O `feat(espacos)` é minor → **0.18.0**
- Bumpar `package.json` + `ROADMAP.md` (linha `Versão atual:`)
- `CHANGELOG.md` — fechar `[Não publicado]` como `[0.18.0] — 2026-12-15`
- `git tag -a v0.18.0 -m "..."`
- Tag `v0.17.2` (em `a409ce2`) fica como histórico

### 🟡 6.4 — `check:a11y` não cobre `force-dynamic`

Rotas `/espacos`, `/espacos/[slug]`, `/entrar`, `/perfil`, `/meu-espaco` não são verificadas no build (não há HTML gerado). Foi por isso que o `<main>` aninhado escapou.

**Para resolver:** `check:a11y` teria de fazer `fetch` às rotas em execução (servidor arrancado) — PR à parte. Dívida registada.

### 🟢 6.5 — "Expandir com mais organização" (ideia do autor)

O autor quer "mais organização" na área privada. Candidatos + implicação no schema:

| Ideia                | Schema (migração `0004`)                                                             |
| -------------------- | ------------------------------------------------------------------------------------ |
| Categorias / módulos | `category text` em `space_materials` (ou `space_folders`)                            |
| Ordem manual         | `position integer`                                                                   |
| Pin no topo          | `pinned boolean`                                                                     |
| Status completo      | `status text` (`rascunho`\|`publicado`\|`arquivado`) — substitui `published boolean` |

**Não é para agora.** Quando decidir, uma migração só faz tudo.

### 🟢 6.6 — Outras

- `types/` vazio — ativar quando 2+ módulos precisarem
- `docs/atualizacoes/` parou na 0.9.0 — não se inventa retroativo
- Passo 5.5+ de `VISAO-COMUNIDADE`: notificações, perfis públicos, discussão — sessões dedicadas
- `cet-redes` vazio (8 testes apagados); mantém-se como espaço de teste ou apaga-se via SQL

---

## 7. Próxima ação recomendada

### Curto prazo (esta semana)

1. **Rodar password do Neon** (§6.1) — o mais urgente
2. **Bumpar versão para 0.18.0** (§6.3): `package.json`, `ROADMAP`, `CHANGELOG` `[Não publicado]` → `[0.18.0]`, tag `v0.18.0`
3. **Atualizar `docs/tecnico/ESPACOS.md`** com a secção CRUD

### Médio prazo

4. **`check:a11y` para rotas `force-dynamic`** (PR à parte — fetch às rotas em execução)
5. **Migração `0004`** — quando o autor decidir a organização (categorias/ordem/pin/status)
6. **Conteúdo novo** — mais artigos, labs, recursos (a plataforma cresce com quem escreve)

### Longo prazo

7. Passo 5.5+ — notificações, perfis públicos, discussão (~30h para o fórum)

---

## 8. Ficheiros a NÃO tocar sem razão

`CHANGELOG.md`, `ROADMAP.md`, `ESTADO-ATUAL.md`, `README.md`, `SECURITY.md`
(v3.0), `COMUNIDADE.md` (v1.0), `PRINCIPIOS.md` (v2.1), `ARQUITETURA.md`,
`GUIA-ESTRUTURA-DE-PASTAS.md` (v2.1), `GUIA-IMAGENS-E-DIAGRAMAS.md` (v2.1),
`DECISOES-TECNICAS.md` (v3.0), `CHECKLIST-DE-LANCAMENTO.md` (v2.2),
`VERSOES-TECNICAS.md` (v3.1), `VISAO-COMUNIDADE.md` (0.17.2),
`ACESSIBILIDADE.md` (1.1), `BASE-DE-DADOS.md` (0.17.0), `ESPACOS.md` (0.17.0
— **desatualizado, ver §6.2**), `BOAS-PRATICAS-DE-CODIGO.md` (1.0),
`DECISOES-ARQUITETURA.md` (ADR-016), `neon.ts` (novo, `1eadbd5`).

**Documentos que mentem se não forem atualizados na próxima feature:**
`VISAO-COMUNIDADE.md`, `ESTADO-ATUAL.md`, `ROADMAP.md`, `CHANGELOG.md`,
`ESPACOS.md`.

---

## 9. Regra de ouro

**Se um ficheiro não foi visto na íntegra nesta conversa, pedi-lo.** Não
regenerar especulação. Métodos que funcionam:

1. **VS Code** para qualquer ficheiro > 50 linhas (`code <f>`, `Ctrl+A`, colar, `Ctrl+S`)
2. **`[System.IO.File]::ReadAllText` + `WriteAllText`** para edições pequenas com acentos no PS 5.1
3. **Um comando por linha** — nunca colar dois seguidos
4. **`git --no-pager diff` antes de `git add`** — se vazio, não editou
5. **`Select-String -LiteralPath`** quando o caminho tem `[slug]` ou `[id]`

---

**Fim do handoff.**
