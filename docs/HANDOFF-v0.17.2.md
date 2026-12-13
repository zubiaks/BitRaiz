# Handoff v0.17.2 — BitRaiz

**Versão do handoff:** 1.0
**Data:** 2026-12-13
**Responsável:** Zubiaks
**HEAD:** `7d05487`
**Versão alvo do projeto:** `0.17.2` (tag por criar — ver §7)

---

## 1. Onde o projeto está

**BitRaiz** — plataforma comunitária modular de conhecimento informático em
pt-PT. Sítio estático (SSG) com três camadas opcionais:

- **Anel 1** — sempre ativo, sem conta: wiki, recursos, laboratórios, projetos,
  contribuições, o meu espaço, pesquisa.
- **Anel 2** — opcional, com OAuth GitHub + base de dados: contas e favoritos
  na conta.
- **Anel 3** — opcional, com OAuth GitHub + base de dados: espaços fechados.

**REPO:** `github.com/zubiaks/BitRaiz` (branch `main`)
**LOCAL:** `C:\Users\Zubiaks\Documents\GitHub\Camada-Zero` (nome antigo da
pasta — `origin` aponta corretamente para `BitRaiz.git`; não renomear sem pedir)
**DEPLOY:** Vercel em `https://camada-zero-one.vercel.app`. **Não é
`bitraiz-one`** — essa confusão já custou uma sessão de correções. O domínio
`bitraiz.pt` está por registar.
**VERSÃO ATUAL:** `0.17.1` no `package.json`. O trabalho desta sessão está em
`[Não publicado]` no `CHANGELOG.md`.

### Stack real

- Next.js 16.5.1 (App Router + Turbopack) · React 19.3.1 · TypeScript 5.9.2 strict
- CSS Modules · `react-markdown` + `remark-gfm` + `rehype-slug/autolink-headings`
- `js-yaml` **5.5.1** · `vitest` **5.1.2** · `eslint` **10.16.0** · `@types/node` 26.6.11
- Husky + lint-staged (pre-commit: guarda de branch + `check:fast` + `manifest`)
- `pg` 8.23.1 (opcional, via `COMMUNITY_DATABASE_URL`)
- OAuth GitHub (PKCE S256) — opcional
- `jsdom` + `axe-core` + `@napi-rs/canvas` — para `check:a11y` com axe ativo

**`npm audit`: 0 em produção, 0 em desenvolvimento.** Confirmado.

---

## 2. Sessão de 2026-12-12/13 — o que ficou fechado

### Documentos (12 docs + 2 novos)

| Documento                     | Versão                             | Commit    |
| ----------------------------- | ---------------------------------- | --------- |
| `DECISOES-TECNICAS.md`        | 3.0 (desembrulhado, §7 preenchido) | `90dfe25` |
| `PRINCIPIOS.md`               | 2.1 (§2 alinhado com §7)           | `90dfe25` |
| `GUIA-IMAGENS-E-DIAGRAMAS.md` | 2.1 (pipeline real, legacy)        | `fb4502a` |
| `GUIA-ESTRUTURA-DE-PASTAS.md` | 2.1 (§8 `types/` vazio)            | `a6d2085` |
| `CHECKLIST-DE-LANCAMENTO.md`  | 2.2 (v0.17.1, três anéis)          | `a6d2085` |
| `HANDOFF-v0.17.1.md`          | (histórico)                        | `8f44045` |
| `BOAS-PRATICAS-DE-CODIGO.md`  | 1.0 (§1–§10)                       | `159842e` |
| `VERSOES-TECNICAS.md`         | **3.1**                            | `9b55ec0` |
| `VISAO-COMUNIDADE.md`         | 0.17.2 (Coleções, 5.4)             | `a19eb3b` |
| `ACESSIBILIDADE.md`           | 1.1 (axe ativo)                    | `2592136` |
| `BASE-DE-DADOS.md`            | 0.17.0                             | `78c03dc` |
| `ESPACOS.md`                  | 0.17.0                             | `7c55fa2` |
| `DECISOES-ARQUITETURA.md`     | (ADR-016 formato)                  | `321be46` |

### Feature nova — Coleções

### Feature nova — Indicador de leitura concluída

