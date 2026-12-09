/**
 * BitRaiz
 *
 * Responsabilidade:
 * Migrações versionadas, escritas uma vez e corridas por qualquer
 * implementação de `Dialect`. Cada ficheiro é um passo; a ordem é a do nome.
 *
 * Regras (ADR-014):
 * - **Uma migração publicada nunca é editada.** Corrigir uma migração que já
 *   correu deixa duas bases de dados diferentes com o mesmo número. O
 *   caminho é uma migração nova.
 * - Cada migração declara `name` e `up`. O número vem do nome do ficheiro,
 *   para não haver duas verdades.
 * - `down` não existe de propósito: reverter esquema em produção perde dados,
 *   e a decisão de perder dados não é de um script.
 *
 * Dependências:
 * - lib/db/dialect (só o tipo)
 *
 * Utilizado por:
 * - lib/db/migrate.ts
 * - lib/db/memory.ts e lib/db/migrations.test.ts
 */

import type { Dialect } from "@/lib/db/dialect";

export type Migration = {
  /** `0001_contributions` — o número é o que ordena e o que fica registado. */
  readonly name: string;
  readonly up: (db: Dialect) => Promise<void>;
};

export const MIGRATIONS: Migration[] = [
  {
    name: "0001_esquema_inicial",
    async up(db) {
      // ── Contas. Sem passwords: a identidade vem de um provedor (ADR-012).
      await db.query(`
        create table if not exists users (
          id            uuid primary key,
          handle        text not null unique,
          display_name  text not null,
          email         text not null unique,
          bio           text,
          avatar_url    text,
          created_at    timestamptz not null default now(),
          updated_at    timestamptz not null default now()
        )
      `);

      // ── Sessões em tabela, não JWT: um JWT não se revoga.
      await db.query(`
        create table if not exists sessions (
          token       text primary key,
          user_id     uuid not null references users(id) on delete cascade,
          created_at  timestamptz not null default now(),
          expires_at  timestamptz not null
        )
      `);
      await db.query(
        `create index if not exists sessions_user_id_idx on sessions (user_id)`,
      );

      // ── Favoritos: (utilizador, tipo, slug). `kind` é um campo e não uma
      // tabela por tipo — um favorito é uma referência, seja ao que for.
      await db.query(`
        create table if not exists favourites (
          user_id     uuid not null references users(id) on delete cascade,
          kind        text not null
                        check (kind in ('recurso','artigo','laboratorio','projeto')),
          slug        text not null,
          created_at  timestamptz not null default now(),
          primary key (user_id, kind, slug)
        )
      `);

      // ── Projetos dos utilizadores. NÃO substitui content/projetos/: os
      // editoriais continuam em Markdown e continuam estáticos.
      await db.query(`
        create table if not exists projects (
          id           uuid primary key,
          owner_id     uuid not null references users(id) on delete cascade,
          slug         text not null,
          title        text not null,
          summary      text not null,
          body         text not null,
          stack        text[] not null default '{}',
          repository   text,
          website      text,
          status       text not null default 'rascunho'
                         check (status in ('rascunho','em-revisao','publicado','arquivado')),
          published_at timestamptz,
          created_at   timestamptz not null default now(),
          updated_at   timestamptz not null default now(),
          unique (owner_id, slug)
        )
      `);
      await db.query(
        `create index if not exists projects_status_idx on projects (status, published_at)`,
      );

      // ── Contribuições. Mesmo formato do ficheiro JSON que substitui, para
      // a migração ser uma cópia e não uma tradução. `id` é text e não uuid
      // porque os ids existentes são do tipo `lq3k9-4f2a1` e mudá-los partia
      // qualquer link para o mural.
      await db.query(`
        create table if not exists contributions (
          id           text primary key,
          type         text not null
                         check (type in ('erro','sugestao','artigo','correcao')),
          status       text not null default 'Nova'
                         check (status in ('Nova','Aceite','Arquivada')),
          author_name  text not null default 'Anónimo',
          author_email text,
          user_id      uuid references users(id) on delete set null,
          target       text,
          title        text not null,
          body         text not null,
          created_at   date not null default current_date,
          reviewed_at  date
        )
      `);
      // O mural lista por estado e ordena por data; o índice serve as duas.
      await db.query(`
        create index if not exists contributions_status_created_idx
          on contributions (status, created_at desc)
      `);
      // O e-mail nunca é publicado, mas tem de poder ser apagado a pedido.
      await db.query(`
        create index if not exists contributions_author_email_idx
          on contributions (lower(author_email))
      `);
    },
  },
  {
    name: "0002_contas",
    async up(db) {
      // A 0001 exigia e-mail em `users`. O GitHub tem contas sem e-mail
      // público e o perfil pode não trazer nenhum: exigir o campo tornaria o
      // login impossível para essas pessoas. Passa a opcional.
      await db.query(`alter table users alter column email drop not null`);

      // O mesmo motivo para o `handle`: vem do GitHub, mas é só um nome de
      // apresentação — nunca serve para autenticar.
      await db.query(
        `alter table users add column if not exists provider text`,
      );
      await db.query(
        `alter table users add column if not exists provider_id text`,
      );
      await db.query(
        `create unique index if not exists users_provider_idx
           on users (provider, provider_id)`,
      );
    },
  },
];

/** Nome do registo de migrações aplicadas. */
export const MIGRATIONS_TABLE = "schema_migrations";
