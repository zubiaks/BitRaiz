# Roadmap

Versão atual: **0.32.1** (ver [ESTADO-ATUAL.md](./ESTADO-ATUAL.md)).
Última atualização: 2026-12-30.

## 0.32.2 — publicado · Loja de recompensas, pontos gastáveis e tema ambar

- **Sistema de pontos:** karma (reputação permanente) separado de `points` (saldo gastável). Migration `0036_user_points_rewards` adiciona a coluna `points` e as tabelas `point_transactions`, `rewards` e `user_reward_redemptions`. Helper `awardPointsAndKarma` em `lib/auth/points.ts` premia criar tópico (+5/+1), responder (+2/+1) e resposta marcada como solução (+10/+5), sem falhar a ação principal.
- **Loja (`/loja`):** visível a partir do rank Colaborador (10+ karma). API `GET /api/rewards` e `POST /api/rewards/redeem` validam saldo, debitam pontos e registem transação/resgate. `scripts/seed-rewards.mjs` insere as recompensas iniciais (incluindo `tema_ambar` 500 pts e pack `pack_camada_zero` 300 pts).
- **Packs de smiles extensíveis:** `lib/smiles.ts` com `SMILEY_PACKS`, desbloqueio por `localStorage` e secção "Loja (desbloqueado)" no `EmojiPickerPopover`.
- **Tema ambar:** renomeado de "noite"; visível apenas para administradores (filtragem por `role` no `ThemeToggle`). Seletor de fundos de página (`PageBackgroundsSelector`) em `/definicoes` guarda claro/escuro/ambar em `localStorage`.
- **Navegação:** nova área `loja` em `lib/area.ts` / `areaIcons.tsx` e link no `SiteHeader`.

## 0.32.1 — publicado · Correção de alinhamento da lista de tópicos do fórum

- **Fórum:** colunas `Respostas`, `Vistas` e `Última mensagem` da lista de tópicos (`ThreadRow`) alinhadas cada uma na sua célula do grid.

## 0.32.0 — publicado · Conta, login e estado do fórum

- **Texto de login em /meu-espaco:** "Entrar com o GitHub" → "Entrar (GitHub, Google, e-mail ou passkey)", refletindo as várias opções de autenticação disponíveis.
- **Validação de e-mail nas contribuições:** `POST /api/contribuicoes` rejeita e-mail sem `@`/domínio; `lib/contributions.ts` limpa e-mails inválidos antes de guardar.
- **CI:** testes de browser (Playwright) salta em ambiente CI (sem display gráfico no runner do GitHub Actions), eliminando falsos positivos.
- **Deploy:** Vercel produção READY.

## 0.31.1 — concluído (não publicado) · Limpeza de uploads e eliminação de mídia

- **Uploads de fórum:** migração `0026_media_uploads` regista `key`, `user_id`, `status` (`pending`, `attached` ou `orphaned`), `url`, `created_at` e `attached_at`. `POST /api/forum/[slug]` e a confirmação do upload marcam as imagens como `attached`; o cron semanal `/api/media/cleanup` apaga uploads `pending` com mais de 24 horas. Uploads órfãos são apagados com a conta.
- **Apagar a conta:** `eraseAccount` apaga avatar, assinatura, uploads `pending`/`orphaned` e os respetivos objetos de armazenamento; preserva as imagens já publicadas no fórum, que fazem parte do conteúdo. `/api/auth/apagar` audita `mediaFilesDeleted` e `mediaUploadsDeleted`; `/perfil` explica o que apaga o que.
- **Testes e verificação:** teste de regressão com armazenamento em memória confirma 4 objetos e 2 registos apagados e a preservação de anexos. A suíte completa passa com 1040 passados e 1 ignorado; `typecheck`, `build` e `check:a11y` passam (o script de acessibilidade analisa 0 páginas por limitação conhecida).

## 0.31.0 — concluído · Leituras de tópico do fórum e selo "Novo"

- **Leituras de tópico do fórum:** migração `0021_forum_thread_reads` cria `forum_thread_reads (user_id, thread_slug, last_read_at)` com chave composta. `POST /api/forum/reads` regista a leitura com `SLUG_RE` e `401` fail-closed. `eraseAccount` remove as leituras do utilizador (campo `threadReadsDeleted`).
- **Selo "Novo":** em `/forum`, mostra o selo **Novo** ao lado do tópico quando `lastActivityAt > lastReadAt` para utilizador autenticado. Ao abrir um tópico em `/forum/[slug]`, regista automaticamente a leitura.

## 0.30.0 — concluído · Identidade visual, presença online e perfil rico

- **Identidade visual do fórum:** logótipo na barra de navegação de `/forum`, cores de marca consistentes e `AuthorAvatar` com inicial do autor ao lado de cada tópico e resposta.
- **Presença online:** migração `0019_forum_presence` cria `presence_sessions (session_key, user_id, last_seen_at)`. `GET/POST /api/forum/presenca` devolve a contagem de registados e visitantes e regista/renova a sessão de presença. `PresenceHeartbeat` envia POST a cada 60–90s apenas quando o separador está visível. Barra de rodapé em `/forum` mostra "Quem está online: N registado(s), M visitante(s)".
- **Perfil rico em /definicoes:** migração `0020_member_profile_extras` acrescenta `avatar_url`, `bio` e `signature` à tabela `users`. `AuthUser` expõe `bio` e `signature`; `toAuthUser` popula-os. `eraseAccount` limpa `avatar_url`, `bio` e `signature` (campo `profileExtrasCleared`).

## 0.29.0 — concluído · Guardados (_Bookmarks_) de tópicos

