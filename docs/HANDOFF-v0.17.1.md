# Handoff v0.17.1 — BitRaiz

**Versão do handoff:** 1.0
**Data:** 2026-12-11
**Responsável:** Zubiaks
**HEAD no momento:** `a6d2085` (docs: GUIA-ESTRUTURA v2.1 e CHECKLIST v2.2)

---

## 1. Onde o projeto está

**BitRaiz** — plataforma comunitária modular de conhecimento informático em pt-PT. Sítio estático (SSG) com três camadas opcionais:

- **Anel 1** — sempre ativo, sem conta: wiki, recursos, laboratórios, projetos, contribuições, o meu espaço, pesquisa.
- **Anel 2** — opcional, com OAuth GitHub + base de dados: contas e favoritos na conta.
- **Anel 3** — opcional, com OAuth GitHub + base de dados: espaços fechados.

**REPO:** `github.com/zubiaks/BitRaiz` (branch `main`)
**LOCAL:** `C:\Users\Zubiaks\Documents\GitHub\Camada-Zero` (nome antigo da pasta — `origin` aponta corretamente para `BitRaiz.git`; não renomear sem pedir)
**DEPLOY:** Vercel (`camada-zero-one.vercel.app`). Domínio `bitraiz.pt` por registar.
**VERSÃO ATUAL:** `0.17.1` (tag `v0.17.1`, commit `5ff85be`)

### Stack real

- Next.js 16.4.6 (App Router + Turbopack) · React 19.3.1 · TypeScript 5.9.2 strict
- CSS Modules · `react-markdown` + `remark-gfm` + `rehype-slug/autolink-headings`
- `js-yaml` · `vitest` 2.1.9 (**556 testes, 24 ficheiros**) · `sharp` + `png-to-ico`
- Husky + lint-staged (pre-commit: `check:fast` + `manifest`)
- `pg` 8.23.1 (opcional, via `COMMUNITY_DATABASE_URL`)
- OAuth GitHub (PKCE S256) — opcional

---

## 2. Sessão de 2026-12-11 — o que ficou fechado

Sete documentos atualizados, todos pushed:

| Commit    | Documento                     | Versão                 | Alteração                                                                                                                                                                                                                                                                                                                                           |
| --------- | ----------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `90dfe25` | `DECISOES-TECNICAS.md`        | 2.0 → **3.0**          | Desembrulha o ficheiro (estava todo dentro de uma cerca ` ```md `), remove item 7 (`components/ui/` apagado na 0.17), corrige `lib/relationships.ts` → `lib/loader-utils.ts`, adiciona `pg`, `lib/db`, `lib/spaces`, PKCE S256, sessões em tabela, três camadas (§2.13), §7 Notas de release preenchido                                             |
| `90dfe25` | `PRINCIPIOS.md`               | 2.0 → **2.1**          | §2 alinhado com DECISOES §7: notas de release vivem em `CHANGELOG.md`, `docs/atualizacoes/<versao>.md` só para mudança de contrato público                                                                                                                                                                                                          |
| `fb4502a` | `GUIA-IMAGENS-E-DIAGRAMAS.md` | 2.1 → **2.1 completo** | Fix forward de `c338532` (que truncou a §3). Guia corrige 3 mentiras: `gen-diagrams.mjs` só escreve SVG (não PNG), `check-images.mjs` não valida dimensões, `generate-assets.mjs` não toca em `public/assets/**`. Nova §3 (três pipelines), §4 (tabela com dimensões), §5 (3 PNG legacy + órfã `wiki/dns-resolucao.png`), §8 (PNG manual), §9 (alt) |
| `a6d2085` | `GUIA-ESTRUTURA-DE-PASTAS.md` | 2.0 → **2.1**          | §8 corrigida (dizia `types/wiki.ts`, etc. — falso; `types/` está vazio), tabela final sem coluna "Tipos", cabeçalho `0.17.0 → 0.17.1`                                                                                                                                                                                                               |
| `a6d2085` | `CHECKLIST-DE-LANCAMENTO.md`  | 2.1 → **2.2**          | Aplicável a v0.17.1. Três anéis descritos. §7 (auth) e §11 (BD) passam de "não aplicável" a "aplicável — condicional". 556 testes. 57 páginas → todas as SSG. `check-manifest --check` documentado                                                                                                                                                  |
| `c338532` | `GUIA-IMAGENS-E-DIAGRAMAS.md` | 2.0 → 2.1 (parcial)    | **Truncou o ficheiro** — o `Set-Content` do PowerShell nunca correu; ficou só cabeçalho + §1 + §2. Corrigido no `fb4502a`                                                                                                                                                                                                                           |

**O `c338532` fica no histórico como registo**, não vale a pena reescrever. O `fb4502a` corrige para a frente.

---

## 3. Decisões tomadas nesta sessão — não voltar a perguntar

1. **Versão alvo dos docs = `0.17.1`** (HEAD + tag + origin; não `0.17.0`).
2. **`DECISOES-TECNICAS.md` §7 (Notas de release): Opção B.** `docs/atualizacoes/<versao>.md` só é obrigatório para mudança de contrato público (rotas, frontmatter, URLs, migração de BD). O `PRINCIPIOS.md` §2 foi alinhado.
3. **`DECISOES-TECNICAS.md` §2.13 (modelo de três camadas): entra, breve, com cross-ref** para `COMUNIDADE.md` (v1.0) e `ESTADO-ATUAL.md`.
4. **`DECISOES-TECNICAS.md` §6 (imagens): Opção (a) — corrigir o doc.** "width/height recomendado, não obrigatório". Corrigir o código fica para o ROADMAP. O `GUIA-IMAGENS` §1 #8 reflete a nova regra.
5. **`wiki/dns-resolucao.png` (órfã, 1200×800) fica deprecada até v0.18.0.** Não apagar agora (risco de quebrar cache/links antigos). O GUIA-IMAGENS §5 documenta.
6. **Não reescrever `docs/atualizacoes/`.** As notas de 0.10 a 0.17 nunca foram escritas; o CHANGELOG absorveu. Não se inventam retroativamente.
7. **Bumps de versão de documentos são feitos quando o conteúdo muda substancialmente.** `2.0→2.1` para correção/refinamento; `2.x→3.0` para reestruturação.

---

## 4. Convenções do projeto (não violar)

- **Idioma:** pt-PT (interface, docs, commits).
- **Conventional Commits:** `feat(scope):`, `fix(scope):`, `docs(scope):`, `chore(scope):`, `style(scope):`, `test(scope):`, `refactor(scope):`.
- **SEM H1 no corpo de `.md` em `content/`** (título vem do frontmatter) — validado por teste.
- **Docs oficiais em `docs/`** têm cabeçalho `**Versão:** / **Data:** / **Responsável:**`.
- **UTF-8 sem BOM · LF · newline no fim do ficheiro.**
- **Toda a alteração a docs:** `git --no-pager diff <ficheiro>` ANTES de `git add`. Se vazio, não foi editado — parar e editar.
- **Push:** `git push` (nunca `mainm` — typo recorrente).
- **Ficheiros vazios:** apagar sempre, com referências removidas na mesma alteração.
- **`scripts/check-docs.mjs`:** valida ROADMAP vs `package.json`; `ESTADO-ATUAL.md` **não pode** ter versão fixa (regex catcha). Outros docs não são validados.

---

## 5. Gotchas (aprendidos da pior forma nesta sessão)

### PowerShell 7.7.1

- **Here-strings (`@'...'@`) com blocos > 50 linhas falham de forma consistente.** O paste multi-linha é glupido pelo prompt. **Regra:** para documentos > 50 linhas, usar **Notepad++** ou **VS Code direct edit**, não PowerShell.
- **Colagem de 2 comandos seguidos no mesmo prompt** falha — o PowerShell não separa por newline invisível. **Um comando por linha.**
- **`$p.Replace()` e `-replace` em memória** não escrevem para disco — precisam de `Set-Content -Encoding utf8NoBOM`. Usar `-NoNewline` quando o `-Raw` já preservou o `\n` final.
- **`Set-Content` sem `-NoNewline`** acrescenta um `\n` no fim — pode duplicar o newline final. Verificar sempre com `git diff`.

### Método que **funciona** para documentos longos

1. Abrir no **Notepad++** (`notepad++ <ficheiro>`) ou **VS Code** (`code <ficheiro>`).
2. `Ctrl+A` → `Delete` → colar conteúdo → **Encoding → UTF-8 (sem BOM)** → **EOL → Unix (LF)** → `Ctrl+S`.
3. Verificar com `(Get-Content <ficheiro>).Count` (número esperado) e `git --no-pager diff --stat`.

### Git

- `git --no-pager diff --stat` dá o resumo; `git --no-pager show <commit> -- <ficheiro>` mostra o diff de um commit específico.
- O pre-commit do Husky corre `lint-staged && check:fast && manifest`. Se falhar, o commit não acontece.
- `check:manifest` (v0.17.1) **compara** o manifesto com o filesystem. Apagar/criar ficheiros invalida-o → `npm run manifest`.

### Scripts

- **`gen-diagrams.mjs` só escreve SVG.** Os PNG correspondentes são manuais. Ver `GUIA-IMAGENS-E-DIAGRAMAS.md` §8.
- **`generate-assets.mjs` só toca em `public/og/`, `public/*.png`, `public/favicon.ico`.** Não varre `public/assets/**`.
- **`check:futuro` olha `.tsx`/`.md` em `app/`, `components/`, `content/`, `lib/`.** Não varre `docs/`. Edições em docs não disparam regras.
- **`check-images.mjs` valida existência** — não valida `width`/`height`, `alt`, dimensões ou formato.
- **`scripts/espaco.mjs`** — gestão de espaços via CLI. Nunca imprime URL nem BD.
- **`scripts/revisao.mjs`** — revisão de contribuições. Nunca apaga, só arquiva.

---

## 6. O que falta (por ordem)

| #   | Item                     | Estado              | Notas                                                                                                                                                                                                                 |
| --- | ------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6   | **Domínio `bitraiz.pt`** | Decisão do autor    | Registo + Vercel + `NEXT_PUBLIC_SITE_URL` + Search Console                                                                                                                                                            |
| 7   | **`npm audit`**          | Só upgrade dedicado | 10 vulnerabilidades dev (6 moderate, 1 high, 3 critical) em `vitest`/`vite`/`tinypool`/`esbuild`/`glob`. **NÃO correr `npm audit fix --force`** — instala vitest 5.1.2 (3 majors). Nada em `dependencies` de produção |
| 8   | **Handoff seguinte**     | Este documento      | Será escrito na próxima sessão                                                                                                                                                                                        |

### Dívida técnica reconhecida (não bloqueia, mas registar no ROADMAP)

- **Pipeline SVG→PNG não automatizado.** `gen-diagrams.mjs` gera SVG; os PNG são convertidos manualmente. Estender `generate-assets.mjs` para varrer `public/assets/**/*.svg` é trabalho de uma versão.
- **`wiki/dns-resolucao.png` órfã (1200×800).** Colide em nome com `wiki/redes/dns-resolucao.png` (1200×600, essa é a referenciada). Apagar em v0.18.0. O GUIA-IMAGENS §5 documenta.
- **`check-images.mjs` não valida dimensões.** `DECISOES-TECNICAS.md` §6 reconhece. Melhorar em versão futura.
- **`docs/atualizacoes/` parou na 0.9.0.** `PRINCIPIOS.md` §2 e `DECISOES-TECNICAS.md` §7 reconhecem. Não se preenche retroativamente.
- **`treino/` no working tree** (untracked, scratch do autor). Se um dia fizer `git add .`, entra. Considerar `.gitignore` num `chore(gitignore)` futuro.

---

## 7. Documentos do projeto (em `docs/`)

- `ARQUITETURA.md`, `COMUNIDADE.md` (v1.0, três camadas), `DECISOES-TECNICAS.md` (**v3.0**), `ESTADO-ATUAL.md`, `GUIA-ESTRUTURA-DE-PASTAS.md` (**v2.1**), `GUIA-IMAGENS-E-DIAGRAMAS.md` (**v2.1**), `PRINCIPIOS.md` (**v2.1**), `ROADMAP.md`
- `docs/legal/` (4 em v1.3)
- `docs/planeamento/CHECKLIST-DE-LANCAMENTO.md` (**v2.2**)
- `docs/tecnico/`: `ACESSIBILIDADE`, `ANALYTICS-SETUP`, `BASE-DE-DADOS`, `CONTAS`, `DECISOES-ARQUITETURA` (ADR-016 em v0.17.1), `ESPACOS`, `GUIA-GA4-E-SEARCH-CONSOLE`, `VERSOES-TECNICAS`, `VISAO-COMUNIDADE`
- `docs/atualizacoes/` (0.1.4 a 0.9.0) — **histórico, NÃO reescrever**

**Documentos já fechados nesta sessão — não tocar sem razão:**
`CHANGELOG.md`, `ROADMAP.md`, `ESTADO-ATUAL.md`, `README.md`, `SECURITY.md` (v3.0), `COMUNIDADE.md` (v1.0), `PRINCIPIOS.md` (v2.1), `ARQUITETURA.md`, `GUIA-ESTRUTURA-DE-PASTAS.md` (v2.1), `GUIA-IMAGENS-E-DIAGRAMAS.md` (v2.1), `DECISOES-TECNICAS.md` (v3.0), `CHECKLIST-DE-LANCAMENTO.md` (v2.2).

---

## 8. O que pedir ao autor antes de editar

1. `git --no-pager log --oneline -10` — confirmar HEAD
2. `git status` — working tree limpo?
3. `(Get-Content <ficheiro> | Measure-Object -Line).Lines` — saber tamanho do ficheiro antes de pedir o conteúdo
4. **Se o ficheiro for > 50 linhas:** pedir em **blocos de ≤ 50 linhas**, não de uma vez
5. **Se a edição for > 50 linhas:** sugerir **Notepad++ / VS Code direct edit** em vez de here-string PowerShell
6. **Nunca** colar dois comandos seguidos no mesmo prompt

---

## 9. Próxima ação recomendada

1. **Registar domínio `bitraiz.pt`** (item 6). É a decisão de maior impacto — bloqueia Search Console, `NEXT_PUBLIC_SITE_URL` e a promoção.
2. **`npm audit`** como trabalho dedicado (item 7). Não misturar com features.
3. **Escrever o handoff seguinte** quando os dois acima estiverem resolvidos ou decididos.

**Regra de ouro:** se um ficheiro não foi visto na íntegra nesta conversa, **pedi-lo**. Não regenerar especulação.

---

**Fim do handoff.**