Commit `3a8c989`. Artigos passam a saber se foram lidos:

- `lib/personal/types.ts` — `ArticleProgress`, `articles: ArticleProgress[]` em `PersonalState`, `isArticleRead` centraliza a regra
- `lib/personal/store.ts` — `markArticleRead`, `unmarkArticleRead`, `ARTICLE_READ_*` limites
- `components/personal/ArticleReadWatcher.tsx` — observa o fim do texto; quando entra no ecrã, marca lido
- `components/personal/ArticleReadStatus.tsx` — cabeçalho do artigo, com botão «Marcar como lido» / «Marcar como não lido»
- `components/personal/LearningSummary.tsx` — resumo do percurso na homepage conta artigos lidos
- `app/wiki/[...slug]/page.tsx` — integra o watcher e o status
- `lib/personal/articles.test.ts` — 80 linhas de testes
- `tests/e2e/learning.spec.ts` — cobertura E2E

**Decisão de desenho:** abrir um artigo **não** o marca como lido. O `ArticleReadWatcher` observa um marcador no fim do corpo; só quando esse marcador entra no ecrã (ou o utilizador clica em «Marcar como lido») é que o artigo conta. É a diferença entre um contador de cliques e um indicador de leitura.

6 commits (`28414df` → `b88e950` + fix `7d05487`):

- `lib/personal/types.ts` — `Collection`, `normaliseCollection`, `EMPTY_STATE.preferences` deixa de partilhar referência
- `lib/personal/store.ts` — 5 funções puras: `createCollection`, `deleteCollection`, `renameCollection`, `addToCollection`, `removeFromCollection`; cap `MAX_COLLECTIONS = 50`, `MAX_ITEMS_PER_COLLECTION = 100`; `importState` aceita JSON só com coleções
- `components/personal/PersonalProvider.tsx` — 5 wrappers de `update()`
- `app/meu-espaco/MeuEspacoClient.tsx` — secção "Coleções" + `<select>` "Adicionar a…" em cada favorito
- `app/meu-espaco/MeuEspaco.module.css` — 7 classes (`.collections`, `.collection`, `.collectionHeader`, `.collectionActions`, `.collectionCount`, `.collectionSelect`, `.createCollection`)

### Infra e segurança

- `jsdom` + `axe-core` + `@napi-rs/canvas` instalados → `check:a11y` com axe ativo. **67 páginas, 0 violações** (0 grave, 0 menor, 0 estrutural).
- `npm audit` → **0 em produção, 0 em dev**. O `62a7afe` (vitest 5.1.2) resolveu o que restava.
- `.husky/pre-commit` ganhou guarda: `git fetch` e bloqueia commit se `origin/main` estiver à frente. Resolve o problema do stash que comia ficheiros.
- `components/layout/SiteHeader.tsx` — `aria-label` contraditório removido do `<Link>` da brand. O nome acessível passa a ser o texto visível.
- `scripts/check-a11y.mjs` — `_global-error` ignorado na camada axe (o Next gera-o fora do layout).
- `app/sitemap.ts` — projetos filtram por `status: Publicado`, uniforme com laboratórios.
- `app/global-error.tsx` — cores alinhadas com o tema real (`--bg-deep`, `--text`, `--danger`, `--link`, `--on-brand`, `--border`).

### URL corrigido em 5 docs

`d53701c` — `bitraiz-one.vercel.app` → `camada-zero-one.vercel.app` em
`CHECKLIST`, `GUIA-GA4`, `HANDOFF-v0.17.1`, `SECURITY`, `content/projetos/plataforma/bitraiz.md`.

---

## 3. Decisões tomadas — não voltar a perguntar

1. **URL de produção = `camada-zero-one.vercel.app`.** O `bitraiz-one` nunca
   existiu. `bitraiz.pt` por registar.
2. **Notas de release: `CHANGELOG.md` é a fonte.** `docs/atualizacoes/<versao>.md`
   só para mudança de contrato público. Ver `DECISOES-TECNICAS.md` §7 e
   `PRINCIPIOS.md` §2.
3. **Imagens: `width`/`height` recomendado, não obrigatório.** CLS mitigado pelo
   CSS `aspect-ratio`. `check-images.mjs` valida só existência.