- **Guardados (_Bookmarks_) de tópicos:** migração `0018_forum_bookmarks` cria `forum_thread_bookmarks (user_id, thread_slug, created_at)` com chave composta. API `GET/POST/DELETE /api/forum/bookmarks` com validação manual de `SLUG_RE`, `401` fail-closed, `Cache-Control: no-store` e respostas idempotentes. Componente `BookmarkToggle` ao lado de `ThreadMuteToggle` em `/forum/[slug]` (mesmo padrão de prop `authenticated` do servidor para evitar _fetch_ `401`). Apagamento em cascata no `eraseAccount` (campo `bookmarksDeleted`).

## 0.28.0 — concluído · Edição e apagamento lógico pelo autor

- **Edição e apagamento lógico pelo autor:** migração `0017_forum_author_edit` acrescenta `edited_at` e `deleted_by_author_at` a `forum_threads` e `forum_replies`. `PATCH /api/forum/[slug]` edita título/corpo; `DELETE /api/forum/[slug]` faz remoção lógica (soft-delete). Ambos protegidos por autoria (`authorId === session.user.id`) ou moderação (`forum:moderate`), bloqueados em tópicos `locked`, com `401`/`403` fail-closed e `Cache-Control: no-store`. Equivalentes para respostas em `PATCH`/`DELETE /api/forum/[slug]/[replyId]`.
- **UI de autor no tópico:** `ThreadAuthorActions` em `/forum/[slug]` com botões "Editar" (formulário inline) e "Remover", selo "Editado" e placeholder neutro para conteúdo removido pelo autor. Estilos inline, validação manual, `aria-live` para erros e `router.refresh()` após guardar.

## 0.27.1 — concluído · Polimentos mínimos (links diretos e âncora de resposta)

- **Links diretos nas preferências:** tópicos silenciados em `NotificationPreferences` renderizam como `<Link href="/forum/${slug}">` para navegação direta ao tópico, mantendo o botão de reativar ao lado. Mensagem explícita de estado vazio quando não há tópicos silenciados e feedback `role="status"` em falha de `PATCH`.
- **Âncora de resposta na auditoria:** `AuditoriaSection` renderiza link direto para `/forum/${threadSlug}#reply-${replyId}` quando o evento tem `threadSlug` e `replyId` nos metadados; sem `replyId`, mantém o link simples para `/forum/${threadSlug}`.

## 0.27.0 — concluído · Painel de preferências de notificação

- **Painel de preferências de notificação:** `NotificationPreferences` em `/definicoes` expõe toggles globais (respostas, menções, moderação) e lista de tópicos silenciados com botão de reativar. `GET /api/forum/notificacoes/preferencias` devolve sempre `mutedThreads` e deriva `isThreadMuted`; `PATCH` atualiza preferência global ou silenciamento de tópico (`threadSlug` + `muted`), fail-closed em `401` e erros de rede. `NotificationPreferences.test.tsx` cobre 401, carregamento de estados, PATCH de preferência e reativação de tópico silenciado.

## 0.26.0 — concluído · Confiança operacional e de privacidade

- **Apagamento de conta seguro:** testes de regressão de `eraseAccount` validam que `forum_thread_mutes` e `forum_notification_preferences` ficam a zero linhas para o utilizador eliminado (`preferencesDeleted` / `mutesDeleted`) e permanecem intactos para terceiros.
- **Auditoria coberta:** testes de `GET /api/admin/auditoria` cobrem filtros combinados (`action`, `actorUserId`, `threadSlug`, `from`/`to`), exportação CSV/JSONL restrita ao allowlist (zero PII), `401`/`403` fail-closed e `Cache-Control: no-store` em todas as respostas.
- **ThreadMuteToggle sem sonda de 401:** aceita `authenticated` do Server Component para evitar o _fetch_ de sonda quando não há sessão — sem _flicker_ nem pedido redundante entre tópicos.

## 0.25.0 — concluído · Preferências de notificação, pesquisa enriquecida e auditoria exportável

- **Preferências de notificação e mute:** `forum_notification_preferences` (reply/mention/moderation) e `forum_thread_mutes` (silenciar tópico) via migração `0016_forum_notification_prefs`. `GET`/`PATCH /api/forum/notificacoes/preferencias`. `dispatchReplyNotifications` respeita preferências e mutes.
- **Pesquisa enriquecida:** `author`, `limit` (1–50), `offset` em `GET /api/forum` com `{ threads, total, hasMore, filters }`. Filtro por autor, busca em título/corpo/autor, paginação.
- **Auditoria em /admin:** `GET /api/admin/auditoria` com filtros `action`, `actorUserId`, `threadSlug`, `from`, `to`. Exportação CSV/JSONL com allowlist sem PII. Secção de UI com tabela, filtros, exportação e link direto da fila de moderação.

## 0.24.0 — concluído · authorId nos tópicos do fórum e notificações de resposta corretas

- **`authorId` nos tópicos:** a coluna `author_id` (existente desde `0005_forum`) é agora preenchida com `user.id` do utilizador autenticado ao criar um tópico em `POST /api/forum`. Opcional na leitura (`authorId?: string | null`) e nullable na BD, sem impacto em tópicos legados nem sementes.
- **`dispatchReplyNotifications` com `threadAuthorUserId` real:** usa `thread.authorId ?? ""`, pelo que autores de tópicos novos recebem notificação `kind: "reply"` ao receber uma resposta. Tópicos sem `authorId` continuam sem notificação falsa.

## 0.23.0 — concluído · Consolidação do núcleo de fórum e moderação

- **Higiene de CI:** `crypto.randomUUID` mockado em `identities/route.test.ts` para eliminar flake por colisão aleatória de UUID.
- **Notificações completas:** `findUserByHandle` no `AuthStore` + `PostgresAuthStore`; `POST /api/forum/[slug]` resolve `@handle` de verdade via `getAuthStore()` + `findUserByHandle` no `resolveUserIdsByHandle`.
- **Moderação inline:** `ForumModerationActions` em `/forum/[slug]` para `forum:moderate` — bloquear/desbloquear tópico e ocultar/restaurar resposta via `POST /api/admin/moderacao`, com `router.refresh()` após cada ação.
- **Sanitização de replies ocultas:** Server Component substitui `body` por `""` para não-moderadores; moderador vê conteúdo original + aviso discreto; âncoras `#reply-${id}` mantidas.

