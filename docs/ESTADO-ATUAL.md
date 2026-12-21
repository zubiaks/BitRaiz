# Estado Atual — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.31.0`)
- **Data de referência:** 2026-12-21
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
- **Base de dados:** migrações `0001_esquema_inicial` a `0021_forum_thread_reads`
  aplicadas no Neon e validadas sobre `Dialect` / `MemoryDialect`. Neon Auth e
  Data API declarados em `neon.ts`.
- **Identidade visual por área:** `lib/area.ts` define temas de marca por área
  (wiki ciano, recursos verde, laboratórios âmbar, projetos roxo, fórum rosa,
  espaços teal, pessoal azul). `AreaHeader` aplica a cor de marca no
  cabeçalho de cada área (`/wiki`, `/recursos`, `/laboratorios`, `/projetos`,
  `/forum`, `/espacos`, `/perfil`, `/definicoes`). `SiteHeader` foi simplificado
  (sem barra de pesquisa, sem menus flutuantes) e permanece consistente entre
  áreas.
- **Verificação:** suíte de testes, `lint`, `typecheck`, `build` e `check:a11y` a passar sem erros.

## Métricas do Repositório

<!-- REPO-SUMMARY:START -->

- **Versão:** `0.25.0`
- **Branch / Commit:** `main` (`84db53f`)
- **Wiki (`content/wiki`):** 19
- **Laboratórios (`content/laboratorios`):** 15
- **Recursos (`content/recursos`):** 23
- **Projetos (`content/projetos`):** 2
- **Total de conteúdos:** 59
- **Testes (`tests/`):** 6 | **Módulos:** 42 | **Total:** 48

<!-- REPO-SUMMARY:END -->
