# Decisões Técnicas

**Versão:** 3.2
**Última atualização:** 2026-12-29
**Responsável:** Zubiaks

---

## 1. Stack

1. **Next.js App Router** com **TypeScript estrito**.
2. **Markdown** com **frontmatter YAML** como fonte editorial única.
3. **`react-markdown`** + **`remark-gfm`** para renderização — nunca um
   parser próprio. Renderiza para elementos React (não `dangerouslySetInnerHTML`),
   eliminando superfície XSS.
4. **CSS Modules** por página/componente; `globals.css` apenas para estilos universais.
5. **`pg`** (PostgreSQL) **opcional**, ativado por `COMMUNITY_DATABASE_URL`. Sem esta
   variável, a plataforma opera apenas com memória/ficheiro e as funcionalidades dos
   Anéis 2 e 3 ficam indisponíveis — nunca simuladas (ver §4.18 e §5.28).
6. **Neon** é o provedor Postgres gerido (ADR-011 → Neon escolhido sobre Supabase).
   `neon.ts` na raiz declara `auth: true` (Neon Auth para Anel 3) e `dataApi: true`
   (Data API declarada, não usada pelo site). Ligação via `COMMUNITY_DATABASE_URL`
   gerida com `neon env pull`.
7. **OAuth** com **PKCE S256**, **opcional**, ativado pelas chaves OAuth no servidor. Provedores suportados: GitHub (predefinido) e Google. Sem chaves, `/entrar` responde "não disponível" e o resto da plataforma não muda.
8. **RBAC (controlo de acesso baseado em funções):** coluna `role` na tabela `users` (`member` por defeito). Funções geríveis em `/admin/roles` com proteção contra auto-rebaixamento e auditoria. A função `forum:moderate` desbloqueia prefixo "Anúncio", moderação de tópicos/respostas e banimento de utilizadores. Resolução de papel case-insensitive sobre `user.login ?? user.username ?? user.handle`.

## 2. Estrutura

7. Conteúdo separado da interface: `content/` nunca é importado diretamente por `app/`.
8. Acesso a conteúdo apenas via `lib/`.
9. Rotas dinâmicas via `[...slug]` com `generateStaticParams`.
10. **Loaders deduplicados**: `cache()` do React envolve `getWikiArticle`, `getResource`,
    `getLab` — evita dupla leitura entre `generateMetadata` e o componente da página.
11. **`lib/db/`**: abstracção `Dialect` com migrações versionadas
    (`0001_esquema_inicial`, `0002_contas`, `0003_espacos_e_materiais`) e duas
    implementações (`memory`, `postgres`). Tabelas novas entram sempre como
    migração — nunca em SQL ad-hoc.
12. **`lib/spaces/`**: domínio dos espaços fechados. Visibilidade fora do grupo:
    `noindex` + resposta 404 genérica (não revela a existência). Autorização sempre
    validada no servidor.
13. **Modelo de três camadas**: Anel 1 (sempre ativo, sem conta), Anel 2 (contas OAuth
    - favoritos na conta), Anel 3 (espaços fechados). Cada anel degrada para o anterior
      quando as variáveis de ambiente não estão presentes — não há "modo de erro", há
      "menos funcionalidades". Detalhe em `docs/COMUNIDADE.md` (v1.0) e `docs/ESTADO-ATUAL.md`.

## 3. Conteúdo

14. Português Europeu (pt-PT).
15. UTF-8, LF, sem BOM.
16. **Referências por `id`** (`article-*`, `resource-*`, `lab-*`, `project-*`).
    Código de matching aceita quatro formas (em `lib/loader-utils.ts`):
    - `id` completo (`lab-abc123`)
    - caminho de `slug` completo (`linux/lab-001-vm`)
    - último segmento do `slug` (`lab-001-vm`)
    - `id` sem prefixo (`abc123`)
      **Não usar** `endsWith` — causa falsos positivos (`lab-1` → `lab-11`).
17. Imagens em `public/assets/<domínio>/<categoria>/`.
    Prefixo `/assets/` evita colisão de namespace com `app/wiki/`, `app/recursos/`.
    **Dimensões recomendadas na referência Markdown** (ver §6).

## 4. Qualidade

18. Funcionalidades incompletas **identificadas** (placeholder + `robots: noindex`),
    nunca simuladas (sem fingir que há conteúdo).