## 0.22.1 — concluído · Notificações de resposta e menção no fórum

- **`dispatchReplyNotifications`:** após persistir uma resposta em `POST /api/forum/[slug]`, gera notificação `reply` para o autor do tópico e `mention` para utilizadores `@handle` mencionados (máximo 5, deduplicado, nunca notifica o próprio autor).
- **`GET /api/forum/notificacoes`:** lista notificações do utilizador autenticado com `unreadOnly` e `limit`, devolve `unreadCount`. `Cache-Control: no-store`.
- **`POST /api/forum/notificacoes/ler`:** marca uma notificação específica ou todas como lidas. `Cache-Control: no-store`.
- **Testes:** `lib/forum/notify-reply.test.ts` e `app/api/forum/notificacoes/route.test.ts`.

## 0.22.0 — concluído · Notificações, denúncias e moderação do fórum

- **Notificações in-app:** `forum_notifications` avisa sobre respostas a
  tópicos que segue e menções `@handle`, com índice `(user_id, read_at,
created_at desc)` para a badge de não lidas.
- **Denúncias:** `forum_reports` permite denunciar tópicos e respostas,
  protegendo a identidade de quem denuncia (`reporter_user_id` anonimizado
  em `eraseAccount`).
- **Migração `0014_forum_notifications_moderation`:** tabelas e índice,
  compatível com `MemoryDialect` e Postgres/Neon.
- **Stores:** implementações em memória e Postgres, expostas por
  `getForumNotifications()`.
- **Auditoria:** eventos `forum.notification_*`, `forum.report_*`,
  `forum.thread_locked`, `forum.reply_hidden/restored` com target types
  `forum_notification` e `forum_report`.
- **`eraseAccount`:** apaga notificações do utilizador e anonimiza o autor
  das denúncias, preservando o histórico de moderação.

## 0.21.5 — concluído · Exportação UI e limpeza pós-login

- **Botão de exportação de dados em `/definicoes`:** `AccountSecurity.tsx`
  oferece descarregar o snapshot JSON da conta (`GET /api/auth/exportar`) com
  feedback claro quando é preciso reautenticar (step-up de 15 minutos).
- **Limpeza oportunista após login:** `pruneExpiredData()` é acionada (fire and
  forget) ao concluir login via GitHub, magic-link e OTP, para que sessões e
  desafios expirados não cresçam indefinidamente.

## 0.21.4 — concluído · Ciclo de vida da conta

- **Exportação de dados (JSON):** `GET /api/auth/exportar` autenticado e com
  step-up (sessão < 15 min). Devolve perfil, identidades ligadas, sessões ativas,
  eventos de auditoria e contribuições — sem segredos, hashes nem chaves públicas.
- **Limpeza oportunista:** expurgo de `sessions`, `auth_sessions`,
  `account_link_challenges`, `auth_email_challenges`, `webauthn_challenges`
  expirados e códigos de recuperação já consumidos, com contadores auditados em
  `audit_events` (`session.expired_pruned`). Índices de expiração na migração
  `0013_indices_expiracao`.
- **Alertas de segurança por e-mail:** notificações em eventos críticos — novo
  método de entrada associado (`nova_identidade`), revogação global de sessões
  (`sessoes_revogadas`) e regeneração de códigos de recuperação
  (`codigos_recuperacao_regenerados`). Envio via Resend, falha silenciosa se não
  configurado.
- **Migração `0013_indices_expiracao`:** índices `auth_sessions_expires_idx`,
  `account_link_challenges_expires_idx` e `webauthn_challenges_expires_idx`
  para varreduras eficientes por expiração.

## 0.21.3 — concluído · Passkeys / WebAuthn + códigos de recuperação

- **Passkeys / WebAuthn** como segundo método de entrada: registo de credencial
  ligada ao utilizador autenticado, autenticação com desafio de uso único,
  remoção de credencial e deteção de credenciais clonadas via `sign_count`.
- **Códigos de recuperação de uso único:** geração de 10 códigos, consumo
  atómico, guardados apenas como hash (`SHA-256`).
- **Step-up para passkeys:** `purpose = "step_up"` no desafio WebAuthn, aceito
  pelo guard de `< 15 min` em ações sensíveis.
- **Migração `0012_webauthn_recovery_codes`:** tabelas
  `webauthn_credentials`, `webauthn_challenges` e `recovery_codes`, com
  limpeza explícita em `eraseAccount`.
- **UI em `/definicoes`:** botão "Associar passkey" e secção de códigos de
  recuperação.
- **Limpeza:** aviso do ESLint em `AccountSecurity.tsx`. A 0.21.4 fica o ciclo
  de vida da conta (limpeza de sessões/desafios expirados, exportação JSON,
  avisos por e-mail em eventos críticos).

## 0.21.2 — concluído · Ligação explícita de contas

- **Associar novo método de entrada** a partir de `/definicoes`, sem fusão
  silenciosa nem auto-margem entre utilizadores diferentes.
- **Step-up auth na ligação:** `/api/auth/link/challenge` exige sessão
  autenticada nos últimos 15 minutos; caso contrário, `403 reauth_required`.
- **Verificação de posse do e-mail:** para provedores de e-mail, a ligação exige
  código OTP de 6 dígitos enviado para o endereço alvo, consumido antes de
  criar a linha em `auth_identities`. Código errado ou ausente → `409`.
- **Auditoria:** `link.challenge_created`, `link.challenge_completed`,
  `link.challenge_expired` e `identity.linked` em `audit_events`.