4. **`wiki/dns-resolucao.png` (órfã, 1200×800)** deprecada até v0.18.0. Colide
   em nome com `wiki/redes/dns-resolucao.png` (1200×600, viva).
5. **Pipeline SVG→PNG não automatizado.** `gen-diagrams.mjs` só escreve SVG.
   PNGs manuais. Estender `generate-assets.mjs` fica para o roadmap.
6. **Ficheiros vazios: apagar sempre, referências removidas na mesma alteração.**
7. **Coleções: privadas por omissão.** Sem opção pública até decisão de
   privacidade (Passo 5.5 de `VISAO-COMUNIDADE.md`).

---

## 4. Convenções do projeto (não violar)

- **Idioma:** pt-PT (interface, docs, commits).
- **Conventional Commits:** `feat(scope):`, `fix(scope):`, `docs(scope):`,
  `chore(scope):`, `style(scope):`, `test(scope):`, `refactor(scope):`.
- **SEM H1 no corpo de `.md` em `content/`** — título vem do frontmatter.
  Validado por teste.
- **Docs oficiais em `docs/`** têm cabeçalho `**Versão:** / **Data:** /
**Responsável:**`.
- **UTF-8 sem BOM · LF · newline no fim do ficheiro.**
- **Antes de `git add`:** `git --no-pager diff <ficheiro>`. Se vazio, não foi
  editado — parar e editar.
- **Antes de commitar um `.md` grande:** `git --no-pager diff --stat` e ler o
  diff se o rácio for "X insertions, Y deletions". Isto evitou o problema do
  `b88e950` que removeu 4 linhas sem ninguém ver.
- **Push:** `git push` (nunca `mainm` — typo recorrente).

---

## 5. Gotchas — aprendidos da pior forma

### Windows PowerShell 5.1 (não 7)

O ambiente local tem **Windows PowerShell 5.1**, não 7. Isto significa:

- **`Set-Content -Encoding utf8NoBOM`** — não existe. Dá erro. Alternativa:
  ```powershell
  [System.IO.File]::WriteAllText((Resolve-Path 'ficheiro.md'), $p, (New-Object System.Text.UTF8Encoding $false))

  Set-Content -Encoding UTF8 — grava com BOM, viola a regra.
  ```

Get-Content -Raw lê UTF-8 como ANSI. O é fica com 1 byte em vez de 2,
e o -replace "rodapé" falha silenciosamente. Para edições com acentos:

$p = [System.IO.File]::ReadAllText((Resolve-Path 'ficheiro.md'), [System.Text.Encoding]::UTF8)
$p = $p -replace 'antigo', 'novo'
[System.IO.File]::WriteAllText((Resolve-Path 'ficheiro.md'), $p, (New-Object System.Text.UTF8Encoding $false))

Get-Content | Select-String — funciona, mas para acentos o Select-String
mostra ├⌐ no terminal (não é corrupção do ficheiro, é o terminal).

Husky + lint-staged
O pre-commit faz git stash de tudo que está modified, aplica apenas os
ficheiros staged, e não restaura o resto. Ficheiros modified que não estejam
staged perdem as alterações se houver um commit entretanto.

Regra: git status → git add + git commit de um ficheiro, antes de
editar o próximo. Nunca dois ficheiros em edição simultânea.

Desde ad07554, o .husky/pre-commit bloqueia commits se origin/main estiver
à frente. Isto evita outro tipo de problema (push rejeitado) mas não resolve
o stash. A regra do "um ficheiro por commit" continua a ser necessária.

Paste multi-linha no PowerShell
Os here-strings (@'...'@) falham de forma consistente com blocos > 50 linhas.
O paste no terminal corrompe-se. Regra: para editar ficheiros grandes
(> 50 linhas), usar VS Code (code <ficheiro>, Ctrl+A, colar, Ctrl+S).
O PowerShell só para comandos.

Mojibake
Já aconteceu duas vezes nesta sessão. Sintoma: VersÃ£o em vez de Versão,
Ã© em vez de é. Causa: UTF-8 lido como Latin-1. Prevenção: usar VS Code para
tudo, ou [System.IO.File]::ReadAllText com encoding explícito.

check-manifest
npm run manifest regenera o manifesto. --check compara e falha se divergir.