19. Documentação mestre acompanha o código.
20. `npm run check:fast` antes de commit (~5s), `npm run check` em CI (~90s).

## 5. Segurança e privacidade

21. Analytics (GA4) só carrega após consentimento expresso.
22. `target="_blank"` em links externos sempre com `rel="noopener noreferrer"`.
23. URLs externas validadas como `http:`/`https:` antes de entrar em `href` —
    nunca aceitar `javascript:` ou `data:`.
24. Espaços privados invisíveis por defeito (ver §2.12).
25. Validação de permissões no servidor e na base de dados (com `pg` configurado — ver §1.5).
26. Segredos nunca entram no Git.
27. **OAuth GitHub e Google com PKCE S256**: o `code_verifier` nunca sai do servidor; o `state` é validado a cada callback; o `client_secret` só existe no servidor.
28. **Sessões em tabela**: o identificador de sessão vive na base de dados (tabela
    `sessions`), não em JWT nem em cookie auto-contido. Revogação = `DELETE` na tabela.
    Sem `COMMUNITY_DATABASE_URL` não há sessões — logo, não há Anel 2 nem Anel 3.

## 6. Imagens em Markdown

**Decisão:** imagens em Markdown usam `<img>` nativo com `loading="lazy"`
e `decoding="async"`. `width` e `height` são **recomendados** (reduzem CLS no
primeiro render), mas **não obrigatórios** — o CLS é mitigado pelo CSS abaixo.

**Contexto:** `next/image` exigiria `width`/`height` por imagem.
O problema real da ausência de dimensões é **CLS** (Cumulative Layout Shift) —
não LCP. `loading="lazy"` e `decoding="async"` **não** previnem CLS.

**Regra ativa:**

- `scripts/check-images.mjs` **só valida existência** do ficheiro referenciado —
  não valida dimensões. A referência pode incluir `{width="..." height="..."}`
  (ou não); o script ignora o sufixo.
- CSS de fallback em `MarkdownContent.module.css`:
  ```css
  .content img {
    aspect-ratio: 16 / 9;
    max-width: 100%;
    height: auto;
  }
  ```

## 7. Pontos, Recompensas e Loja

**Decisão:** separar `karma` (reputação permanente, nunca se gasta) de `points`
(saldo gastável para recompensas) na tabela `users`, com registo imutável em
`point_transactions` (migration `0036_user_points_rewards`).

**Contexto:** antes, o fórum incrementava apenas `karma`. Uma loja exigia um
saldo gastável distinto da reputação; misturá-los permitiria "gastar" reputação.

**Regras ativas:**

- `awardPointsAndKarma` (`lib/auth/points.ts`) é o único caminho de escrita de
  pontos/karma: insere `point_transactions` e atualiza `users`. Falhas são
  silenciosas — nunca falham a ação principal (tópico/resposta/solução).
- Ações: `forum_topic` (+5/+1), `forum_reply` (+2/+1), `forum_solution` (+10/+5).
- Resgate (`POST /api/rewards/redeem`) valida saldo, debita `points`, insere
  `point_transactions` (tipo `redeem`) e `user_reward_redemptions`; duplo resgate
  da mesma recompensa é bloqueado.
- Recompensas são extensíveis via catálogo `rewards` + `lib/smiles.ts` para packs
  de smiles; temas resgatáveis aplicam-se em `localStorage`.
- A loja (`/loja`) só é exposta a partir do rank Colaborador (10+ karma);
  a verificação de acesso é no servidor.

## 8. Temas e Fundos de Página

**Decisão:** tema armazenado em `localStorage` (`bitraiz_theme`) com valores
`light`/`dark`/`ambar` (`ambar` renomeado de "noite"); o tema `ambar` é visível
apenas para administradores, com filtragem por `role` no `ThemeToggle`.

**Contexto:** o tema "noite" existia mas não se distinguia visualmente do escuro.
Renomeá-lo para `ambar` e refinar a paleta resolve a ambiguidade; esconder `ambar`
de não-administradores evita que recebam uma aparência fora do seu papel.

**Regra ativa:** o `ThemeToggle` aceita `userRole`; não-administradores só veem
`light`/`dark`, administradores veem também `ambar`. O `PageBackgroundsSelector`
em `/definicoes` persiste fundos distintos por tema em `localStorage`.