- **UI em `/definicoes`:** botão "Associar novo método" no `AccountSecurity`
  com fluxo de e-mail + OTP, tratamento de `403` e `409`, cancelamento.
- **Testes de rota** para step-up guard, desafio de e-mail com OTP, conclusão
  com e sem código, e registo de auditoria. A 0.21.3 fica a passkeys/recovery.

## 0.21.1 — concluído · Login por código (OTP)

- **Entrada por código de 6 dígitos** em `/entrar`, com Resend e validação por
  `POST`. O código vale 10 minutos, é de uso único e recusa-se após 5 tentativas
  erradas.
- **Rotas `/api/auth/otp` e `/api/auth/otp/verify`**: pedido com resposta neutra
  `202` e limites por IP/e-mail; verificação que consome o desafio, cria a
  sessão e devolve o `returnTo`, com `409 email_em_uso` sem fusão silenciosa.
- **UI em `/entrar`** com seletor “Por link” / “Por código” e formulário OTP em
  dois passos, incluindo “pedir outro código” e erros de limite/conflito.
- **Migrações reutilizadas** (`0010_email_challenges` e `0011_email_rate_limits`)
  com o canal `otp` e o contador de tentativas.
- **Testes de rota** para envio, validação, limite, uso único, bloqueio após
  muitas tentativas e conflito de e-mail. A 0.21.2 fica a ligação explícita de
  contas.

## 0.21.0 — concluído · Login por link (magic link)

- **Entrada por e-mail em `/entrar`** como alternativa ao GitHub, com Resend
  e um link de uso único. O link vale 15 minutos, é consumido na verificação
  (`POST`) e devolve JSON para o cliente navegar, sem redirecionar no servidor.
- **Migrações `0010_email_challenges` e `0011_email_rate_limits`** — desafios
  por e-mail (hash do segredo, expiração, consumo) e contadores de limitação.
- **Limites por IP e por e-mail**: 5/15 min por IP, 3/15 min por e-mail e
  10/h por e-mail; `429` com `Retry-After`.
- **Resposta neutra ao pedido**: `202` com a mesma mensagem para e-mails
  conhecidos e desconhecidos; um e-mail já associado recebe `409 email_em_uso`
  na verificação, sem fusão silenciosa nem auto-ligação.
- **`/entrar` atualizado** com formulário de e-mail, confirmação do token e
  cabeçalhos `no-store`/`no-referrer`; auditoria `email.challenge_*`.
- **Testes de rota** para envio, validação, limite por e-mail, uso único,
  sessão/cookie e e-mail já em uso. A 0.21.1 acrescentou o OTP; a 0.21.2
  a ligação explícita de contas.

## 0.20.1 — concluído · Step-up auth e concorrência no Postgres

- **Step-up authentication** nas ações sensíveis: desassociar método, terminar
  todas as sessões e apagar conta exigem sessão autenticada nos últimos 15
  minutos; caso contrário, `403 reauth_required` (JSON) ou redirecionamento
  para `/perfil?erro=reauth`, com sinal claro na UI.
- **Teste de concorrência gateado** para `PostgresIdentityStore.deleteIdentity`
  com `FOR UPDATE`: dois unlinks paralelos com duas identidades, opt-in via
  `RUN_POSTGRES_CONCURRENCY_TEST` + `COMMUNITY_DATABASE_URL`.
- **Correção de papel no `/admin`**: resolução por `handle` quando
  `login`/`username` não estão disponíveis.

## 0.18.1 — concluído · Fórum da turma, pesquisa global e plano de estudo local

- **Fórum da turma (`/forum` e `/forum/[slug]`)**: persistência local híbrida, sementes iniciais, respostas, alternância de estado resolvido e rotas `/api/forum` e `/api/forum/[slug]`.
- **Pesquisa global ligada ao fórum (`/pesquisar`)**: suporte ao tipo `forum`, indexação em `lib/search-index.ts` e invalidação imediata via `revalidatePath` após criação, resposta ou resolução de tópicos.
- **Plano de estudo local e sandbox de comandos**: `StudyChecklist` em `/meu-espaco` (com `useSyncExternalStore`), `StudySettingsCard` em `/definicoes` para importar/exportar progresso em JSON e `LabCommandSandbox` em `/laboratorios`.
- **Efeitos síncronos no React 19**: remoção de `setState` dentro de `useEffect` em `StudyChecklist` e `GlobalSearch` para conformidade com o ESLint no `lint-staged`.

## 0.18.0 — concluído · Gestão de materiais nos espaços e renderização Markdown

- **CRUD completo de materiais nos espaços** (Anel 3): criar, editar e apagar materiais por gestores, com geração automática de _slug_ a partir do título e estado de rascunho/publicado (`published`).
- **Renderização Markdown nos materiais**: `SpaceMaterialsClient` passa a usar `MarkdownContent` em vez de bloco de texto cru, com destaque visual para itens em edição e filtros por tipo no Mural da comunidade.
- **Autorização garantida na camada de armazenamento** (`membership` + `role` verificados em cada pedido).

## 0.17.2 — concluído · Coleções locais e consolidação

- **Coleções no `/meu-espaco`**: organização privada de favoritos no browser, com exportação e importação incluídas.
- **Alinhamento documental e de manifesto**: sincronização de metadados e verificações automáticas.

## 0.17.1 — concluído · O manifesto que mentia

`MANIFESTO-DE-FICHEIROS.txt` dizia-se gerado e estava desatualizado desde
antes da `0.11.0`: faltavam as rotas de conta, de favoritos e de espaços, e
ainda listava `components/ui/`, apagado na `0.17.0`.

- `npm run check:manifest` — compara o manifesto com o filesystem e falha
  se divergirem, dizendo o que falta e o que sobra.
- Entrou no `check:fast`, portanto corre em cada verificação e no CI.
- O hook de pré-commit continua a regenerá-lo (ADR-016).

