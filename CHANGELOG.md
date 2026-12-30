# Histórico de alterações

Todas as versões publicadas, da mais recente para a mais antiga. O formato segue
[Keep a Changelog](https://keepachangelog.com/pt-PT/1.1.0/) e a versão segue
[SemVer](https://semver.org/lang/pt/).

**Regra de escrita:** uma entrada descreve o que mudou para quem usa a
plataforma e para quem a mantém — não quantos ficheiros foram tocados. Números
de testes e de páginas vivem no `output` do `npm run check`, onde não ficam
desatualizados.

## [0.32.1] — 2026-12-30

### Corrigido

- **Fórum:** colunas `Respostas`, `Vistas` e `Última mensagem` da lista de tópicos (`ThreadRow`) alinhadas cada uma na sua célula do grid. Antes, ambas as métricas ficavam amontoadas na coluna de respostas e a última mensagem ocupava a coluna errada, deixando a coluna de 13 rem vazia.

## [0.32.0] — 2026-12-29

### Acrescentado

- **Texto de login em /meu-espaco:** "Entrar com o GitHub" → "Entrar (GitHub, Google, e-mail ou passkey)", refletindo as várias opções de autenticação disponíveis.
- **Validação de e-mail nas contribuições:** `POST /api/contribuicoes` rejeita e-mail sem `@`/domínio; `lib/contributions.ts` limpa e-mails inválidos antes de guardar.
- **CI:** testes de browser (Playwright) saltam em ambiente CI (sem display gráfico no runner do GitHub Actions), eliminando falsos positivos.
- **Deploy:** Vercel produção READY.

## [0.31.0] — 2026-12-21

### Acrescentado

- **Leituras de tópico do fórum:** migração `0021_forum_thread_reads` cria `forum_thread_reads (user_id, thread_slug, last_read_at)` com chave composta. `POST /api/forum/reads` regista a leitura com `SLUG_RE` e `401` fail-closed. `eraseAccount` remove as leituras do utilizador (campo `threadReadsDeleted`).
- **Selo "Novo":** em `/forum`, mostra o selo **Novo** ao lado do tópico quando `lastActivityAt > lastReadAt` para utilizador autenticado. Ao abrir um tópico em `/forum/[slug]`, regista automaticamente a leitura.

## [0.30.0] — 2026-12-21

### Acrescentado

- **Identidade visual do fórum:** logótipo na barra de navegação de `/forum`, cores de marca consistentes e `AuthorAvatar` com inicial do autor ao lado de cada tópico e resposta.
- **Presença online:** migração `0019_forum_presence` cria `presence_sessions (session_key, user_id, last_seen_at)`. `GET/POST /api/forum/presenca` devolve a contagem de registados e visitantes e regista/renova a sessão de presença. `PresenceHeartbeat` envia POST a cada 60–90s apenas quando o separador está visível. Barra de rodapé em `/forum` mostra "Quem está online: N registado(s), M visitante(s)".
- **Perfil rico em /definicoes:** migração `0020_member_profile_extras` acrescenta `avatar_url`, `bio` e `signature` à tabela `users`. `AuthUser` expõe `bio` e `signature`; `toAuthUser` popula-os. `eraseAccount` limpa `avatar_url`, `bio` e `signature` (campo `profileExtrasCleared`).

## [0.29.0] — 2026-12-20

### Acrescentado

- **Guardados (_Bookmarks_) de tópicos:** migração `0018_forum_bookmarks` cria `forum_thread_bookmarks (user_id, thread_slug, created_at)` com chave composta. API `GET/POST/DELETE /api/forum/bookmarks` com validação manual de `SLUG_RE`, `401` fail-closed, `Cache-Control: no-store` e respostas idempotentes. Componente `BookmarkToggle` ao lado de `ThreadMuteToggle` em `/forum/[slug]` (mesmo padrão de prop `authenticated` do servidor para evitar _fetch_ `401`). Apagamento em cascata no `eraseAccount` (campo `bookmarksDeleted`).

## [0.28.0] — 2026-12-20

### Acrescentado

- **Edição e apagamento lógico pelo autor:** migração `0017_forum_author_edit` acrescenta `edited_at` e `deleted_by_author_at` a `forum_threads` e `forum_replies`. `PATCH /api/forum/[slug]` edita título/corpo; `DELETE /api/forum/[slug]` faz remoção lógica (soft-delete). Ambos protegidos por autoria (`authorId === session.user.id`) ou moderação (`forum:moderate`), bloqueados em tópicos `locked`, com `401`/`403` fail-closed e `Cache-Control: no-store`. Equivalentes para respostas em `PATCH`/`DELETE /api/forum/[slug]/[replyId]`.
- **UI de autor no tópico:** `ThreadAuthorActions` em `/forum/[slug]` com botões "Editar" (formulário inline) e "Remover", selo "Editado" e placeholder neutro para conteúdo removido pelo autor. Estilos inline, validação manual, `aria-live` para erros e `router.refresh()` após guardar.

## [0.27.1] — 2026-12-20

### Acrescentado

- **Links diretos nas preferências:** tópicos silenciados em `NotificationPreferences` renderizam como `<Link href="/forum/${slug}">` para navegação direta ao tópico, mantendo o botão de reativar ao lado. Mensagem explícita de estado vazio quando não há tópicos silenciados e feedback `role="status"` em falha de `PATCH`.

### Alterado

- **Âncora de resposta na auditoria:** `AuditoriaSection` renderiza link direto para `/forum/${threadSlug}#reply-${replyId}` quando o evento tem `threadSlug` e `replyId` nos metadados; sem `replyId`, mantém o link simples para `/forum/${threadSlug}`.

## [0.27.0] — 2026-12-20

### Acrescentado

- **Painel de preferências de notificação:** `NotificationPreferences` em `/definicoes` expõe toggles globais (respostas, menções, moderação) e lista de tópicos silenciados com botão de reativar. `GET /api/forum/notificacoes/preferencias` devolve sempre `mutedThreads` e deriva `isThreadMuted`; `PATCH` atualiza preferência global ou silenciamento de tópico (`threadSlug` + `muted`), fail-closed em `401` e erros de rede. `NotificationPreferences.test.tsx` cobre 401, carregamento de estados, PATCH de preferência e reativação de tópico silenciado.

## [0.26.0] — 2026-12-20

### Acrescentado

- **Regressão de apagamento de conta:** testes de `eraseAccount` validam que `forum_thread_mutes` e `forum_notification_preferences` ficam a zero linhas para o utilizador eliminado (e intactos para terceiros), em `preferencesDeleted` e `mutesDeleted`.
- **Auditoria coberta:** testes de `GET /api/admin/auditoria` cobrem filtros combinados (`action`, `actorUserId`, `threadSlug`, `from`/`to`), exportação `csv`/`jsonl` restrita ao allowlist (sem PII), `401`/`403` fail-closed e `Cache-Control: no-store` em todas as respostas.
- **ThreadMuteToggle sem sonda de 401:** aceita `authenticated` do Server Component para evitar o _fetch_ de sonda quando não há sessão — sem _flicker_ nem pedido redundante entre tópicos.

### Alterado

- `GET /api/admin/auditoria` envia `Cache-Control: no-store` também nas respostas JSON (401/403/lista/500), não apenas na exportação.

## [0.25.0] — 2026-12-20

### Acrescentado

- **Preferências de notificação:** `forum_notification_preferences` permite desativar `reply`, `mention` e `moderation` por utilizador. `GET`/`PATCH /api/forum/notificacoes/preferencias` (autenticado, validação manual, `Cache-Control: no-store`). Utilizadores sem registo mantêm o padrão (tudo ativo).
- **Silenciar tópico:** `forum_thread_mutes` permite silenciar notificações de um tópico específico. `dispatchReplyNotifications` respeita preferências globais e mutes antes de gravar qualquer notificação.
- **Pesquisa enriquecida:** `GET /api/forum` suporta `author`, `limit` (1–50, default 20) e `offset`, devolvendo `{ threads, total, hasMore, filters }`. Filtro por autor, termo de busca em `title`/`body`/`author`, paginação com cursor e estado vazio claro na UI.
- **Auditoria navegável e exportável:** `GET /api/admin/auditoria` com filtros `action`, `actorUserId`, `threadSlug`, `from`, `to` (RBAC fail-closed). Exportação `format=csv` ou `format=jsonl` com `Content-Disposition: attachment` e apenas campos da allowlist (zero PII). Secção `/admin` com tabela, filtros, exportação e link direto _"Ver auditoria deste tópico"_ na fila de moderação.
- **Migração `0016_forum_notification_prefs`:** cria `forum_notification_preferences` e `forum_thread_mutes`, com `on delete cascade` em `users`.

## [0.24.0] — 2026-12-20

### Acrescentado

- **`authorId` nos tópicos do fórum:** coluna `author_id` (já existente desde `0005_forum`) agora é preenchida com o ID do utilizador autenticado ao criar um tópico em `POST /api/forum`. O campo é opcional na camada de leitura (`authorId?: string | null`) e nullable na base de dados, mantendo retrocompatibilidade com tópicos legados e sementes que só têm `author` (nome de exibição).
- **Notificações de resposta corretas:** `dispatchReplyNotifications` recebe `threadAuthorUserId` preenchido com `thread.authorId ?? ""`, pelo que autores de tópicos novos recebem `kind: "reply"` quando alguém responde. Tópicos sem `authorId` mantêm o comportamento anterior (sem notificação falsa).

## [0.23.0] — 2026-12-20

### Acrescentado

- **Higiene de CI:** `crypto.randomUUID` mockado em `identities/route.test.ts` para eliminar flake por colisão aleatória de UUID.
- **Notificações completas:** `findUserByHandle` no `AuthStore` + `PostgresAuthStore`; `POST /api/forum/[slug]` resolve `@handle` de verdade via `getAuthStore()` + `findUserByHandle` no `resolveUserIdsByHandle`.
- **Moderação inline:** `ForumModerationActions` em `/forum/[slug]` para `forum:moderate` — bloquear/desbloquear tópico e ocultar/restaurar resposta via `POST /api/admin/moderacao`, com `router.refresh()` após cada ação.
- **Sanitização de replies ocultas:** Server Component substitui `body` por `""` para não-moderadores; moderador vê conteúdo original + aviso discreto; âncoras `#reply-${id}` mantidas.

## [0.22.1] — 2026-12-20

### Acrescentado

- **Notificações de resposta e menção no fórum:** `dispatchReplyNotifications` em `lib/forum/notify-reply.ts` gera `kind = 'reply'` para o autor do tópico e `kind = 'mention'` para utilizadores mencionados com `@handle` (máximo 5 por resposta, deduplicado, sem notificar o próprio actor).
- **`GET /api/forum/notificacoes`:** lista notificações do utilizador autenticado (com `unreadOnly` e `limit`) e devolve `unreadCount`. `Cache-Control: no-store`.
- **`POST /api/forum/notificacoes/ler`:** marca uma notificação específica ou todas como lidas (`read_at = NOW()`). `Cache-Control: no-store`.

## [0.22.0] — 2026-12-20

### Acrescentado

- **Notificações in-app do fórum:** `forum_notifications` (respostas e menções)
  com índice composto para badge de não lidas e listagem paginada.
- **Denúncias de moderação:** `forum_reports` para denunciar tópicos e
  respostas, com estados `open`, `resolved` e `dismissed`, sem expor quem
  denunciou.
- **Migração `0014_forum_notifications_moderation`:** cria as duas tabelas
  e o índice de notificações, compatível com `MemoryDialect` e Postgres/Neon.
- **Stores de notificações e denúncias:** implementação em memória (CI) e
  Postgres (produção), expostas por `getForumNotifications()`.
- **`eraseAccount` alargado:** apaga notificações do utilizador e anonimiza
  o autor das denúncias que fez, preservando o histórico de moderação.
- **Novos eventos de auditoria:** `forum.notification_created`,
  `forum.notification_read`, `forum.report_created`,
  `forum.report_resolved`, `forum.report_dismissed`, `forum.thread_locked`,
  `forum.reply_hidden`, `forum.reply_restored`, com target types
  `forum_notification` e `forum_report`.

### Alterado

- `lib/auth/store.ts`: `ErasedAccount` passa a incluir
  `notificationsDeleted` e `reportsAnonymized`.
- `lib/auth/stores/postgres-account.ts`: `eraseAccount` apaga
  `forum_notifications` do utilizador e anonimiza `reporter_user_id` em
  `forum_reports`.
- `lib/admin/audit.ts`: novas ações de moderação e tipos de alvo do fórum.

## [0.21.5] — 2026-12-20

### Acrescentado

- **Botão de exportação de dados em `/definicoes`:** `AccountSecurity.tsx`
  oferece descarregar o snapshot JSON da conta (`GET /api/auth/exportar`) com
  feedback claro quando é preciso reautenticar (step-up de 15 minutos).
- **Limpeza oportunista após login:** `pruneExpiredData()` é acionada (fire and
  forget) ao concluir login via GitHub, magic-link e OTP, para que sessões e
  desafios expirados não cresçam indefinidamente.

## [0.21.4] — 2026-12-20

### Acrescentado

- **Exportação de dados (JSON):** `GET /api/auth/exportar` autenticado e com
  step-up (sessão autenticada nos últimos 15 minutos). Devolve perfil,
  identidades ligadas, sessões ativas, eventos de auditoria e contribuições —
  sem segredos, hashes nem chaves públicas.
- **Limpeza oportunista:** expurgo de `sessions`, `auth_sessions`,
  `account_link_challenges`, `auth_email_challenges`, `webauthn_challenges`
  expirados e códigos de recuperação já consumidos, com contadores auditados
  em `audit_events` (`session.expired_pruned`).
- **Alertas de segurança por e-mail:** notificações via Resend em eventos
  críticos — novo método de entrada associado (`nova_identidade`), revogação
  global de sessões (`sessoes_revogadas`) e regeneração de códigos de
  recuperação (`codigos_recuperacao_regenerados`). Falha silenciosa se o
  Resend não estiver configurado.
- **Migração `0013_indices_expiracao`:** índices `auth_sessions_expires_idx`,
  `account_link_challenges_expires_idx` e `webauthn_challenges_expires_idx`
  para varreduras eficientes por expiração.

### Alterado

- `lib/auth/identity-store.ts`: `pruneExpiredAuthSessions` e
  `pruneExpiredLinkChallenges` na interface `IdentityStore`.
- `lib/auth/webauthn.ts`: `pruneExpiredChallenges` e `pruneUsedRecoveryCodes`
  na interface `WebauthnStore` (opcionais).
- `lib/auth/stores/postgres-identity.ts`, `lib/auth/stores/memory-webauthn.ts`,
  `lib/auth/stores/postgres-webauthn.ts`: implementações de limpeza.
- `lib/auth/prune.ts`: novo módulo que orquestra todas as limpezas e regista
  os contadores em auditoria.

## [0.21.3] — 2026-12-20

### Acrescentado

- **Passkeys / WebAuthn** como segundo método de entrada: registo de credencial
  ligada ao utilizador autenticado (`POST /api/auth/passkeys/register/*`),
  autenticação com desafio de uso único (`POST /api/auth/passkeys/auth/*`),
  remoção de credencial (`DELETE /api/auth/passkeys/[id]`) e deteção de
  credenciais clonadas via `sign_count`.
- **Códigos de recuperação de uso único:** geração de 10 códigos
  (`POST /api/auth/recovery-codes/regenerate`), consumo atómico
  (`POST /api/auth/recovery-codes/consume`), guardados apenas como hash
  (`SHA-256`).
- **Step-up para passkeys:** `purpose = "step_up"` no desafio WebAuthn, aceito
  pelo guard de `< 15 min` em ações sensíveis (`DELETE /api/auth/identities/[id]`,
  revogação global de sessões, `POST /api/auth/apagar`).
- **Migração `0012_webauthn_recovery_codes`:** tabelas
  `webauthn_credentials`, `webauthn_challenges` e `recovery_codes`, com
  limpeza explícita em `eraseAccount` e contadores no `account.erased`.
- **UI em `/definicoes`:** botão "Associar passkey" no `AccountSecurity`,
  secção de códigos de recuperação, aviso de uso único.
- **Limpeza:** aviso do ESLint (`window.location.href` → comentário
  `eslint-disable-next-line`) em `AccountSecurity.tsx`.

## [0.21.2] — 2026-12-20

### Acrescentado

- **Ligação explícita de contas** a partir de `/definicoes`: associa um novo
  método de entrada (GitHub ou e-mail por código OTP) à conta da sessão ativa,
  sem fusão silenciosa nem auto-margem entre utilizadores diferentes.
- **Step-up auth na ligação:** `POST /api/auth/link/challenge` exige sessão
  autenticada nos últimos 15 minutos (`authenticated_at`); caso contrário,
  devolve `403 reauth_required`.
- **Verificação de posse do e-mail:** para provedores de e-mail, a ligação exige
  um código OTP de 6 dígitos enviado para o endereço alvo, consumido antes de
  criar a linha em `auth_identities`. Código errado ou ausente → `409`.
- **Rotas de desafio de ligação:** `/api/auth/link/challenge`, `/api/auth/link/challenge/[id]`,
  `/api/auth/link/complete` já existiam; agora emitem auditoria
  (`link.challenge_created`, `link.challenge_completed`, `link.challenge_expired`,
  `identity.linked`) e usam o guard de step-up.
- **UI em `/definicoes`:** botão "Associar novo método" no `AccountSecurity` com
  fluxo de e-mail + OTP, tratamento de `403` (reautenticar) e `409` (conflito),
  e cancelamento a qualquer momento.
- **Testes de rota** para step-up guard, desafio de e-mail com OTP, conclusão
  com e sem código, e registo de auditoria.

## [0.21.1] — 2026-12-19

### Acrescentado

- **Login por código OTP por e-mail** como segunda forma de entrada em
  `/entrar`, ao lado do magic link e do GitHub. O código tem 6 dígitos, vale 10
  minutos, pode ser usado uma vez e recusa-se depois de 5 tentativas erradas.
- **`/api/auth/otp` e `/api/auth/otp/verify`**: o primeiro cria o desafio,
  aplica os mesmos limites por IP/e-mail e envia o código por Resend com resposta
  neutra `202`; o segundo consome o código, cria a sessão e devolve o
  `returnTo`, com `409 email_em_uso` para um e-mail já associado.
- **`/entrar` com seletor “Por link” / “Por código”** e formulário OTP em
  dois passos (pedir código, depois entrar), com estado de envio, erros e
  “pedir outro código”; cabeçalhos `no-store` nas rotas OTP.
- **Migrações existentes reutilizadas** (`0010_email_challenges` e
  `0011_email_rate_limits`), incluindo o canal `otp` e o contador de tentativas.
- **Testes de rota** para envio, validação, limite por e-mail, uso único,
  bloqueio após muitas tentativas e conflito de e-mail; documentação técnica e
  de estado atualizadas.

## [0.21.0] — 2026-12-19

### Acrescentado

- **Login por link por e-mail (magic link)** como alternativa ao GitHub em
  `/entrar`, com envio via Resend. O link é de uso único, vale 15 minutos e é
  validado por `POST` em `/api/auth/magic-link/verify`; a resposta é JSON com
  o `returnTo` para o cliente navegar.
- **Migrações `0010_email_challenges` e `0011_email_rate_limits`**: desafios
  por e-mail com hash do segredo, expiração e consumo; contadores de limitação
  por IP/e-mail.
- **Limites e resposta neutra**: 5 pedidos/IP/15 min, 3/e-mail/15 min e
  10/e-mail/h; `429` com `Retry-After`; pedido devolve `202` com mensagem
  igual para e-mails conhecidos e desconhecidos. Um e-mail já associado é
  recusado na verificação com `409 email_em_uso`, sem fusão silenciosa.
- **`/entrar` com formulário de e-mail e confirmação do link**, cabeçalhos
  `no-store`/`no-referrer`, auditoria `email.challenge_requested`,
  `email.challenge_verified` e `email.challenge_rejected`.
- **Testes de rota** para envio, validação, limite, uso único, sessão/cookie e
  conflito de e-mail; documentação técnica e privacidade atualizadas.

## [0.20.1] — 2026-12-19

### Acrescentado

- **Step-up authentication** nas ações sensíveis: desassociar método, terminar
  todas as sessões e apagar conta exigem sessão autenticada nos últimos 15
  minutos. Caso contrário, `403 reauth_required` (JSON) ou redirecionamento
  para `/perfil?erro=reauth`, com sinal claro na UI.
- **Teste de concorrência gateado** para `PostgresIdentityStore.deleteIdentity`
  com `FOR UPDATE`: dois unlinks paralelos com duas identidades, opt-in via
  `RUN_POSTGRES_CONCURRENCY_TEST` + `COMMUNITY_DATABASE_URL`.

### Corrigido

- **Resolução de papel no `/admin`**: usa `handle` quando `login`/`username`
  não estão disponíveis.

## [0.19.0] — 2026-12-19

### Alterado

- Fórum em arquitetura multi-rota (/forum, /forum/node/[nodeId], /forum/novo) e metadados iniciais no PostgresForumStore.

## [0.18.1] — 2026-12-18

### Acrescentado

- **Fórum da turma (`/forum` e `/forum/[slug]`)** com persistência local
  híbrida, sementes iniciais, respostas e alternância de estado resolvido,
  exposto em `/api/forum` e `/api/forum/[slug]`.
- **Pesquisa global ligada ao fórum (`/pesquisar`)**, com suporte ao tipo
  `forum`, indexação em `lib/search-index.ts` e invalidação imediata via
  `revalidatePath` após criação, resposta ou resolução de tópicos.
- **Plano de estudo local e sandbox de comandos.** `StudyChecklist` em
  `/meu-espaco` (com `useSyncExternalStore`), `StudySettingsCard` em
  `/definicoes` para importar/exportar progresso em JSON e
  `LabCommandSandbox` em `/laboratorios`.

### Corrigido

- **Efeitos síncronos no React 19.** Removidos `setState` dentro de
  `useEffect` em `StudyChecklist` e `GlobalSearch` para satisfazer as regras
  do ESLint no `lint-staged`.

## [0.18.0] — 2026-12-17

### Acrescentado

- **Sincronização _local-first_ para progresso e coleções.** O estado no
  browser continua a funcionar de imediato e sincroniza com o servidor
  através de `/api/progresso/sync`, com união aditiva e remoção lógica na
  leitura e coleções, progressão monotónica nos laboratórios e _fallback_
  silencioso quando não há sessão, a base de dados está indisponível ou a
  rede falha.
- **Migração `0004_progresso_e_colecoes`.** Esquema e fusão transacional para
  registar leitura de artigos, progresso de laboratórios e coleções de
  utilizador na base de dados Postgres/Neon, mantendo o suporte a execução
  em memória nos testes automatizados.
- **Resumo de repositório e validação antes do _push_.** Comando
  `npm run repo:summary` para inspecionar contagens de conteúdo e testes e
  comando `npm run check:push` ligado ao _hook_ `pre-push` para garantir
  manifesto e verificações completas antes de enviar alterações.
- **Neon em produção.** Base de dados Postgres gerida (Neon) ligada à
  plataforma: `COMMUNITY_DATABASE_URL` na Vercel, 3 migrações aplicadas
  (`0001_esquema_inicial`, `0002_contas`, `0003_espacos_e_materiais`),
  `npm run db:status` verde. O Anel 2 (contas OAuth GitHub) e o Anel 3
  (espaços fechados) passam a estar **ativos em produção** — o `/entrar`
  deixa de dizer «não disponível» e os espaços aparecem a quem tem convite.
- **CRUD de materiais nos espaços (Anel 3).** Um gestor pode **criar**,
  **editar** (título, texto, publicado) e **apagar** materiais. O `slug` do
  material é **gerado do título** — o campo «Endereço» desapareceu do
  formulário: o leitor escreve texto livre no título, o sistema faz o slug
  (`resolucao-do-exercicio-3`). Slug não editável (não quebra links).
- **Rascunho distinguido de publicado.** Um material rascunho tem borda
  tracejada e badge «Rascunho» — visível ao primeiro olhar. Publicar ou
  despublicar é um clique no form.
- **`neon.ts` na raiz** — política de branches do Neon declarada no projeto:
  branches `dev-*` com TTL de 7 dias e computa até zero. O `neon config plan`
  confirma «No changes». Descreve o estado real, não toca em produção.
- **`lib/personal/collections.test.ts`** — testes para Coleções (criar com
  trim, vazio, cap 50, apagar, renomear, adicionar, duplicado, cap 100,
  remover, `normaliseCollection`, isolamento do estado).

### Mudado

- **Fluxo de _hooks_ e execução de testes.** O _hook_ `pre-commit` passa a
  focar-se no `lint-staged` e a configuração do Vitest desativa o
  isolamento entre ficheiros de teste (`isolate: false`) para acelerar a
  execução local.
- **Documentação técnica e manifesto.** Atualização da documentação de
  estado e de base de dados para refletir a sincronização _local-first_ e a
  migração `0004`, com o manifesto de ficheiros sincronizado.
- **`npm run assets` converte os diagramas de `public/assets/`.** Antes, o
  `gen-diagrams.mjs` só escrevia SVG e os PNGs eram convertidos à mão — o
  que significava que `npm run diagrams` deixava os PNGs velhos. Agora o
  `generate-assets.mjs` varre `public/assets/**/*.svg` e gera o `.png` ao
  lado, com as dimensões que o SVG declara.
- **`npm run db:migrate`, `db:status` e `espaco` carregam `.env.local`
  automaticamente.** A flag `--env-file-if-exists` do Node 22+ (o projeto usa
  24.15) resolve o que o `next dev` já fazia — antes os scripts corriam fora
  do Next e não viam as variáveis. O Neon está operacional localmente: 3
  migrações aplicadas.
- **`.gitignore` limpo:** `.env*` com exceção de `.env.example` (que é o
  contrato — não pode ser excluído); `.neon/`, `.vercel/`, `AGENTS.md`
  ignorados. `docs/MANIFESTO-DE-FICHEIROS.txt` stale removido.
- **`scripts/generate-manifest.mjs`:** `.neon`, `.vercel` e `AGENTS.md` no
  IGNORE. O `next dev` auto-gera `AGENTS.md` em cada arranque, e o `neon
env pull`/`vercel link` criam `.neon/`/`.vercel/` — sem isto, o manifesto
  mudava conforme a última vez que se correu uma ferramenta.

### Corrigido

- **Erro do servidor visível no formulário de material.** Quando a rota
  devolve `400` com `{error: "titulo-invalido"}`, o form mostra o erro real
  (`(titulo-invalido)`) em vez da mensagem genérica «Verifica a ligação».
- **`event.currentTarget` depois do `await`.** Em React, `event.currentTarget`
  só é válido durante a execução **síncrona** do handler. Depois de um
  `await fetch`, é `null` — e `formEl.reset()` apanhava um `TypeError` que
  caía no `catch` e mostrava «não consegui publicar» mesmo quando o POST
  tinha corrido bem. A referência é capturada antes do `await`.
- **`<main>` aninhado no `page.tsx` do espaço.** O `app/layout.tsx` já tem
  `<main id="conteudo">`, e o `/espacos/[slug]` tinha um segundo `<main>` —
  inválido. Corrigido para `<div>`.
- **`lib/db/memory.ts`:** as comparações `>`, `>=`, `<`, `<=` comparavam
  **tudo como string** (por exemplo, `10` contra `9`). Corrigido: números
  comparam-se como números, datas como epoch, o resto como string. O `order by`
  tinha o mesmo problema — corrigido.
- **`wiki/dns-resolucao.png` órfã removida.** Colidia em nome com
  `wiki/redes/dns-resolucao.png` — a que é de facto referenciada.
- **`.gitignore` limpo:** `# Editor swap files` duplicado e `.env.local`
  repetido no fundo.

## [0.17.2] — 2026-12-13

### Acrescentado

- **Coleções («a minha stack») em `/meu-espaco`.** Listas com nome para
  agrupar favoritos por tema — «A minha stack de redes», «Para o exame de
  Linux». Criar, renomear, apagar, adicionar e remover. Tudo no `localStorage`,
  como o resto do estado pessoal; sem conta e sem BD. O `PersonalState` ganha
  `collections: Collection[]` e o contrato `(kind, slug)` mantém-se, por isso
  migrar para a conta é copiar pares.

### Mudado

- **Página inicial orientada a aprender e ensinar.** Os principais botões passam
  a «Começar a aprender» e «Quero ensinar», ligando diretamente à Wiki e ao
  formulário de contribuição.
- **Dependências de desenvolvimento atualizadas.** Next.js passa a 16.5.1,
  `eslint-config-next` a 16.5.1 e Vitest/coverage a 4.1.12. O `npm audit`
  deixou de reportar vulnerabilidades.
- **Progresso de aprendizagem ligado ao browser.** Artigos, recursos,
  laboratórios e projetos passam a ficar no histórico pessoal ao serem
  visitados, e os laboratórios podem marcar preparar, executar e validar.
- **Resumo pessoal na homepage.** «O meu espaço» continua pelo último
  laboratório ou conteúdo visitado e mostra favoritos e laboratórios
  concluídos.
- **Dificuldade preferida nas pesquisas.** A preferência guardada no
  navegador passa a pré-filtrar Wiki, Recursos e Laboratórios, mantendo um
  seletor manual para mudar ou retirar o filtro.
- **Percursos curtos nos laboratórios.** Os cartões mostram três etapas
  ordenadas por categoria e o progresso calculado a partir dos passos guardados
  no browser.
- **Autor e revisão editorial visíveis.** Artigos e laboratórios podem declarar
  autor, revisor e data de revisão no frontmatter. O campo fica vazio até existir
  uma revisão real, evitando atribuir revisores onde não houve revisão.
- **Fila pública de contribuições.** O mural mostra quantos pedidos aguardam
  revisão e a distribuição por tipo, sem publicar títulos, textos ou autores
  de pedidos ainda pendentes.
- **Atualização automática de segurança.** Dependabot passa a verificar
  dependências npm semanalmente e agrupa alterações pequenas. O CI bloqueia
  vulnerabilidades de severidade alta ou crítica.
- **Testes de browser e monitorização.** Playwright cobre navegação principal,
  favoritos e layouts desktop/mobile. Um workflow diário verifica as páginas
  essenciais da implementação publicada.
- **Estado editorial em todas as áreas públicas.** Artigos, laboratórios,
  recursos e projetos mostram autor e o estado da revisão por pares sem inventar
  revisores. Os validadores exigem fontes em artigos, laboratórios e recursos.
- **Cobertura pessoal e segurança no browser.** Os testes passam a validar tema
  claro persistente, menu móvel e os cabeçalhos essenciais de CSP, frame,
  referrer e permissions.
- **Conteúdo técnico expandido.** A Wiki ganhou artigos sobre processos,
  ARP e mensagens de commit. O módulo ganhou laboratórios de processos Linux
  e observação ARP, além dos recursos Windows Terminal e Nmap.

### Corrigido

- **Auditoria de acessibilidade do CI.** O link da marca no cabeçalho deixou de
  usar um nome acessível que contradizia o texto visível. O verificador ignora
  agora o fallback interno `/_global-error`, que o Next gera fora do layout da
  aplicação.
- **Sitemap filtra projetos por `status`**, como os laboratórios. Um projeto
  `Em desenvolvimento` (`plataforma/bitraiz.md`) deixa de ser anunciado ao
  Google, mas continua acessível pelo slug. A página `/projetos` (índice)
  mantém o `noindex` — a regra não mudou.

## [0.17.1] — 2026-12-09

### Acrescentado

- **`npm run check:manifest`** e o modo `--check` do gerador: compara o
  `MANIFESTO-DE-FICHEIROS.txt` com o filesystem e falha se divergirem.
  Entrou no `check:fast`, por isso corre em cada verificação e no CI.
- **ADR-016** — o manifesto verifica-se, não se confia.

### Corrigido

- **O manifesto estava desatualizado desde antes da 0.11.0**: faltavam as
  rotas de conta, de favoritos e de espaços, e ainda listava
  `components/ui/` e o CSS do `MarkdownContent`, apagados na 0.17.0. O
  `precommit` regenerava-o, mas os commits passam com `core.hooksPath=/dev/null`.

## [0.17.0] — 2026-12-09

### Mudado

- **Datas: uma função, não sete.** `formatDate` e `formatDateLong` em
  `lib/date.ts`. As sete cópias locais usavam três fusos horários e tratavam
  uma data inválida de três maneiras.
- **Pesquisa: uma normalização.** `lib/search.ts` com `normalise` e
  `matchesTerms`; a mesma função de sete linhas estava copiada em três
  componentes.
- **Migalhas: uma primitiva.** `.breadcrumb` no `globals.css`, no lugar de
  onze cópias em duas variantes.
- **`components/ui/` apagado.** Card, Badge, StatCard, EmptyState e
  SectionHeader: 76 linhas que nenhuma página importou.
- **`.prose` e `.mdFigure`**: o CSS minificado de uma linha do
  `MarkdownContent` passou a viver no `globals.css`, onde se encontra.
- **`npm run assets`** — o gerador de ícones e da imagem OG tinha nome mas
  nenhum comando.

### Corrigido

- **Aviso de cookies fora do sítio.** `overflow-x: clip` no `<html>` cria um
  contentor de contenção para `position: fixed`; o aviso passou a ser
  posicionado em relação ao documento. O corte horizontal ficou no `<body>`.
- **Figuras sem altura.** `img` do Markdown sem `height: auto` abria uma caixa
  alta e vazia antes de o browser calcular o SVG.
- **`--text-muted`** era usada em três sítios e não existia; passou a
  `--muted`.

### Removido

- Invólucros de `lib/community` (`getContributions`, `getContribution`,
  `setContributionStatus`), `getLabById`, `getWikiArticleById` e sete classes
  CSS sem uso.

## [0.16.0] — 2026-12-09

### Mudado

- **Uma linguagem visual só.** O `globals.css` passou a ter primitivas
  (`.page`, `.panel`, `.field`, `.actionPrimary`, `.display`) e uma escala de
  títulos para todo o site. Antes, o `h1` global era um título de cartaz
  (`clamp(2.7rem, 8vw, 5.4rem)`) aplicado também a `/entrar` e `/perfil`.
- **Cabeçalho em três zonas.** Os oito itens esticavam a barra até o último
  sair do ecrã em 1280px. Os cinco módulos ficam na barra; conta, tema e menu
  ficam à direita. Abaixo de 62rem, um painel desdobrável com a mesma
  navegação, Escape a fechar e o tema lá dentro.
- **Rodapé de quatro colunas**, com espaços e conta em vez de «Contas e fórum
  — sem data» (as contas existem desde a 0.11.0).
- **Aviso de cookies discreto**: 26rem no canto, botões empilhados, em vez de
  uma faixa de 64rem a tapar o conteúdo.
- **Homepage**: cinco cartões de módulo (entra Contribuir), grelha `auto-fit`,
  e a secção final deixou de prometer a comunidade como futura.

### Corrigido

- **`--on-brand`** — a tinta por cima da cor de marca. Faltava: no tema claro,
  um botão `var(--brand)` ficava com texto quase invisível.
- **Telemóvel**: `overflow-x: clip` na raiz e `100dvw` nas larguras. O aviso de
  cookies e a barra de navegação empurravam a página para fora do ecrã.
- **Menu sem efeito de sincronização**: fechar o painel ao mudar de rota deixou
  de ser um `setState` num `useEffect` (renders em cascata) e passou a ser
  estado derivado da rota em que o painel foi aberto.

## [0.15.0] — 2026-12-09

### Acrescentado

- **Espaços fechados** (`/espacos`): uma turma, um curso, um clube. Invisíveis
  por omissão — quem não é membro vê o mesmo que veria se não existissem.
- **Convites** (`/espacos/entrar`), com prazo e limite de usos. Um convite
  usado até ao fim deixa de servir.
- **Materiais em Markdown** dentro de um espaço, com rascunhos que só o gestor
  vê.
- **`npm run espaco`** — criar espaços e gerar convites pela linha de comandos.
- **`Disallow` em `/espacos`** no `robots.txt`, além do `noindex` das páginas:
  um motor que não pode entrar também não pode ver o `noindex`.

### Mudado

- O motor de base de dados em memória aprendeu `default <número>`,
  `set x = x + 1` e `insert … on conflict do nothing` — cada um porque um teste
  real o exigiu, e cada um recusando o que não entende.

## [0.14.0] — 2026-12-09

### Acrescentado

- **Apagar a conta** em `/perfil`: apaga a conta, as sessões, os favoritos e
  os projetos pessoais. As contribuições já publicadas ficam, mas passam a
  dizer «Membro eliminado» e perdem o e-mail.
- **`/api/auth/apagar`** — `POST` com o handle escrito à mão. Apagar uma conta
  não pode ser um clique acidental, e a confirmação não pode ser um `confirm()`
  do browser que se carrega sem ler.
- **A zona de perigo diz o que sai e o que fica** antes do botão, não depois.

### Mudado

- **Política de Privacidade v1.3** — a secção 16 deixou de dizer que «não se
  aplica, porque não existem contas» e passa a descrever o que acontece de
  facto, incluindo o que fica e por quanto tempo.

## [0.13.0] — 2026-12-09

### Acrescentado

- **O botão Guardar escreve na conta**, quando há sessão, e sempre no
  browser. As duas escritas são independentes: falhar a conta não desfaz o
  favorito local.
- **O botão Guardar aparece nos artigos e nos laboratórios**, não só nos
  recursos — eram os dois tipos que a página «O meu espaço» já sabia mostrar
  mas onde não havia como guardar.

### Mudado

- A importação de favoritos em `/meu-espaco` passa a ser a rede de segurança
  e não o caminho principal: para quem guardou antes de ter conta, ou
  enquanto a rede falhava.

## [0.12.0] — 2026-12-09

### Acrescentado

- **Os favoritos do browser passam a poder ir para a conta**, com um botão em
  `/meu-espaco`. A cópia é idempotente e nunca apaga nada: o que está no
  browser fica onde está.
- **`/api/favoritos`** (`GET`, `POST`, `DELETE`) e o contrato
  `FavouriteStore`, para que trocar de armazenamento não toque nas páginas.
- **A secção «Conta» em `/meu-espaco`** mostra o que está na conta e ainda não
  no browser — é o que faz sentido ver ao entrar noutro computador.

### Mudado

- O motor de base de dados em memória aceita `insert … on conflict do
nothing`, que é a forma de dizer «guardar é idempotente» sem uma leitura
  antes.

## [0.11.0] — 2026-12-09

### Acrescentado

- **Entrar com o GitHub** (`/entrar`), com perfil em `/perfil` e terminar
  sessão. Sem passwords: a identidade vem do GitHub, como a ADR-012 decidiu.
- **PKCE e `state` com cookie de rascunho** — um código de autorização
  interceptado não serve para entrar, e o callback só é aceite no browser que o
  pediu.
- **Sessões em tabela** e não JWT: um token revoga-se, e «terminar sessão em
  todo o lado» passa a ser possível.
- **Item Perfil na navegação.**
- **`docs/tecnico/CONTAS.md`** — o que criar no GitHub, que variáveis definir,
  e porquê cada decisão de segurança.

### Mudado

- **O e-mail em `users` passa a opcional** (migração `0002_contas`). O GitHub
  tem contas sem e-mail público e o perfil pode não trazer nenhum: exigi-lo
  tornaria o login impossível para essas pessoas.

### Corrigido

- Um `returnTo` a apontar para fora é saneado ao descodificar, não ao usar — é
  assim que um open redirect deixa de depender de alguém se lembrar.

## [0.10.0] — 2026-12-09

### Acrescentado

- **Uma camada SQL própria** (`lib/db/`): nenhum ficheiro importa `pg` a não
  ser um, e tudo o resto fala com três métodos — `query`, `transaction`,
  `close`. Trocar de motor passa a ser um ficheiro novo.
- **Esquema inicial versionado** — contas, sessões, favoritos, projetos de
  utilizador e contribuições, com índices. As tabelas de contas ficam criadas
  antes de haver contas, para o OAuth não voltar a mexer nas migrações.
- **`npm run db:migrate`** e **`npm run db:status`** — aplicar e ver o estado
  do esquema. Seguro de repetir: a segunda vez não faz nada.
- **Contribuições em Postgres** quando `COMMUNITY_DATABASE_URL` existe. A rota
  deixa de responder `persisted: false` em produção, e nenhuma página muda.
- **Um motor SQL em memória** para os testes: o esquema e os adaptadores
  correm na CI sem servidor nenhum.

### Mudado

- **Os testes de contrato correm contra as duas implementações** — ficheiro e
  Postgres. É isto que prova que trocar de armazenamento não muda o
  comportamento.
- **Os testes deixam de escrever no registo do projeto**: o armazenamento de
  ficheiro aceita um caminho, e os testes usam uma cópia temporária.

### Corrigido

- Um teste que escrevia em `content/contribuicoes.json` deixava contribuições
  inventadas a caminho de um commit.

## [0.9.0] — 2026-12-09

### Mudado

- **O projeto passa a chamar-se BitRaiz.** O nome vivia em 84 ficheiros; agora
  vive em `lib/site.ts` e o resto lê daí. Uma mudança de identidade passa a ser
  uma edição de um ficheiro.
- **Marca no menu e no rodapé** passam a ler `lib/site.ts`. Antes estava escrita
  à mão, partida em duas tags, e sobreviveu a uma substituição global inteira.
- **Repositório renomeado** para `github.com/zubiaks/BitRaiz` (o GitHub mantém o
  nome antigo a redirecionar).
- **Documentos legais na v1.2**: identidade atualizada nos quatro, notas de
  estado corrigidas e registo de versões em cada um. Nenhuma regra, direito ou
  obrigação mudou.

### Acrescentado

- **Importação do estado pessoal** em `/meu-espaco` («Recuperar de um
  ficheiro»), com limite de 1 MB, confirmação antes de substituir e mensagens de
  erro que dizem o que fazer.
- **`lib/site.ts`** — nome, sigla, descrição, autor e chaves de armazenamento num
  só sítio.
- **Migração de chaves de armazenamento**: favoritos, tema e consentimento
  guardados sob o nome antigo continuam a ser lidos, para ninguém perder o que
  tinha. A chave antiga nunca é apagada pelo código.
- **Cartão de partilha e ícone novos** — uma raiz binária, legível a 32 px.

### Corrigido

- O export não tinha import: exportar sem importar é uma cópia de segurança que
  nunca se restaura.
- Notas de estado nos documentos legais presas à v0.5.0, a afirmar que não
  existia tema nem preferências guardadas — deixara de ser verdade na 0.8.1.

## [0.8.1] — 2026-12-09

### Acrescentado

- **Tema claro, escuro e «seguir o sistema»**, escolhido em `/meu-espaco` e
  aplicado antes do primeiro pintar — sem flash escuro a quem escolheu claro.
- **Contraste verificado por teste** (`lib/personal/contrast.test.ts`): 12 pares
  texto/fundo do tema claro, com mínimo AA de 4.5:1.

### Mudado

- **`app/temas.css`**: o tema claro é um bloco de variáveis, não uma cópia do
  CSS. 62 cores fixas passaram a variáveis em 14 ficheiros, para um tema ser
  mesmo uma troca de paleta.
- **`prefers-contrast: more`** e **`forced-colors: active`** passam a ser
  respeitados: o alto contraste do sistema deixa de ser ignorado.

### Corrigido

- Duas cores do tema claro abaixo do mínimo AA: `--subtle` (3.78:1) e
  `--brand`/`--wiki` (4.32:1). Ambas corrigidas para mais de 5:1.

## [0.8.0] — 2026-12-09

### Acrescentado

- **`/meu-espaco`** — favoritos, visto recentemente, progresso de laboratórios,
  preferências, exportação para JSON e botão para apagar tudo. Sem conta.
- **`lib/personal/`** — contrato do estado pessoal e armazenamento de browser.
  Guarda pares `(kind, slug)`, nunca ids de base de dados: migrar para uma conta
  é copiar pares.
- **`FavouriteButton`** com `aria-pressed` e anúncio a leitores de ecrã, já nas
  fichas de recurso.
- Item de navegação **O meu espaço**.

### Mudado

- **`PersonalProvider`** — o estado real é lido depois da hidratação, por evento
  do browser; o primeiro render é sempre vazio para não divergir do HTML
  estático.

## [0.7.0] — 2026-12-09

### Acrescentado

- **`docs/tecnico/VISAO-COMUNIDADE.md`** — plano da comunidade: base de dados,
  esquema inicial, autenticação, favoritos, projetos de utilizadores e critérios
  de aceitação de cada passo.
- **`lib/community/`** — interface `ContributionStore`, implementação de
  ficheiro, fábrica e funções públicas. Mudar de armazenamento passa a ser um
  ficheiro novo e uma linha na fábrica.
- **8 testes de contrato** contra a fábrica: são a garantia para o Postgres
  futuro.

### Mudado

- **`lib/contributions.ts`** passa a ter só tipos e validação, sem `server-only`,
  e por isso testável diretamente.

## [0.6.1] — 2026-12-09

### Acrescentado

- **`npm run check:futuro`** — verificador de dívida técnica: promessas sem
  data, placeholders mortos, contagens à mão e TODO esquecidos. Corre dentro de
  `check:fast`.
- **`npm run revisao`** — fila de revisão local para aceitar, arquivar ou
  reabrir contribuições.
- **`docs/tecnico/DECISOES-ARQUITETURA.md`** — ADRs que registam o que se
  decidiu, porquê e como se reverte.

### Corrigido

- As quatro áreas deixam de dizer «volta em breve» no estado vazio.

## [0.6.0] — 2026-12-09

### Acrescentado

- **`/contribuir`** — formulário sem contas para erros, correções, sugestões e
  propostas de artigo, com honeypot, limite de frequência e validação dupla.
- **`/contribuir/mural`** — as contribuições aceites, com o nome indicado e sem
  email.
- **`POST /api/contribuicoes`** — valida e regista envios. Em produção responde
  `persisted: false` e pede para enviar também por email.
- Item **Comunidade** no cabeçalho.
- **`docs/COMUNIDADE.md`** — modelo, regras de validação, privacidade e a
  condição para abrir contas e fórum.

## [0.5.10] — 2026-12-09

### Mudado

- Etiqueta «Brevemente» removida do item Projetos: um item de navegação que
  promete o futuro é uma promessa sem data.
- Ficha do projeto reescrita: o que a plataforma faz hoje, as decisões técnicas
  e a decisão de **não** abrir contas, perfis, fórum e espaços privados sem
  tração que os justifique.
- **Regulamento v1.1**: o artigo 1 separa o que a plataforma disponibiliza do
  que está previsto; as referências a datas futuras saem dos restantes
  documentos legais.

## [0.5.9] — 2026-12-09

### Acrescentado

- **`lib/projects.ts`** — loader com validação de `id` único, estado, datas e
  frontmatter obrigatório.
- **`/projetos`** passa de placeholder a listagem real, e
  **`/projetos/[...slug]`** ganha página de detalhe com JSON-LD.
- Primeiro projeto publicado: a própria plataforma.

### Mudado

- `noindex` removido e `/projetos` retirado de `robots.txt`; entra no sitemap.

## [0.5.8] — 2026-12-09

### Mudado

- **20 recursos reescritos**: tabela de características, «para quem é útil» (com
  quem **não** é), pontos fortes com consequência prática, limitações com
  mitigação concreta, alternativas com critério e instalação com comandos verificáveis.
- Conteúdo concreto em vez de genérico: o `.ppk` do PuTTY, o `^M` que quebra
  scripts, a licença do Docker Desktop, o Snap no Ubuntu, o SELinux no Fedora.

## [0.5.7] — 2026-12-09

### Acrescentado

- **`npm run check:a11y`** audita as páginas do build e corre dentro de
  `npm run check`.
- **`app/global-error.tsx`** — fronteira de erro com `lang="pt-PT"` e tema.

### Corrigido

- Dois `<main>` nas páginas 404 e de erro.

## [0.5.6] — 2026-12-09

### Corrigido

- Handle `@camadazero` removido da metadata do X: a conta não existia.

### Mudado

- Ícones e cartão de partilha regenerados a partir dos SVG de origem.
- Checklist de lançamento revisto, com o que falta e porque falta (GA4, Search
  Console).

## [0.5.5] — 2026-12-09

### Acrescentado

- **`npm run diagrams`** (`scripts/gen-diagrams.mjs`) — 8 diagramas técnicos
  gerados em SVG e PNG na paleta do site.

### Mudado

- **15 artigos da wiki revistos**: tabelas com critério, consequência e
  alternativa em vez de listas vagas.
- Imagens antigas recomprimidas de ~1,7 MB para ~0,4 MB cada.

## [0.5.4] — 2026-12-09

### Mudado

- **11 laboratórios revistos**: sai o texto genérico partilhado, entra conteúdo
  específico de cada um, com explicação e resultado esperado por comando e
  mensagens de erro reais.
- Novas secções `## O que aprendeste` e `## Fontes` em todos.

### Corrigido

- Rigor técnico: `Set-Content -Encoding utf8` no Git 001, `apt remove` mantém
  ficheiros de configuração, `git branch -d` como proteção, `ipconfig /all` com
  a linha real de cada parâmetro.

## [0.5.3] — 2026-12-08

### Acrescentado

- **`tests/internal-links.test.ts`** — links, imagens, artigos órfãos e âncoras.

### Corrigido

- 21 links internos partidos em 9 artigos da wiki (slug com categoria).
- Sitemap sem `README`/`TEMPLATE-*`/laboratórios não publicados; `robots.txt`
  sem `Host`.
- Âncoras com hífen e índices do Regulamento.

### Mudado

- As rotas legais renderizam `docs/legal/*.md` em vez de um aviso: uma só fonte.
- A homepage lê a versão de `package.json`.

## [0.5.2] — 2026-12-08

### Acrescentado

- **`lib/loader-utils.ts`** — `shouldIgnoreFile` e `matchesReference`
  partilhados por wiki, recursos e laboratórios.
- Testes de frontmatter sobre `content/`: campos obrigatórios, datas, IDs,
  referências cruzadas e ciclos.
- **CI no GitHub Actions** a correr `npm run check` em `main` e em PRs.

### Corrigido

- Falsos positivos de `matchesReference` (`lab-1` a apanhar `lab-11`).

## [0.5.1] — 2026-12-06

### Acrescentado

- Listagem de laboratórios com pesquisa, filtros e percursos por categoria.
- Rota de detalhe com pré-requisitos, conteúdo relacionado e próximo
  laboratório, com JSON-LD `LearningResource`.

## [0.5.0] — 2026-12-06

### Mudado

- Homepage redesenhada com dados reais e identidade por módulo.
- Sistema de tokens em `globals.css`: um só sítio para as cores.
- SEO por página (canonical, OpenGraph, Twitter) e JSON-LD nas rotas dinâmicas e
  de listagem.
- ISR (`revalidate`) nas listagens, `cache()` nos loaders de detalhe.

### Corrigido

- `formatDate` timezone-safe, `makeMatcher` e o filtro de publicados.

## [0.4.1] — 2026-12-05

### Acrescentado

- **`lib/labs.ts`** com páginas de listagem e de detalhe.

## [0.4.0] — 2026-12-04

### Acrescentado

- Cinco componentes UI: `Badge`, `Card`, `EmptyState`, `SectionHeader`,
  `StatCard`.
- Estrutura preparada para Laboratórios e Projetos.

## [0.3.1] — 2026-12-04

### Mudado

- Estilos globais migrados para CSS Modules por componente e página;
  `globals.css` reduzido ao essencial.

## [0.1.4] — 2026-12-03

### Acrescentado

- Aplicação Next.js modular, com página inicial responsiva e acessível.
- Regulamento, Código de Conduta e políticas.
- Consentimento de cookies com escolha granular e Google Analytics 4 opcional.

## Antes de 0.5.2

Estas versões estão descritas aqui mas **não têm tag no git**: o histórico
começa em 0.5.2, quando o projeto passou a ter CI. As entradas ficam porque
dizem o que foi feito, não porque se possa voltar a elas. Ver
`git log --reverse`.

[Não publicado]: https://github.com/zubiaks/BitRaiz/compare/v0.18.1...HEAD
[0.18.1]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.18.1
[0.18.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.18.0
[0.17.2]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.17.2
[0.17.1]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.17.1
[0.17.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.17.0
[0.16.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.16.0
[0.15.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.15.0
[0.14.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.14.0
[0.13.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.13.0
[0.12.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.12.0
[0.11.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.11.0
[0.10.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.10.0
[0.9.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.9.0
[0.8.1]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.8.1
[0.8.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.8.0
[0.7.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.7.0
[0.6.1]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.6.1
[0.6.0]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.6.0
[0.5.10]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.10
[0.5.9]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.9
[0.5.8]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.8
[0.5.7]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.7
[0.5.6]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.6
[0.5.5]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.5
[0.5.4]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.4
[0.5.3]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.3
[0.5.2]: https://github.com/zubiaks/BitRaiz/releases/tag/v0.5.2
