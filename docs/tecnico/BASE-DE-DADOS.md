# Base de Dados — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.20.1`)
- **Data de referência:** 2026-12-19
- **Responsável:** Equipa BitRaiz

## Arquitetura e Dialetos

A camada de acesso a dados em `lib/db/` separa o contrato SQL abstrato (`Dialect`) da implementação em memória para testes (`MemoryDialect`) e da execução em PostgreSQL/Neon (`postgres.ts`, `migrate.ts` e `migrations.ts`).

- **Ambiente sem base de dados configurada:** as rotas que dependem de persistência devolvem resposta adequada (`503` quando `COMMUNITY_DATABASE_URL` não está disponível) sem quebrar a navegação pública ou o estado _local-first_ no browser.
- **Testes automatizados:** `MemoryDialect` permite validar migrações e operações SQL de forma isolada e determinística no Vitest.

## Migrações Aplicadas

1. `0001_esquema_inicial`
2. `0002_contas`
3. `0003_espacos_e_materiais`
4. `0004_progresso_e_colecoes` — aplicada na base de dados Neon (`ep-lingering-pine-bhucakwi-pooler.c-10.eu-central-1.aws.neon.tech/neondb`).
5. `0005_forum` — tópicos e respostas do fórum da turma, aplicada na base de dados Neon.

## Neon (infraestrutura)

- **Projeto:** `cool-star-72331934` — branch `production` (ficheiro `.neon`)
- **`neon.ts`** na raiz — declara `auth: true` (Neon Auth para Anel 3) e `dataApi: true` (Data API declarada, não usada pelo site)
- **Variáveis de ambiente** em `.env.local` (não commitar): `COMMUNITY_DATABASE_URL`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_DATA_API_URL`
- Comandos: `neon env pull`, `neon checkout`, `neon deploy`

## Progresso e Coleções (`0004_progresso_e_colecoes`)

A migração `0004_progresso_e_colecoes` introduz as estruturas necessárias para sincronizar leitura de artigos, progresso de laboratórios e coleções de utilizador:

- **Leitura:** registo de progresso de leitura por artigo com marcas temporais e suporte a remoção lógica (`deleted_at`).
- **Laboratórios:** registo de passos concluídos, estado (`in_progress` / `completed`) e data de conclusão com progressão monotónica no _merge_.
- **Coleções e itens:** coleções do utilizador e respetivos itens associados (`tipo:slug`), com união aditiva e resolução baseada em carimbos temporais (`updated_at` / `deleted_at`).
- **Sincronização (`GET` / `POST /api/progresso/sync`):** processa o estado enviado, aplica a fusão de forma transacional e devolve o _snapshot_ atualizado.

## Fórum da Turma (`0005_forum`)

A migração `0005_forum` introduz as estruturas do fórum da turma:

- **Tópicos:** `forum_threads` — título, corpo, categoria, tags, resolvido, autor opcional.
- **Respostas:** `forum_replies` — resposta a um tópico, autor opcional, carimbo de criação.
- Índices por categoria, estado resolvido e tópico de resposta.

## Pontos e Recompensas (`0036_user_points_rewards`)

A migração `0036_user_points_rewards` separa o karma de reputação permanente de um saldo gastável `points` na tabela `users` (com `NOT NULL DEFAULT 0`), e cria três tabelas:

- **`point_transactions`** — registo imutável de cada movimentação (`id`, `user_id`, `amount`, `type` = ação, `reference_id`, `reference_type`). O helper `awardPointsAndKarma` (`lib/auth/points.ts`) insere aqui e atualiza `users.points` / `users.karma` em transação; erros são silenciosos para não falhar a ação principal.
- **`rewards`** — catálogo de recompensas resgatáveis (`id`, `name`, `description`, `cost_points`, `type` como `theme` ou `smiley_pack`, `active`).
- **`user_reward_redemptions`** — resgates do utilizador (`user_id`, `reward_id`, `points_spent`, `created_at`), com unicidade para evitar duplo resgate.

Ações premiadas: criar tópico (+5 pts / +1 karma), responder (+2 / +1), resposta marcada como solução (+10 / +5). O resgate debita pontos e grava a transação e o resgate; a página `/loja` só é exposta a partir do rank Colaborador (10+ karma).

## Comandos Úteis

- `npm run db:status`
- `npm run db:migrate`
- `npm run manifest`
- `npm run check:push`