## 0.17.0 — concluído · Tirar o que não se usa, juntar o que estava partido

Uma limpeza: nada de novo à vista, tudo menos para manter.

- Uma função de datas (`formatDate` / `formatDateLong` em `lib/date.ts`).
  Estava reimplementada em sete sítios, com três fusos diferentes e três
  maneiras de tratar uma data inválida.
- Uma normalização de pesquisa (`lib/search.ts`): minúsculas e sem
  acentos, em três componentes.
- Uma primitiva de migalhas (`.breadcrumb`): estava copiada em onze
  folhas de estilo, em duas variantes.
- `components/ui/` apagado — 76 linhas de cartões e etiquetas que
  ninguém importou desde a primeira versão.
- CSS minificado de uma linha (`MarkdownContent`) dissolvido em
  `.prose` e `.mdFigure`, onde se consegue encontrar.
- Código morto fora: três invólucros em `lib/community`, dois
  `getBy…` e sete classes CSS que nenhum componente usava.
- `--text-muted` não existia (três usos); passou a `--muted`.
- `html { overflow-x: clip }` criava um contentor de contenção e o aviso
  de cookies passou a ser posicionado em relação ao documento em vez da
  janela. O corte foi para o `body`.
- Figuras do Markdown com `height: auto`: sem ele o diagrama abria uma
  caixa alta e vazia.

## 0.16.0 — concluído · Uma linguagem visual, não sete

Oito secções na barra não cabiam: em 1280px a última saía do ecrã. E cada
página tinha inventado a sua própria escala de títulos, altura de botão e
largura de leitura.

- `globals.css` com primitivas: `.page`, `.pageNarrow`, `.panel`, `.stack`,
  `.field`, `.actionPrimary`, `.actionSecondary`, `.note`, `.display`. Uma
  escala de títulos para o site todo.
- Cabeçalho em três zonas — marca, módulos, conta + tema + menu — e um
  painel desdobrável abaixo de `62rem`. Os oito itens continuam acessíveis.
- Rodapé de quatro colunas, com os sítios que existem (espaços, conta) em
  vez de «Contas e fórum — sem data».
- Aviso de cookies discreto (`26rem` no canto) em vez de uma faixa de `64rem`.
- `--on-brand`: a tinta por cima da cor de marca, que faltava ao tema claro.
- `overflow-x: clip` na raiz e `100dvw` nas larguras: o telemóvel deixa de
  deslizar para o lado.

## 0.15.0 — concluído · Anel 3: espaços fechados

A primeira peça que não existe para todos. Um espaço é uma turma, um curso, um
clube: invisível por omissão, verificado em cada pedido.

- Migração `0003_espacos_e_materiais` — `spaces`, `space_members`,
  `space_invites`, `space_materials`.
- `lib/spaces/` — tipos, contrato e implementação. Todos os métodos
  recebem `userId`: a verificação de pertença não é uma escolha do chamador.
- `/espacos` e `/espacos/[slug]` — a lista dos teus espaços e o
  espaço em si, com materiais em Markdown.
- `/espacos/entrar` — um convite abre a porta. `POST`, não `GET`: um link
  de e-mail acaba num scanner de correio.
- `npm run espaco` — criar espaços e gerar convites pela linha de comandos,
  em vez de uma página de administração que é superfície de ataque permanente
  para uma tarefa que acontece duas vezes por semestre.
- `robots.ts` — `Disallow` em `/espacos`, `/perfil` e `/api/`.

## 0.14.0 — concluído · Apagar a conta

O direito que a Política de Privacidade já prometia, exercido por quem o tem.

- `eraseAccount` — conta, sessões, favoritos e projetos pessoais saem;
  contribuições publicadas ficam com «Membro eliminado» e sem e-mail.
- `/api/auth/apagar` — `POST` com o handle escrito à mão, porque apagar
  uma conta não pode ser um clique acidental.
- Zona de perigo em `/perfil` — diz o que sai, o que fica e porquê, antes
  do botão.
- Política de Privacidade v1.3 — a §16 passa a descrever o que existe.

## 0.13.0 — concluído · Guardar escreve nos dois sítios

O botão Guardar deixa de ser um favorito local que um dia se copia: passa
a escrever no browser e na conta, quando há sessão.

- `lib/personal/favourites-api.ts` — as duas chamadas a `/api/favoritos`,
  num sítio só.
- `PersonalProvider` — `toggleFavourite` escreve sempre no browser e
  tenta a conta em paralelo. Falhar a conta não desfaz nada.
- O botão aparece nos artigos e nos laboratórios, não só nos recursos.

A importação em `/meu-espaco` fica: é a rede de segurança para quem guardou
favoritos antes de ter conta, ou enquanto a rede falhava.

## 0.12.0 — concluído · Favoritos ligados à conta

A conta deixou de ser só um nome e um avatar. Os favoritos guardados no
browser passam a poder ir para a conta — e nada se perde no caminho.

- `lib/auth/favourites.ts` — contrato do armazenamento de favoritos de
  uma conta. Mesmos pares `(kind, slug)` do browser: migrar é copiar, não
  traduzir.
- `PostgresFavouriteStore` — sobre a tabela `favourites` da `0001`.
  `merge` é idempotente: carregar duas vezes não duplica.
- `/api/favoritos` — `GET`, `POST` (importar) e `DELETE`.
- Secção «Conta» em `/meu-espaco` — diz se há sessão, lista o que está na
  conta e ainda não no browser, e copia com um botão.
- Motor em memória — `on conflict do nothing` no insert.

Sem sessão, nada muda: os favoritos continuam no browser.

## 0.11.0 — concluído · Contas: entrada com GitHub e perfil

A primeira coisa que a tabela `users` estava à espera. Feita para que entrar
seja seguro por construção, não por cuidado.

