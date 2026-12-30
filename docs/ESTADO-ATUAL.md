# Estado Atual — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.32.1`)
- **Data de referência:** 2026-12-30
- **Responsável:** Equipa BitRaiz

## Resumo Operacional

- **Contas e autenticação:** GitHub OAuth (PKCE S256), link por e-mail (magic-link), código OTP de 6 dígitos, passkeys/WebAuthn e Google OAuth. Login opcional; sem variáveis de ambiente configuradas, `/entrar` diz «não disponível» e o resto da plataforma continua a funcionar.
- **RBAC (controlo de acesso baseado em funções):** coluna `role` na tabela `users` (`member` por defeito). Funções geríveis em `/admin/roles` com proteção contra auto-rebaixamento e auditoria. `forum:moderate` desbloqueia prefixo "Anúncio", moderação de tópicos/respostas e banimento de utilizadores.
- **Fórum:** tópicos, respostas, edição/apagamento por autor ou moderação, bloqueio de tópicos, ocultação/restauração de respostas, banimento de utilizadores, gestão de categorias e prefixos em `/admin`. Selos de "Novo", bookmarks, mute, notificações e denúncias.
- **Uploads de mídia do fórum:** migração `0026_media_uploads` regista `key`, `user_id`, `status` (`pending`, `attached`, `orphaned`), `url`, `created_at`, `attached_at`. Cron semanal `/api/media/cleanup` remove `pending` com mais de 24h. Apagar a conta remove avatares, assinaturas e uploads órfãos; imagens publicadas ficam no conteúdo.
- **Espaços fechados (Anel 3):** grupos por convite, materiais em Markdown, visibilidade `noindex` + 404 genérico para não-membros. CLI `npm run espaco` para criar espaços e gerar convites.
- **O meu espaço:** favoritos no browser e/ou na conta, tema, histórico, coleções, exportação/importação de progresso.
- **Contribuições (`/contribuir`, `/contribuir/mural`):** formulário sem conta para erros, correções e sugestões; mural mostra apenas contribuições `Aceite`; e-mail nunca publicado.
- **Base de dados:** migrações `0001_esquema_inicial` a `0034_user_ban` aplicadas no Neon e validadas sobre `Dialect` / `MemoryDialect`. Neon Auth e Data API declarados em `neon.ts`.
- **Identidade visual por área:** `lib/area.ts` define temas de marca por área (wiki ciano, recursos verde, laboratórios âmbar, projetos roxo, fórum rosa, espaços teal, pessoal azul).

## Métricas do Repositório

<!-- REPO-SUMMARY:START -->

- **Versão:** `0.32.1`
- **Branch / Commit:** `main`
- **Wiki (`content/wiki`):** artigos publicados
- **Laboratórios (`content/laboratorios`):** laboratórios práticos
- **Recursos (`content/recursos`):** recursos verificados
- **Projetos (`content/projetos`):** projetos publicados
- **Migrações:** `0001` a `0034`
- **Manifesto:** 660 entradas

<!-- REPO-SUMMARY:END -->

- **Verificação:** `npm run check:fast` passa (lint, typecheck, docs, imagens, futuro, manifesto); `npm run test` passa (suíte de unidade); `npm run build` passa; `check:a11y` reporta 0 violações.
- **CI:** GitHub Actions corre `lint → typecheck → check:docs → check:images → test → build → check:a11y`. Testes de browser (Playwright) não correm em CI (sem display gráfico no runner).
- **Produção:** `https://camada-zero-one.vercel.app` (Vercel, deployment READY). Neon `BitRaiz` (PG 18), branch `production`.