Criar/apagar ficheiros invalida o manifesto → correr npm run manifest no
mesmo commit (o Husky já o faz no pre-commit).

Modificar conteúdo (não lista de ficheiros) não invalida o manifesto.

check:futuro
Varre app/, components/, content/, lib/. Não varre docs/.

Regras: promessas sem data ("em breve", "chegará"), placeholders mortos
("em preparação"), contagens manuais ("15 artigos"), TODO esquecidos.

Contagens em .md passam despercebidas.

6. Dívidas conhecidas (não bloqueiam deploy)

# Item Esforço Prioridade

1 Tag v0.17.2 por criar (package.json ainda diz 0.17.1) 5 min alta
2 docs/atualizacoes/ parou na 0.9.0 — não se inventa retroativamente — não se faz
3 wiki/dns-resolucao.png órfã, apagar em v0.18.0 2 min baixa
4 Pipeline SVG→PNG automatizado (estender generate-assets.mjs) 30 min média
5 Testes unitários para Coleções (store.test.ts) — não escritos 30 min média
6 types/ vazio — ativar quando dois módulos precisarem — quando fizer falta
7 treino/ untracked no working tree — .gitignore? 2 min baixa
8 Domínio bitraiz.pt — decisão de negócio 15 min + registo alta
9 Notificações, perfis públicos, discussão (Passo 5.5+) sessões dedicadas roadmap
10 VISAO-COMUNIDADE.md §5 ainda descreve "coleções" como futuro no texto do plano — a tabela de estado está correta, mas o texto narrativo é anterior 10 min cosmético 7. Próxima ação recomendada
Curto prazo (fechar a v0.17.2)
Criar a tag v0.17.2:

git tag -a v0.17.2 -m "Coleções, axe ativo, guarda Husky, URL corrigido"
git push origin v0.17.2

Mas primeiro verificar se package.json deve subir para 0.17.2 — o
check-docs.mjs compara package.json com o ROADMAP.

Registar bitraiz.pt. Depois: Vercel domains → NEXT_PUBLIC_SITE_URL
→ callback OAuth → Search Console (novo token verification.google).

Médio prazo (próxima sessão)
npm run check completo para confirmar que vitest 5.1.2 + eslint 10
não introduziram regressões nos 556 testes.

Escrever os testes de Coleções (store.test.ts) — o padrão está lá, falta
a cobertura específica.

Activar perfis públicos (Passo 5.5) — requer decisão de privacidade
primeiro.

8. Ficheiros a NÃO tocar sem razão
   CHANGELOG.md, ROADMAP.md, ESTADO-ATUAL.md, README.md, SECURITY.md
   (v3.0), COMUNIDADE.md (v1.0), PRINCIPIOS.md (v2.1), ARQUITETURA.md,
   GUIA-ESTRUTURA-DE-PASTAS.md (v2.1), GUIA-IMAGENS-E-DIAGRAMAS.md (v2.1),
   DECISOES-TECNICAS.md (v3.0), CHECKLIST-DE-LANCAMENTO.md (v2.2),
   VERSOES-TECNICAS.md (v3.1), VISAO-COMUNIDADE.md (0.17.2),
   ACESSIBILIDADE.md (1.1), BASE-DE-DADOS.md (0.17.0), ESPACOS.md (0.17.0),
   BOAS-PRATICAS-DE-CODIGO.md (1.0), DECISOES-ARQUITETURA.md (ADR-016).

Documentos que mentem se não forem atualizados na próxima feature:
VISAO-COMUNIDADE.md, ESTADO-ATUAL.md, ROADMAP.md, CHANGELOG.md.

9. Regra de ouro
   Se um ficheiro não foi visto na íntegra nesta conversa, pedi-lo. Não
   regenerar especulação. Os métodos que funcionam:

VS Code para qualquer ficheiro > 50 linhas (code <ficheiro>, Ctrl+A,
colar, Ctrl+S).

[System.IO.File]::ReadAllText + WriteAllText para edições pequenas
com acentos no Windows PowerShell 5.1.

Um comando por linha. Nunca colar dois comandos seguidos.

git --no-pager diff antes de git add. Se vazio, não editou.

Fim do handoff.