- `lib/auth/` — tipos, tokens (PKCE S256, `state`, cookies), contrato de
  armazenamento, cliente mínimo do GitHub e as funções que a aplicação usa.
- `/entrar` e `/perfil` — entrada com GitHub, perfil, terminar sessão.
- `/api/auth/github`, `/api/auth/callback/github`, `/api/auth/sair`.
- Migração `0002_contas` — `provider` e `provider_id` em `users`; e-mail
  passa a opcional, porque o GitHub tem contas sem e-mail público.
- Sessões em tabela, não JWT: revogam-se.
- ADR-015 e `docs/tecnico/CONTAS.md` com o que fazer para ligar isto.

Sem `COMMUNITY_DATABASE_URL` e sem as chaves do GitHub, `/entrar` diz que o
início de sessão não está disponível e o resto da plataforma não muda.

## 0.10.0 — concluído · Base de dados: esquema, migrações e camada SQL

A peça que faltava para as contas existirem. Feita de forma a que o dia em que
o Postgres real entra em produção não seja o primeiro dia em que o esquema
corre.

- `lib/db/dialect.ts` — interface `Dialect` (`query`, `transaction`,
  `close`). Único ponto do projeto que conhece SQL.
- `lib/db/migrations.ts` — migração `0001_esquema_inicial`: `users`,
  `sessions`, `favourites`, `projects`, `contributions`, com índices.
- `lib/db/migrate.ts` — corredor idempotente, cada migração numa transação,
  registo em `schema_migrations`.
- `lib/db/memory.ts` — `Dialect` em memória que recusa o SQL que não
  entende. É o que permite testar esquema e adaptadores na CI.
- `lib/db/postgres.ts` — implementação com `pg`, ligação preguiçosa e pool
  de 3 ligações (o pool é do processo, não do servidor).
- `lib/community/stores/postgres-store.ts` — contribuições em Postgres,
  escolhidas por `COMMUNITY_DATABASE_URL` na fábrica.
- `npm run db:migrate` e `npm run db:status`.
- Testes de contrato contra as duas implementações — a mesma bateria corre
  contra ficheiro e contra Postgres em memória.
- ADR-014 e `docs/tecnico/BASE-DE-DADOS.md`.

Sem `COMMUNITY_DATABASE_URL` nada disto é preciso: a plataforma funciona por
inteiro, como até aqui.

## 0.9.0 — concluído · Identidade BitRaiz e importação

- **O projeto passa a chamar-se BitRaiz.** O nome vivia em 84 ficheiros; agora
  vive em `lib/site.ts` e o resto lê daí.
- **Importação do estado pessoal** em `/meu-espaco`: exportar sem importar era
  uma cópia de segurança que nunca se restaurava.
- **Migração de chaves**: favoritos, tema e consentimento guardados com o nome
  antigo continuam a ser lidos — ninguém perde o que tinha.
- **Identidade visual redesenhada**: raiz binária no cartão de partilha e no
  ícone, em vez de letras.
- **14 testes novos** para o nome não voltar atrás nem para a importação
  quebrar em silêncio.
- **A marca no menu e no rodapé lê de `lib/site.ts`** — a versão anterior
  deixou «Camada Zero» escrito à mão no cabeçalho, e é isso que um teste novo
  impede de repetir.
- **Repositório renomeado** para `https://github.com` (o GitHub
  redireciona o nome antigo).
- **Documentos legais na v1.3** (Regulamento, Código de Conduta, Política de
  Privacidade, Política de Cookies): identidade atualizada, notas de estado a
  descrever o que existe hoje (contribuições, espaço pessoal no browser, tema),
  e registo de versões em cada um. Nenhuma regra, direito ou obrigação mudou.

## 0.8.1 — concluído · Temas e acessibilidade

- **Tema claro, escuro e «seguir o sistema»**, escolhido em `/meu-espaco`.
  Aplicado antes do primeiro pintar por um script mínimo no `<head>` — sem
  flash escuro a quem escolheu claro.
- **`app/temas.css`**: o tema claro é um bloco de variáveis, não uma cópia do
  CSS. **62 cores fixas** substituídas por variáveis em 14 ficheiros.
- **Contraste verificado por teste**: `lib/personal/contrast.test.ts` lê as
  variáveis e falha se algum par texto/fundo do tema claro descer de 4.5:1.
- **`prefers-contrast: more`** e **`forced-colors: active`**: o alto contraste
  do sistema deixa de ser ignorado.

## 0.8.0 — concluído · Personalização sem contas

- **`/meu-espaco`**: favoritos, visto recentemente, progresso de laboratórios e
  preferências — tudo no browser, sem conta, com exportação e apagar.
- **`lib/personal/`**: contrato (`types.ts`) e armazenamento de browser
  (`store.ts`). O que se guarda é sempre `(kind, slug)`, para migrar para uma
  conta ser copiar pares, não transformar dados.
- **`PersonalProvider`**: um só sítio de escrita, um só de leitura; primeiro
  render sempre vazio para não divergir do HTML estático.
- **`FavouriteButton`**: `aria-pressed`, rótulo que diz o que faz agora, e
  anúncio do novo estado a leitores de ecrã.
- Botão **Guardar** em cada ficha de recurso.
- Novo item **O meu espaço** no cabeçalho; `/meu-espaco` fora do sitemap
  (`noindex`), porque é uma página pessoal.

## 0.7.0 — concluído · Contrato de armazenamento e visão da comunidade

- **`docs/tecnico/VISAO-COMUNIDADE.md`**: o plano completo — base de dados,
  contas, favoritos, projetos de utilizadores, e a ordem em que entram.
- **`lib/community/`**: interface `ContributionStore`, implementação de
  ficheiro, fábrica e funções públicas. Trocar de armazenamento passa a ser um
  ficheiro novo e uma linha na fábrica.
- **`lib/contributions.ts`** fica só com tipos e validação — sem `server-only`,
  testável diretamente.
