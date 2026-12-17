# Base de Dados — BitRaiz

- **Versão do pacote:** ver `package.json` (`0.18.0`)
- **Data de referência:** 2026-12-17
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

## Progresso e Coleções (`0004_progresso_e_colecoes`)

A migração `0004_progresso_e_colecoes` introduz as estruturas necessárias para sincronizar leitura de artigos, progresso de laboratórios e coleções de utilizador:

- **Leitura:** registo de progresso de leitura por artigo com marcas temporais e suporte a remoção lógica (`deleted_at`).
- **Laboratórios:** registo de passos concluídos, estado (`in_progress` / `completed`) e data de conclusão com progressão monotónica no _merge_.
- **Coleções e itens:** coleções do utilizador e respetivos itens associados (`tipo:slug`), com união aditiva e resolução baseada em carimbos temporais (`updated_at` / `deleted_at`).
- **Sincronização (`GET` / `POST /api/progresso/sync`):** processa o estado enviado, aplica a fusão de forma transacional e devolve o _snapshot_ atualizado.

## Comandos Úteis

- `npm run db:status`
- `npm run db:migrate`
- `npm run manifest`
- `npm run check:push`
