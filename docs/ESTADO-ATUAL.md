# Estado Atual — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.31.0`)
- **Data de referência:** 2026-12-24
- **Responsável:** Equipa BitRaiz

## Resumo Operacional

- **Sincronização Local-First:** implementada em `lib/personal/sync-client.ts`, integrada em `app/meu-espaco/MeuEspacoClient.tsx` e validada com testes unitários (`lib/personal/sync-client.test.ts`).
- **Endpoint de sincronização:** `GET` e `POST` em `app/api/progresso/sync/route.ts` com união aditiva para leitura e coleções, progressão monotónica para laboratórios, tratamento de `deleted_at` e _fallback_ silencioso (`offline`, `401`, `503` ou erro de rede).
- **Login por e-mail:** `/api/auth/magic-link` e `/api/auth/magic-link/verify`
  (link de uso único, 15 min) e `/api/auth/otp` e `/api/auth/otp/verify`
  (código de 6 dígitos, 10 min, 5 tentativas), com limites por IP/e-mail,
  resposta neutra, auditoria e migrações `0010_email_challenges` e
  `0011_email_rate_limits`.
- **Ligação explícita de contas:** `/api/auth/link/challenge`,
  `/api/auth/link/challenge/[id]` e `/api/auth/link/complete` permitem associar
  um novo método de entrada (GitHub ou e-mail por OTP) à conta da sessão ativa,
  com step-up auth (sessão autenticada < 15 min), verificação de posse do e-mail
  via OTP, sem fusão silenciosa, e auditoria `link.challenge_*` e
  `identity.linked`.
- **Passkeys / WebAuthn + códigos de recuperação:** `/api/auth/passkeys/register/*`,
  `/api/auth/passkeys/auth/*` e `/api/auth/passkeys/[id]` permitem registar,
  autenticar e remover credenciais WebAuthn ligadas ao utilizador autenticado,
  com step-up (`purpose = "step_up"`), deteção de clonagem via `sign_count` e
  auditoria. `/api/auth/recovery-codes/regenerate` e `/api/auth/recovery-codes/consume`
  geram e consomem códigos de uso único (hash apenas). Migração `0012_webauthn_recovery_codes`.
- **Ciclo de vida da conta (0.21.4):** `GET /api/auth/exportar` para exportação
  JSON autenticada com step-up; limpeza oportunista de sessões, desafios e
  códigos expirados (`pruneExpiredData`); alertas de segurança por e-mail em
  eventos críticos (novo método, revogação global, regeneração de códigos).
  Migração `0013_indices_expiracao`.
- **Uploads e mídia do fórum:** migração `0026_media_uploads` regista `key`, `user_id`, `status` (`pending`, `attached` ou `orphaned`), `url`, `created_at` e `attached_at`. A criação do tópico e a confirmação do upload marcam as imagens como `attached`; o cron semanal `/api/media/cleanup` apaga uploads `pending` com mais de 24 horas. Apagar uma imagem não anexada marca-a como `orphaned`.
- **Apagar a conta com mídia:** `eraseAccount` apaga avatar, assinatura, uploads `pending`/`orphaned` e os respetivos objetos de armazenamento; as imagens já publicadas no fórum ficam no conteúdo. `/api/auth/apagar` audita `mediaFilesDeleted` e `mediaUploadsDeleted`; `/perfil` explica o que apaga o que.
- **Base de dados:** migrações `0001_esquema_inicial` a `0030_forum_lab_threads` aplicadas no Neon e validadas sobre `Dialect` / `MemoryDialect`. A migração `0030_forum_lab_threads` adiciona `linked_lab_slug TEXT` com índice único parcial `idx_forum_threads_linked_lab_slug` (where `linked_lab_slug is not null`) à tabela `forum_threads`, permitindo tópico-mãe automático por laboratório. Neon Auth e Data API declarados em `neon.ts`.
- **Identidade visual por área:** `lib/area.ts` define temas de marca por área
  (wiki ciano, recursos verde, laboratórios âmbar, projetos roxo, fórum rosa,
  espaços teal, pessoal azul). `AreaHeader` aplica a cor de marca no
  cabeçalho de cada área (`/wiki`, `/recursos`, `/laboratorios`, `/projetos`,
  `/forum`, `/espacos`, `/perfil`, `/definicoes`). `SiteHeader` foi simplificado
  (sem barra de pesquisa, sem menus flutuantes) e permanece consistente entre
  áreas.
- **Verificação:** `check:fast` passa (11 avisos, 0 erros); `npm run test`: 1038 passados (excluindo `ThreadMuteToggle.test.tsx` timeout pré-existente, verde isolado: 5/5); `npm run build` passa; `check:a11y` reporta 0 violações (0 páginas analisadas por limitação do script).
- **Fórum — Tópico-Mãe por Laboratório:** API route `GET /api/forum/lab/[...labSlug]` com rewrite `/forum/lab/:path*` → `/api/forum/lab/:path*` em `next.config.ts`. Get-or-create com índice único parcial; requer autenticação + `forum:post` para criar; redirect sem autenticação funciona se o tópico já existir. Página do laboratório aponta para `/forum/lab/{slug}` ("Discutir no Fórum"). Página do tópico mostra banner "← Voltar ao Laboratório" e oculta "Marcar como Solução" quando `linkedLabSlug` está definido.

## Métricas do Repositório

<!-- REPO-SUMMARY:START -->

- **Versão:** `0.31.0`
- **Branch / Commit:** `main` (`31c22ad`)
- **Wiki (`content/wiki`):** 19
- **Laboratórios (`content/laboratorios`):** 15
- **Recursos (`content/recursos`):** 23
- **Projetos (`content/projetos`):** 2
- **Total de conteúdos:** 59
- **Testes (`tests/`):** 6 | **Módulos:** 76 | **Total:** 82

<!-- REPO-SUMMARY:END -->

- **Testes executados:** 1038 passados (1 timeout pré-existente, verde isolado)
- **Manifesto:** 642 entradas
- **Estado:** fixes de hidratação aplicados e validados localmente (build 3101: `/forum/t/[shortId]` e `/forum/pesquisa?q=...` 200 sem erros de console; `lib/forum/queries.ts` deixou de ler `forum_threads.views_count/replies_count`, inexistentes); commit e push pendentes.