- **`npm run revisao`** usa a mesma camada de dados em vez de duplicar regras.
- ADRs 009 a 013: contrato antes da BD, validação separada, Postgres como
  destino, OAuth como identidade, favoritos privados.

## 0.6.1 — concluído · Preparado para o futuro

- **`docs/tecnico/DECISOES-ARQUITETURA.md`**: oito ADRs — estático sem BD,
  conteúdo como fonte da verdade, testes sem loaders, persistência em avaliação,
  uma camada de dados, revisão humana, ferramentas locais antes de
  infraestrutura, acessibilidade verificada.
- **`npm run check:futuro`**: procura promessas sem data, placeholders mortos,
  contagens escritas à mão e marcadores esquecidos. Corre dentro de
  `check:fast` e bloqueia o build nos erros.
- **`npm run revisao`**: fila de revisão local — lista pendentes, aceita,
  arquiva e reabre, sem tocar no e-mail.
- Removidas as últimas promessas sem data («volta em breve» nas quatro áreas).
- A ficha do projeto deixa de ter contagens à mão e passa a documentar a
  comunidade como área ativa.

## 0.6.0 — concluído · Comunidade

- **`/contribuir`**: formulário sem contas para erros, correções, sugestões e
  propostas de artigo. Validação no cliente e na API, honeypot, rate limit.
- **`/contribuir/mural`**: só as contribuições com estado `Aceite`, sem e-mail.
- **`lib/contributions.ts`**: validação estrita — entradas malformadas são
  descartadas, não corrigidas; o e-mail nunca sai desta camada.
- **`POST /api/contribuicoes`**: recebe e valida envios; em desenvolvimento
  escreve em `content/contribuicoes.json`, em produção responde com
  `persisted: false` e diz ao utilizador para enviar também por e-mail.
- Navegação: novo item **Comunidade**; rodapé deixa de anunciar «Brevemente» e
  passa a apontar para o que existe.
- Home: secção final reescrita — a quinta camada é a comunidade, sem contas.
- `docs/COMUNIDADE.md` documenta o modelo, as regras e a condição para abrir
  contas e fórum.

## 0.5.10 — concluído

- **Projetos deixa de estar «em preparação»**: o cartão do cabeçalho perde a
  etiqueta «Brevemente» e o roadmap marca Projetos como concluído.
- **Ficha do projeto repensada**: descreve o que a plataforma faz hoje (tabela
  das quatro áreas) e explica a **decisão difícil** — porque é que a comunidade
  saiu do roadmap e passou a condição.
- **Documentos legais alinhados com o estado real**: o Regulamento (v1.1)
  distingue o que existe do que está previsto; as referências a PM e a datas
  «v0.6.0» saem do Código de Conduta, da Privacidade e dos Cookies.
- Removidas as promessas de funcionalidades sem data e as linhas com `+` que
  tinham ficado coladas dos documentos originais.

## 0.5.9 — concluído

- **Módulo `/projetos` ativo**: loader (`lib/projects.ts`), listagem com cartões
  e estado colorido, página de detalhe com JSON-LD `SoftwareSourceCode`.
- Primeiro projeto publicado: a própria plataforma
  (`/projetos/plataforma/bitraiz`), com o problema, as decisões técnicas e o
  que ainda falta.
- `/projetos` deixa de ter `noindex` e de estar bloqueado em `robots.txt`; entra
  no sitemap com os projetos publicados.
- `content/projetos/README.md` e `TEMPLATE-PROJETO.md.txt` documentam o schema.
- `tests/projects-frontmatter.test.ts`: 16 testes novos (380 no total).

## 0.5.8 — concluído

- **20 recursos revistos**: o texto de catálogo («O que é» de uma linha, «Pontos
  fortes» genéricos) passa a tabela de características com licença e sistemas,
  pontos fortes com consequência prática, limitações com mitigação concreta e
  alternativas com critério de escolha.
- Cada recurso ganhou passos de instalação reais (comandos por sistema,
  verificação posterior) e o que **não** fazer — o erro que custa tempo.
- Ligações a laboratórios e artigos da wiki a partir dos recursos que os usam.
- `updatedAt` de todos os 20 recursos atualizado para 2026-12-09.

## 0.5.7 — concluído

- **`npm run check:a11y`** (`scripts/check-a11y.mjs`): audita as 57 páginas do
  build — `lang`, `<main>` único, `<h1>`, ligação de salto válida, níveis de
  título, `alt`, rótulos de campos e `aria-modal`. Corre dentro de `npm run check`.
- **`app/global-error.tsx`**: a fronteira de erro mais rara era a mais feia —
  o Next usava um documento mínimo, em inglês, sem `lang` nem o tema escuro.
- **Dois `<main>` na página 404** corrigidos (`not-found.tsx` e `error.tsx`
  passam a envolver o conteúdo em `div`).
- `docs/tecnico/ACESSIBILIDADE.md` separa o que o código garante do que exige
  teste manual; o checklist §6 passa de 0 para 13 itens verificados.

## 0.5.6 — concluído

- **Handle do X removido**: `app/layout.tsx` declarava `@camadazero`, que não
  existe. O cartão do Twitter/X continua a funcionar sem `site`/`creator`.
- **Assets regenerados e verificados** com `node scripts/generate-assets.mjs`:
  `og/bitraiz.png` (1200×630), `apple-touch-icon.png`, `icon-192`,
  `icon-512` e `favicon.ico` (16/32/48).
- `public/README.md` documenta a origem de cada asset; `ESTADO-ATUAL.md` deixa
  de os listar como "a criar".

## 0.5.5 — concluído

- **15 artigos da wiki revistos**: o texto genérico passa a tabelas com
  critérios, consequências e alternativas.
- **Novos diagramas** (`scripts/gen-diagrams.mjs`, `npm run diagrams`): fluxo do
  commit, merge com dois pais, resolução DNS, DORA, sub-redes `/26`, leitura de
  `ls -l`, gargalo de hardware e verificação antes/depois de integrar.
- **Imagens existentes otimizadas**: 1,5–1,9 MB → 357–456 KB (limite do guia:
  500 KB).
- `docs/GUIA-IMAGENS-E-DIAGRAMAS.md` documenta o gerador e a regra de desenhar
  diagramas em código, não à mão.
- Exercícios com resposta em `<details>` nos artigos de IPv4, sub-redes e DHCP.
- Ligações de cada artigo ao laboratório correspondente.

## 0.5.4 — concluído

- Revisão dos 11 laboratórios: o texto genérico repetido entre
  laboratórios (boas práticas, problemas comuns, validação) passa a conteúdo
  próprio de cada um.
- Cada passo explica o comando e o resultado esperado, incluindo a saída de
  erro real (`Author identity unknown`, `CONFLICT (content)`,
  `Could not get lock /var/lib/dpkg/lock-frontend`, `Non-existent domain`).
- Cenários concretos: partilha de ficheiros por grupo, verificação de hash da
  ISO, diagnóstico por camadas.
- Secções `## O que aprendeste` e `## Fontes` em todos os laboratórios.
- Correções: `Set-Content` com `-Encoding utf8`; `apt remove` mantém
  configurações; `git branch -d` documentado como rede de segurança;
  tabelas de parâmetros com a linha real de `ipconfig /all`.

## 0.5.3 — concluído

- Links internos corrigidos: 21 links em 9 artigos da wiki apontavam
  para `/wiki/<artigo>` quando o slug é `/wiki/<categoria>/<artigo>` — todos
  respondiam 404 em produção.
- Teste de links internos (`tests/internal-links.test.ts`): rotas
  existentes, imagens em `public/`, artigos órfãos e âncoras dos documentos
  legais.
- Wiki interligada: os 6 artigos que não eram referenciados por nenhum
  outro passam a ser.
- Páginas legais reais: `/regulamento`, `/codigo-de-conduta`,
  `/politica-de-privacidade` e `/politica-de-cookies` renderizam o Markdown de
  `docs/legal/` (antes eram um aviso de "versão integral em `docs/legal/`").
- Sitemap: deixa de anunciar `README`, `TEMPLATE-*` e laboratórios não
  publicados; `robots.txt` sem a diretiva `Host` (não suportada).
- Âncoras: `## Artigo 1 — Objeto` gera `#artigo-1-objeto`; os índices do
  Regulamento foram corrigidos.
- Homepage: a versão mostrada vem de `package.json` (estava fixa em
  `v0.5.0`).

## 0.5.2 — concluído

- `lib/loader-utils.ts`: `shouldIgnoreFile` e `matchesReference` partilhados
  pelos três loaders (fim da duplicação; `lib/resources.ts` passa a ignorar
  templates e ficheiros com `_`).
- Testes de frontmatter sobre `content/`: wiki, recursos e laboratórios
  (campos obrigatórios, datas, IDs, referências cruzadas, ciclos).
- Testes unitários de `matchesReference` (regressão `lab-1` → `lab-11`).
- `.github/workflows/ci.yml`: `npm ci` + `npm run check` em `main` e PRs.
- Build SSG e suíte de testes automatizados (contagens verificadas pelo `npm run check`).

## 0.5.1 — concluído

- Módulo de laboratórios completo:
  - Página principal com pesquisa, filtros e percursos
  - Rota de detalhe com pré-requisitos e próximos passos
  - `makeMatcher` para referências
  - JSON-LD `LearningResource`
  - 11 laboratórios publicados (git: 3, linux: 5, redes: 3)

## 0.5.0 — concluído

- Homepage temática com dados reais
- Sistema global de tokens em `globals.css`
- SEO por página (canonical, OpenGraph, Twitter)
- JSON-LD (`Article`, `LearningResource`, `BreadcrumbList`, `SoftwareApplication`, `CollectionPage`)
- ISR (`revalidate`) em rotas de listagem
- `cache()` em loaders de detalhe
- Correção: `makeMatcher` (falsos positivos `lab-1` → `lab-11`)
- Correção: filtro de laboratórios publicados antes de resolver pré-requisitos
- Correção: `formatDate` timezone-safe (centralizado em `lib/date.ts`)
- Acessibilidade: landmarks, `<ol>` breadcrumbs, listas de tags/plataformas

## 0.4.x — concluído

- 0.4.1: Laboratórios (código) — conteúdo cresceu para 11
- 0.4.0: Componentes UI base (5) + CSS Modules
- 0.3.1: Refatoração CSS Modules

## Próximo

Qualidade e observabilidade:

- Cobertura de `npm run check:a11y` para rotas `force-dynamic` (`/espacos`, `/perfil`, `/meu-espaco`)
- Monitorização de erros em produção (Sentry ou equivalente)
- Campo `reviewedAt` no frontmatter para alerta automático de frescura técnica

Funcionalidades de conta e espaços:

- Sincronização de progresso (artigos lidos, passos de laboratórios, coleções) entre dispositivos
- Projetos de utilizador (Passo 4 da visão comunitária)
- Organização de materiais nos espaços (categorias, ordenação, destaque)

Conteúdo editorial:

- Revisão humana por pares dos laboratórios e publicação de novos artigos

Futuro (sem data):

- Níveis e distintivos (o Regulamento, artigo 17, já os define)

## Histórico

- 0.5.3 — links internos, páginas legais e sitemap
- 0.5.2 — testes de frontmatter, CI e utilitários dos loaders
- 0.4.2 — relações automáticas + homepage dinâmica (fundido em 0.5.0)
- 0.4.1 — primeira versão de laboratórios (cresceu para 11)
- 0.4.0 — componentes UI + módulos preparados
- 0.3.1 — refatoração CSS Modules
