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
import { seedForumTaxonomy } from "@/lib/forum/seed-taxonomy";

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
  {
    name: "0003_espacos_e_materiais",
    async up(db) {
      // ── Espaços: a unidade de pertença do Anel 3.
      //
      // Um espaço é um grupo fechado — uma turma, um curso, um clube. A
      // pertença é uma linha em `space_members`, não uma lista no código:
      // quem entra e sai muda a cada semestre, e um `if` no servidor não
      // envelhece bem.
      //
      // `slug` é o endereço e não muda depois de criado; `name` é o que se
      // mostra. Separados porque um nome de turma tem espaços e acentos, e
      // um endereço não deve ter.
      await db.query(`
        create table if not exists spaces (
          id          uuid primary key,
          slug        text not null unique,
          name        text not null,
          description text not null default '',
          created_at  timestamptz not null default now()
        )
      `);

      // A pertença. `role` é 'membro' ou 'gestor' — dois papéis, não cinco:
      // quem publica materiais e quem os lê. Mais papéis é uma decisão para
      // quando houver quem os use.
      await db.query(`
        create table if not exists space_members (
          space_id   uuid not null references spaces(id) on delete cascade,
          user_id    uuid not null references users(id) on delete cascade,
          role       text not null default 'membro'
                       check (role in ('membro','gestor')),
          joined_at  timestamptz not null default now(),
          primary key (space_id, user_id)
        )
      `);
      await db.query(
        `create index if not exists space_members_user_idx on space_members (user_id)`,
      );

      // ── Convites. Um código, um espaço, um prazo.
      //
      // O código é aleatório e não derivado de nada: um convite que se adivinha
      // é uma porta aberta. `used_at` fica a null enquanto não for usado, e
      // `max_uses` permite um convite para a turma toda sem criar trinta.
      await db.query(`
        create table if not exists space_invites (
          code       text primary key,
          space_id   uuid not null references spaces(id) on delete cascade,
          role       text not null default 'membro'
                       check (role in ('membro','gestor')),
          max_uses   integer not null default 1,
          uses       integer not null default 0,
          expires_at timestamptz,
          created_by uuid references users(id) on delete set null,
          created_at timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists space_invites_space_idx on space_invites (space_id)`,
      );

      // ── Materiais do espaço. Markdown, como o resto da plataforma: uma
      // pessoa escreve num sítio, não aprende um editor novo por cada anel.
      //
      // `slug` é único dentro do espaço e não em todo o lado — duas turmas
      // podem ter «aula-1» sem colidir.
      await db.query(`
        create table if not exists space_materials (
          id         uuid primary key,
          space_id   uuid not null references spaces(id) on delete cascade,
          slug       text not null,
          title      text not null,
          body       text not null,
          published  boolean not null default false,
          created_by uuid references users(id) on delete set null,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          unique (space_id, slug)
        )
      `);
      await db.query(
        `create index if not exists space_materials_space_idx
           on space_materials (space_id, published, created_at desc)`,
      );
    },
  },
  {
    name: "0004_progresso_e_colecoes",
    async up(db) {
      // ── Progresso de leitura por utilizador e artigo.
      await db.query(`
        create table if not exists user_reading_progress (
          user_id       uuid        not null references users(id) on delete cascade,
          article_slug  text        not null,
          first_read_at timestamptz not null default now(),
          last_read_at  timestamptz not null default now(),
          read_count    integer     not null default 1 check (read_count >= 1),
          updated_at    timestamptz not null default now(),
          deleted_at    timestamptz,
          primary key (user_id, article_slug)
        )
      `);
      await db.query(`
        create index if not exists user_reading_progress_user_updated_idx
          on user_reading_progress (user_id, updated_at desc)
      `);

      // ── Progresso de laboratórios por utilizador.
      await db.query(`
        create table if not exists user_lab_progress (
          user_id         uuid        not null references users(id) on delete cascade,
          lab_slug        text        not null,
          status          text        not null default 'in_progress'
                            check (status in ('in_progress', 'completed')),
          completed_steps jsonb       not null default '[]'::jsonb,
          started_at      timestamptz not null default now(),
          completed_at    timestamptz,
          updated_at      timestamptz not null default now(),
          deleted_at      timestamptz,
          primary key (user_id, lab_slug)
        )
      `);
      await db.query(`
        create index if not exists user_lab_progress_user_updated_idx
          on user_lab_progress (user_id, updated_at desc)
      `);

      // ── Coleções criadas pelo utilizador.
      await db.query(`
        create table if not exists user_collections (
          id          text        not null,
          user_id     uuid        not null references users(id) on delete cascade,
          title       text        not null,
          description text        not null default '',
          sort_order  integer     not null default 0,
          created_at  timestamptz not null default now(),
          updated_at  timestamptz not null default now(),
          deleted_at  timestamptz,
          primary key (user_id, id)
        )
      `);
      await db.query(`
        create index if not exists user_collections_user_updated_idx
          on user_collections (user_id, updated_at desc)
      `);

      // ── Itens guardados dentro de cada coleção.
      await db.query(`
        create table if not exists user_collection_items (
          user_id       uuid        not null references users(id) on delete cascade,
          collection_id text        not null,
          item_slug     text        not null,
          added_at      timestamptz not null default now(),
          updated_at    timestamptz not null default now(),
          deleted_at    timestamptz,
          primary key (user_id, collection_id, item_slug),
          foreign key (user_id, collection_id)
            references user_collections (user_id, id) on delete cascade
        )
      `);
      await db.query(`
        create index if not exists user_collection_items_user_updated_idx
          on user_collection_items (user_id, updated_at desc)
      `);
    },
  },
  {
    name: "0005_forum",
    async up(db) {
      // ── Fórum da turma: tópicos e respostas com autoria opcional ligada a users.
      await db.query(`
        create table if not exists forum_threads (
          id           text primary key,
          slug         text not null unique,
          category     text not null default 'duvidas',
          title        text not null,
          body         text not null,
          author       text not null default 'Aluno CET',
          author_id    uuid references users(id) on delete set null,
          tags         jsonb not null default '[]'::jsonb,
          lab_href     text,
          resolved     boolean not null default false,
          created_at   timestamptz not null default now(),
          updated_at   timestamptz not null default now()
        )
      `);

      await db.query(`
        create table if not exists forum_replies (
          id           text primary key,
          thread_id    text not null references forum_threads(id) on delete cascade,
          author       text not null default 'Aluno CET',
          author_id    uuid references users(id) on delete set null,
          body         text not null,
          created_at   timestamptz not null default now()
        )
      `);

      await db.query(`
        create index if not exists forum_threads_category_created_idx
          on forum_threads (category, created_at desc)
      `);
      await db.query(`
        create index if not exists forum_threads_resolved_idx
          on forum_threads (resolved)
      `);
      await db.query(`
        create index if not exists forum_replies_thread_created_idx
          on forum_replies (thread_id, created_at asc)
      `);
    },
  },
  {
    name: "0006_auth_identidades_sessoes",
    async up(db) {
      // ── Identidades canónicas: um utilizador pode ter vários métodos de
      //    entrada ligados (GitHub, magic link, email/passkey, etc.).
      await db.query(`
        create table if not exists auth_identities (
          id             text        primary key,
          user_id        text        not null,
          provider       text        not null,
          provider_subject text      not null,
          email_normalized text,
          password_hash  text,
          verified_at    timestamptz,
          last_used_at   timestamptz,
          created_at     timestamptz not null default now()
        )
      `);
      await db.query(
        `create unique index if not exists auth_identities_provider_subject_idx
           on auth_identities (provider, provider_subject)`,
      );
      await db.query(
        `create index if not exists auth_identities_user_id_idx
           on auth_identities (user_id)`,
      );
      await db.query(
        `create index if not exists auth_identities_email_idx
           on auth_identities (email_normalized) where email_normalized is not null`,
      );

      // ── Sessões opacas no servidor: token hashado, revogáveis individualmente.
      await db.query(`
        create table if not exists auth_sessions (
          id            text       primary key,
          user_id       text       not null,
          identity_id   text,
          token_hash    text       not null unique,
          auth_method   text       not null,
          ip_hash       text,
          user_agent_hash text,
          created_at    timestamptz not null default now(),
          last_seen_at  timestamptz not null default now(),
          expires_at    timestamptz not null,
          revoked_at    timestamptz,
          rotated_from_id text
        )
      `);
      await db.query(
        `create index if not exists auth_sessions_user_active_idx
           on auth_sessions (user_id) where revoked_at is null`,
      );

      // ── Desafios de associação: ligação de identidade iniciada já autenticado
      //    ou por confirmação de email verificado, com expiração curta.
      await db.query(`
        create table if not exists account_link_challenges (
          id            text       primary key,
          user_id       text       not null,
          target_provider text     not null,
          target_subject  text,
          target_email    text,
          token_hash      text       not null unique,
          expires_at      timestamptz not null,
          consumed_at     timestamptz,
          created_at      timestamptz not null default now()
        )
      `);
    },
  },
  {
    name: "0007_auth_sessions_authenticated_at",
    async up(db) {
      // `authenticated_at` distingue o momento da autenticaÃ§Ã£o do `created_at`
      // (Ãºtil para refresh) e do `last_seen_at`. Ã‰ o que o step-up auth usa
      // para exigir reautenticaÃ§Ã£o recente (< 15 min) antes de aÃ§Ãµes sensÃ­veis.
      // `if not exists` faz de 0007 idempotente para bases onde 0006 jÃ¡ foi
      // aplicado sem esta coluna.
      await db.query(`
        alter table auth_sessions
          add column if not exists authenticated_at timestamptz
      `);
    },
  },
  {
    name: "0008_audit_events",
    async up(db) {
      // Trilho de auditoria imutável: quem fez o quê, sobre que alvo, com
      // metadados já sanitizados (sem e-mails em claro nem segredos). As
      // duas índices cobrem as duas consultas práticas: o histórico de um
      //ator e os eventos de um alvo (identidade, sessão, conta).
      await db.query(`
        create table if not exists audit_events (
          id           text primary key,
          action       text not null,
          actor_id     text not null,
          actor_role   text,
          target_type  text not null,
          target_id    text not null,
          metadata     jsonb not null default '{}'::jsonb,
          request_id   text,
          ip_hash      text,
          created_at   timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists audit_events_actor_created_idx
           on audit_events (actor_id, created_at desc)`,
      );
      await db.query(
        `create index if not exists audit_events_target_idx
             on audit_events (target_type, target_id)`,
      );
    },
  },
  {
    name: "0009_backfill_auth_identities",
    async up(db) {
      // Bases antigas têm utilizadores em `users` com provider/provider_id,
      // mas nenhuma linha em `auth_identities`. Sem este backfill, o novo
      // login criaria uma identidade para um utilizador novo e a sessão
      // ficaria ligada a um utilizador órfão (ou falharia no e-mail único).
      // É idempotente e só faz sentido no Postgres.
      if (db.kind !== "postgres") return;

      await db.query(`
          insert into auth_identities
            (id, user_id, provider, provider_subject, email_normalized,
             verified_at, last_used_at, created_at)
          select
            'auth-' || replace(u.id::text, '-', ''),
            u.id::text,
            u.provider,
            u.provider_id,
            nullif(lower(trim(u.email)), ''),
            null,
            null,
            u.created_at
          from users u
          where u.provider is not null
            and btrim(u.provider) <> ''
            and u.provider_id is not null
            and btrim(u.provider_id) <> ''
            and not exists (
              select 1
              from auth_identities ai
              where ai.provider = u.provider
                and ai.provider_subject = u.provider_id
            )
          on conflict (provider, provider_subject) do nothing
        `);
    },
  },
  {
    name: "0010_email_challenges",
    async up(db) {
      await db.query(`
        create table if not exists auth_email_challenges (
          id                text        primary key,
          channel           text        not null,
          email_normalized  text        not null,
          secret_hash       text        not null unique,
          attempts          integer     not null default 0,
          expires_at        timestamptz not null,
          consumed_at       timestamptz,
          ip_hash           text,
          user_agent_hash   text,
          created_at        timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists auth_email_challenges_email_channel_idx
           on auth_email_challenges (email_normalized, channel, created_at desc)`,
      );
      await db.query(
        `create index if not exists auth_email_challenges_expires_idx
           on auth_email_challenges (expires_at)`,
      );
    },
  },
  {
    name: "0011_email_rate_limits",
    async up(db) {
      await db.query(`
        create table if not exists auth_email_rate_limits (
          key          text        primary key,
          window_start timestamptz not null,
          count        integer     not null default 0,
          updated_at   timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists auth_email_rate_limits_window_idx
           on auth_email_rate_limits (window_start)`,
      );
    },
  },
  {
    name: "0012_webauthn_recovery_codes",
    async up(db) {
      // Credenciais WebAuthn (passkeys) ligadas a um utilizador autenticado.
      await db.query(`
        create table if not exists webauthn_credentials (
          id             uuid primary key,
          user_id        uuid not null references users(id) on delete cascade,
          credential_id  text not null unique,
          public_key_b64 text not null,
          sign_count     bigint not null default 0 check (sign_count >= 0),
          transports     jsonb not null default '[]'::jsonb,
          aaguid         text,
          nickname       text,
          backed_up      boolean not null default false,
          created_at     timestamptz not null default now(),
          last_used_at   timestamptz
        )
      `);
      await db.query(
        `create index if not exists webauthn_credentials_user_created_idx
           on webauthn_credentials (user_id, created_at desc)`,
      );

      // Desafios WebAuthn: uso único, expiração curta, propósito definido.
      await db.query(`
        create table if not exists webauthn_challenges (
          id            uuid primary key,
          user_id       uuid references users(id) on delete cascade,
          purpose       text not null check (purpose in ('registration', 'authentication', 'step_up')),
          challenge_hash text not null unique,
          expires_at    timestamptz not null,
          used_at       timestamptz,
          created_at    timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists webauthn_challenges_user_purpose_idx
           on webauthn_challenges (user_id, purpose, expires_at desc)`,
      );

      // Códigos de recuperação de uso único, guardados só como hash.
      await db.query(`
        create table if not exists recovery_codes (
          id         uuid primary key,
          user_id    uuid not null references users(id) on delete cascade,
          code_hash  text not null,
          used_at    timestamptz,
          created_at timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists recovery_codes_user_unused_idx
           on recovery_codes (user_id, used_at)`,
      );
    },
  },
  {
    name: "0013_indices_expiracao",
    async up(db) {
      // Índice para limpeza eficiente de sessões opacas expiradas ou revogadas.
      await db.query(
        `create index if not exists auth_sessions_expires_idx
           on auth_sessions (expires_at)`,
      );

      // Índice para limpeza eficiente de desafios de ligação expirados.
      await db.query(
        `create index if not exists account_link_challenges_expires_idx
           on account_link_challenges (expires_at)`,
      );

      // Índice global de expiração de desafios WebAuthn (complementa o
      // webauthn_challenges_user_purpose_idx para varreduras por expiração).
      await db.query(
        `create index if not exists webauthn_challenges_expires_idx
           on webauthn_challenges (expires_at)`,
      );
    },
  },
  {
    name: "0014_forum_notifications_moderation",
    async up(db) {
      // ── Notificações in-app do fórum: respostas e menções.
      await db.query(`
        create table if not exists forum_notifications (
          id             uuid primary key,
          user_id        uuid not null references users(id) on delete cascade,
          actor_user_id  text,
          thread_slug    text not null,
          reply_id       text,
          kind           text not null
                         check (kind in ('reply', 'mention', 'moderation')),
          read_at        timestamptz,
          created_at     timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists forum_notifications_user_read_created_idx
           on forum_notifications (user_id, read_at, created_at desc)`,
      );

      // ── Denúncias de tópicos e respostas (moderação assistida).
      await db.query(`
        create table if not exists forum_reports (
          id               uuid primary key,
          thread_slug      text,
          reply_id         text,
          reporter_user_id uuid references users(id) on delete set null,
          reason           text not null,
          status           text not null
                           check (status in ('open', 'resolved', 'dismissed')),
          resolved_by      text,
          resolved_at      timestamptz,
          created_at       timestamptz not null default now()
        )
      `);
    },
  },
  {
    name: "0015_forum_moderation_actions",
    async up(db) {
      // Esconder/restaurar respostas sem apagar o registo forense.
      await db.query(`
        alter table forum_replies
          add column if not exists hidden boolean not null default false
      `);
      await db.query(
        `create index if not exists forum_replies_hidden_idx
           on forum_replies (hidden)`,
      );
    },
  },
  {
    name: "0016_forum_notification_prefs",
    async up(db) {
      // Preferências de notificação por utilizador: desativar reply/mention/
      // moderation globalmente. Default: tudo ativo (sem linha = padrão).
      await db.query(`
        create table if not exists forum_notification_preferences (
          user_id            uuid primary key references users(id) on delete cascade,
          notify_replies     boolean not null default true,
          notify_mentions    boolean not null default true,
          notify_moderation  boolean not null default true,
          updated_at         timestamptz not null default now()
        )
      `);

      // Silenciar tópico específico: o utilizador não recebe notificações
      // desse tópico mesmo que as preferências globais estejam ativas.
      await db.query(`
        create table if not exists forum_thread_mutes (
          user_id      uuid not null references users(id) on delete cascade,
          thread_slug  text not null,
          created_at   timestamptz not null default now(),
          primary key (user_id, thread_slug)
        )
      `);
      await db.query(
        `create index if not exists forum_thread_mutes_user_idx
           on forum_thread_mutes (user_id)`,
      );
    },
  },
  {
    name: "0017_forum_author_edit",
    async up(db) {
      // Edição e apagamento lógico pelo autor: registar quando um tópico ou
      // resposta foi alterado, e quando o autor removeu o próprio conteúdo.
      await db.query(`
        alter table forum_threads
          add column if not exists edited_at timestamptz
      `);
      await db.query(`
        alter table forum_threads
          add column if not exists deleted_by_author_at timestamptz
      `);
      await db.query(`
        alter table forum_replies
          add column if not exists edited_at timestamptz
      `);
      await db.query(`
        alter table forum_replies
          add column if not exists deleted_by_author_at timestamptz
      `);
    },
  },
  {
    name: "0018_forum_bookmarks",
    async up(db) {
      // Guardados de tópicos: lista pessoal de tópicos para reler mais tarde.
      // Independente de notificações, mutes e regras de moderação.
      await db.query(`
        create table if not exists forum_thread_bookmarks (
          user_id      uuid not null references users(id) on delete cascade,
          thread_slug  text not null,
          created_at   timestamptz not null default now(),
          primary key (user_id, thread_slug)
        )
      `);
      await db.query(
        `create index if not exists forum_thread_bookmarks_user_idx
           on forum_thread_bookmarks (user_id)`,
      );
    },
  },
  {
    name: "0019_forum_presence",
    async up(db) {
      // Presença online: registo de sessões ativas no fórum.
      // Sem IP nem PII para visitantes (user_id null quando não autenticado).
      await db.query(`
        create table if not exists presence_sessions (
          session_key   text not null primary key,
          user_id       uuid references users(id) on delete cascade,
          last_seen_at  timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists presence_sessions_user_idx
           on presence_sessions (user_id)`,
      );
      await db.query(
        `create index if not exists presence_sessions_last_seen_idx
           on presence_sessions (last_seen_at)`,
      );
    },
  },
  {
    name: "0020_member_profile_extras",
    async up(db) {
      // Perfil rico: bio, assinatura e avatar URL do utilizador.
      await db.query(`
        alter table users
          add column if not exists avatar_url text
      `);
      await db.query(`
        alter table users
          add column if not exists bio text
      `);
      await db.query(`
        alter table users
          add column if not exists signature text
      `);
    },
  },
  {
    name: "0021_forum_thread_reads",
    async up(db) {
      // Lê-se um tópico: regista quando o utilizador o abriu pela última vez.
      // Chave composta (user_id, thread_slug) para upsert idempotente.
      // last_read_at vem da camada aplicacional (ISO string) para não depender
      // de `now()` do servidor — importante para o MemoryDialect em testes.
      await db.query(`
        create table if not exists forum_thread_reads (
          user_id      uuid not null references users(id) on delete cascade,
          thread_slug  text not null,
          last_read_at timestamptz not null,
          primary key (user_id, thread_slug)
        )
      `);
      await db.query(
        `create index if not exists idx_forum_thread_reads_user_read_at
           on forum_thread_reads (user_id, last_read_at desc)`,
      );
    },
  },
  {
    name: "0022_activity_mentions",
    async up(db) {
      // Menções de atividade: cada menção @handle num post gera uma linha
      // por utilizador mencionado, filtrável por servidor (mutes, ocultas,
      // área). Chave única (target_user_id, source_type, source_id) garante
      // upsert idempotente ao criar ou editar um post.
      await db.query(`
        create table if not exists activity_mentions (
          id                text primary key,
          target_user_id    uuid not null references users(id) on delete cascade,
          source_type       text not null
                            check (source_type in ('mention', 'reply_mention', 'thread_activity')),
          source_id         text not null,
          area              text not null,
          thread_slug       text not null,
          thread_title      text not null,
          reply_id          text,
          anchor            text,
          actor_id          text not null,
          actor_handle      text not null,
          actor_display_name text not null,
          actor_avatar_url  text,
          excerpt           text not null,
          edited_at         timestamptz,
          created_at        timestamptz not null default now(),
          read_at           timestamptz,
          unique (target_user_id, source_type, source_id)
        )
      `);
      await db.query(
        `create index if not exists activity_mentions_target_read_created_idx
           on activity_mentions (target_user_id, read_at, created_at desc)`,
      );
      await db.query(
        `create index if not exists activity_mentions_target_area_idx
           on activity_mentions (target_user_id, area)`,
      );
    },
  },
  {
    name: "0023_forum_team_rank",
    async up(db) {
      // Rank e equipa do utilizador no fórum: mostrados no avatar e no autor
      // do tópico/resposta. O rank vem do env (ex.: admin) e a equipa é uma
      // adesão opcional (ex.: "Moderação").
      await db.query(`
        alter table users
          add column if not exists team text
      `);
      await db.query(`
        alter table users
          add column if not exists rank text
      `);
    },
  },
  {
    name: "0024_forum_short_id_solution_karma",
    async up(db) {
      // Karma do utilizador no fórum.
      await db.query(`
        alter table users
          add column if not exists karma integer not null default 0
      `);

      // shortId numérico curto para URLs públicas de tópico.
      // A coluna começa preenchível; o preenchimento de threads existentes é
      // feito na camada da aplicação (ler `shortId ?? index+1`).
      await db.query(`
        alter table forum_threads
          add column if not exists short_id integer
      `);
      await db.query(`
        create unique index if not exists forum_threads_short_id_idx
          on forum_threads (short_id)
      `);

      // Ligação da resposta marcada como solução.
      await db.query(`
        alter table forum_threads
          add column if not exists solution_reply_id text
            references forum_replies(id) on delete set null
      `);
    },
  },
  {
    name: "0025_media_upload_rate_limits",
    async up(db) {
      // Janela deslizante por hora para uploads de fórum: uma linha por
      // utilizador e hora. O counter usa UPSERT no Postgres; em memória a
      // aplicação mantém o próprio contador e esta tabela fica só para o
      // adapter de produção.
      await db.query(`
        create table if not exists media_upload_rate_limits (
          key           text primary key,
          window_start  timestamptz not null,
          count         integer not null default 0,
          updated_at    timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists media_upload_rate_limits_window_start_idx
           on media_upload_rate_limits (window_start)`,
      );
    },
  },
  {
    name: "0026_media_uploads",
    async up(db) {
      // Rastreio de uploads de imagem do fórum para detetar e limpar ficheiros
      // órfãos (upload confirmado mas nunca anexado a um tópico ou resposta).
      await db.query(`
        create table if not exists media_uploads (
          key          text primary key,
          user_id      uuid not null references users(id) on delete cascade,
          status       text not null default 'pending'
                       check (status in ('pending', 'attached', 'orphaned')),
          url          text,
          created_at   timestamptz not null default now(),
          attached_at  timestamptz
        )
      `);
      await db.query(
        `create index if not exists media_uploads_user_status_idx
           on media_uploads (user_id, status)`,
      );
      await db.query(
        `create index if not exists media_uploads_created_at_idx
           on media_uploads (created_at)`,
      );
    },
  },
  {
    name: "0027_forum_hierarchy_and_prefixes",
    async up(db) {
      // ── Blocos principais (secções) que agrupam as áreas na página /forum.
      await db.query(`
        create table if not exists forum_sections (
          id            text primary key,
          slug          text not null unique,
          title         text not null,
          description   text,
          display_order integer not null default 0,
          created_at    timestamptz not null default now()
        )
      `);

      // ── Áreas / subfóruns. Contadores desnaturalizados evitam COUNT(*) e
      //     JOIN pesados a cada carregamento da página /forum.
      await db.query(`
        create table if not exists forum_categories (
          id               text primary key,
          section_id       text not null,
          slug             text not null unique,
          name             text not null,
          description      text not null,
          icon             text not null default 'folder',
          display_order    integer not null default 0,
          is_staff_only    boolean not null default false,
          threads_count    integer not null default 0,
          replies_count    integer not null default 0,
          last_thread_id   text,
          last_activity_at timestamptz,
          created_at       timestamptz not null default now()
        )
      `);
      await db.query(
        `create index if not exists idx_forum_categories_section_order
           on forum_categories (section_id, display_order)`,
      );

      // ── Prefixos de tópico ([Dúvida], [Guia], etc.), usados para etiquetar
      //     e filtrar tópicos dentro de cada área.
      await db.query(`
        create table if not exists forum_prefixes (
          id             text primary key,
          slug           text not null unique,
          label          text not null,
          color_token    text not null,
          display_order  integer not null default 0,
          is_staff_only  boolean not null default false
        )
      `);

      // Ligação aos tópicos existentes: cada thread pertence a uma área e
      // pode ter um prefixo opcional. `is_pinned` separa tópicos fixos.
      await db.query(
        `alter table forum_threads
           add column if not exists category_id text`,
      );
      await db.query(
        `alter table forum_threads
           add column if not exists prefix_id text`,
      );
      await db.query(
        `alter table forum_threads
           add column if not exists is_pinned boolean not null default false`,
      );
      await db.query(
        `alter table forum_threads
           add column if not exists is_locked boolean not null default false`,
      );
      await db.query(
        `create index if not exists idx_forum_threads_category_pinned_activity
           on forum_threads (category_id, is_pinned desc, updated_at desc)`,
      );
      await db.query(
        `create index if not exists idx_forum_threads_prefix
           on forum_threads (prefix_id) where prefix_id is not null`,
      );

      // Seed idempotente da taxonomia (só no Postgres; o motor de teste em
      // memória cria as tabelas mas deixa-as vazias, o que é suficiente).
      if (db.kind === "postgres") {
        await seedForumTaxonomy(db);

        // Mapeia categorias antigas (coluna `category`) para os novos IDs de
        // categoria, com fallback para duvidas-aula, para nenhum tópico ficar
        // órfão.
        await db.query(
          `update forum_threads
             set category_id = 'duvidas-aula'
           where category = 'ajuda' and category_id is null`,
        );
        await db.query(
          `update forum_threads
             set category_id = 'labs-wiki'
           where category = 'laboratorios' and category_id is null`,
        );
        await db.query(
          `update forum_threads
             set category_id = 'projetos-showcase'
           where category = 'projetos' and category_id is null`,
        );
        await db.query(
          `update forum_threads
             set category_id = 'carreira-offtopic'
           where category = 'carreira' and category_id is null`,
        );
        await db.query(
          `update forum_threads
             set category_id = 'meta-bitraiz'
           where category = 'meta' and category_id is null`,
        );
        await db.query(
          `update forum_threads
             set category_id = 'duvidas-aula'
           where category_id is null`,
        );

        // Recalcula contadores desnaturalizados de cada categoria.
        await db.query(`
          update forum_categories c
          set threads_count = (
            select count(*) from forum_threads t
            where t.category_id = c.id
          ),
          replies_count = (
            select count(*) from forum_replies r
            join forum_threads t on t.id = r.thread_id
            where t.category_id = c.id
          )
        `);
      }
    },
  },
  {
    name: "0028_forum_notifications",
    async up(db) {
      // A tabela forum_notifications já existe (migração 0014). Acrescenta
      // colunas que faltam para suportar menções, soluções e metadados.
      await db.query(`
        alter table forum_notifications
          add column if not exists target_type text,
          add column if not exists target_id text,
          add column if not exists target_title text,
          add column if not exists metadata jsonb default '{}'::jsonb
      `);
      await db.query(`
        create index if not exists forum_notifications_user_unread_idx
          on forum_notifications (user_id, read_at, created_at desc)
          where read_at is null;
      `);
    },
  },
  {
    name: "0029_forum_fulltext_search",
    async up(db) {
      // Pesquisa full-text nativa com tsvector/GIN em português. O motor de
      // memória (testes) não executa índices GIN nem funções de tsvector, por
      // isso este passo é ignorado nele; a query tem um fallback em JS.
      if (db.kind === "memory") return;
      await db.query(`
        create index if not exists idx_forum_threads_fts
          on forum_threads
          using gin (to_tsvector('portuguese', coalesce(title, '') || ' ' || coalesce(body, '')))
      `);
      await db.query(`
        create index if not exists idx_forum_replies_fts
          on forum_replies
          using gin (to_tsvector('portuguese', coalesce(body, '')))
      `);
    },
  },
  {
    name: "0030_forum_lab_threads",
    async up(db) {
      // Liga um tópico-mãe do fórum a um laboratório específico do site,
      // permitindo um "tópico oficial de dúvidas" por lab sem fragmentação.
      await db.query(`
        alter table forum_threads
          add column if not exists linked_lab_slug text
      `);
      // Índice único parcial: cada lab tem no máximo 1 tópico-mãe oficial.
      // Protege contra condições de corrida em criações simultâneas.
      await db.query(`
        create unique index if not exists idx_forum_threads_linked_lab_slug
          on forum_threads (linked_lab_slug)
          where linked_lab_slug is not null
      `);
    },
  },
  {
    name: "0031_user_nick",
    async up(db) {
      // Nick publico, escolhido pelo utilizador. Unico e opcional: quando
      // preenchido, substitui o handle/email como nome de exibicao no forum.
      await db.query(`
        alter table users
          add column if not exists nick text unique
      `);
    },
  },
  {
    name: "0032_mensagens_privadas",
    async up(db) {
      // Conversas 1:1 entre dois utilizadores. A restricao de unicidade garante
      // que nao ha duas conversas para o mesmo par (independente da ordem).
      await db.query(`
        create table if not exists private_conversations (
          id              uuid primary key,
          participant_a_id text not null,
          participant_b_id text not null,
          created_at      timestamptz not null default now(),
          updated_at      timestamptz not null default now()
        )
      `);
      await db.query(`
        create unique index if not exists idx_private_conversations_participants
          on private_conversations (least(participant_a_id, participant_b_id), greatest(participant_a_id, participant_b_id))
      `);

      // Mensagens dentro de uma conversa.
      await db.query(`
        create table if not exists private_messages (
          id              uuid primary key,
          conversation_id text not null,
          sender_id       text not null,
          body            text not null,
          read_at         timestamptz,
          created_at      timestamptz not null default now()
        )
      `);
      await db.query(`
        create index if not exists idx_private_messages_conversation_created
          on private_messages (conversation_id, created_at desc)
      `);
      await db.query(`
        create index if not exists idx_private_messages_unread
          on private_messages (conversation_id, read_at)
          where read_at is null
      `);
    },
  },
  {
    name: "0033_forum_category_colors",
    async up(db) {
      // Cor opcional de cada categoria do fórum, usada para colorir o nick do
      // autor do último tópico e numa legenda na página inicial.
      await db.query(`
        alter table forum_categories
          add column if not exists color text
      `);
    },
  },
  {
    name: "0034_forum_thread_views",
    async up(db) {
      // Contador de visualizações de cada tópico do fórum, usado na listagem
      // de categorias. Incrementado em cada visita à página do tópico.
      await db.query(`
        alter table forum_threads
          add column if not exists views_count integer not null default 0
      `);
    },
  },
  {
    name: "0035_forum_integrity",
    async up(db) {
      // ── Chaves estrangeiras que faltavam: proteger contra órfãos quando um
      //    tópico, resposta ou categoria é apagado.
      await db.query(`
        alter table forum_threads
          add constraint forum_threads_category_id_fkey
          foreign key (category_id) references forum_categories(id) on delete restrict
      `);
      await db.query(`
        alter table forum_notifications
          add constraint forum_notifications_thread_slug_fkey
          foreign key (thread_slug) references forum_threads(slug) on delete cascade
      `);
      await db.query(`
        alter table forum_notifications
          add constraint forum_notifications_reply_id_fkey
          foreign key (reply_id) references forum_replies(id) on delete set null
      `);
      await db.query(`
        alter table forum_reports
          add constraint forum_reports_thread_slug_fkey
          foreign key (thread_slug) references forum_threads(slug) on delete cascade
      `);
      await db.query(`
        alter table forum_reports
          add constraint forum_reports_reply_id_fkey
          foreign key (reply_id) references forum_replies(id) on delete set null
      `);
      await db.query(`
        alter table forum_thread_mutes
          add constraint forum_thread_mutes_thread_slug_fkey
          foreign key (thread_slug) references forum_threads(slug) on delete cascade
      `);
      await db.query(`
        alter table forum_thread_bookmarks
          add constraint forum_thread_bookmarks_thread_slug_fkey
          foreign key (thread_slug) references forum_threads(slug) on delete cascade
      `);
      await db.query(`
        alter table forum_thread_reads
          add constraint forum_thread_reads_thread_slug_fkey
          foreign key (thread_slug) references forum_threads(slug) on delete cascade
      `);

      // ── Trigger que mantém forum_threads.updated_at atualizado automaticamente,
      //    para não depender apenas da camada da aplicação.
      await db.query(`
        create or replace function set_forum_threads_updated_at()
        returns trigger as $$
        begin
          new.updated_at = now();
          return new;
        end;
        $$ language plpgsql
      `);
      await db.query(`
        drop trigger if exists forum_threads_updated_at_trg on forum_threads
      `);
      await db.query(`
        create trigger forum_threads_updated_at_trg
          before update on forum_threads
          for each row
          execute function set_forum_threads_updated_at()
      `);

      // ── Função para reconciliar contadores desnaturalizados de categorias.
      await db.query(`
        create or replace function reconcile_forum_counters()
        returns void as $$
        begin
          update forum_categories c
          set threads_count = (
            select count(*) from forum_threads t where t.category_id = c.id
          ),
          replies_count = (
            select count(*) from forum_replies r
            join forum_threads t on t.id = r.thread_id
            where t.category_id = c.id
          ),
          last_thread_id = (
            select t.id from forum_threads t
            where t.category_id = c.id
            order by t.created_at desc
            limit 1
          ),
          last_activity_at = (
            select max(t.updated_at) from forum_threads t
            where t.category_id = c.id
          );
        end;
        $$ language plpgsql
      `);
    },
  },
  {
    name: "0036_user_points_rewards",
    async up(db) {
      // Pontos gastáveis (separados do karma de reputação permanente).
      await db.query(`
        alter table users
          add column if not exists points integer not null default 0
      `);

      // Histórico de transações de pontos (ganho e gasto).
      await db.query(`
        create table if not exists point_transactions (
          id text primary key,
          user_id uuid not null,
          amount integer not null,
          type text not null,
          reference_id text,
          reference_type text,
          created_at timestamptz not null default now()
        )
      `);
      await db.query(`
        create index if not exists point_transactions_user_id_idx
          on point_transactions(user_id)
      `);
      await db.query(`
        create index if not exists point_transactions_created_at_idx
          on point_transactions(created_at desc)
      `);

      // Catálogo de recompensas trocáveis por pontos.
      await db.query(`
        create table if not exists rewards (
          id text primary key,
          name text not null,
          description text,
          cost integer not null,
          type text not null,
          config jsonb,
          active boolean not null default true,
          created_at timestamptz not null default now()
        )
      `);
      await db.query(`
        create index if not exists rewards_active_idx on rewards(active)
      `);

      // Resgates de recompensas por utilizador.
      await db.query(`
        create table if not exists user_reward_redemptions (
          id text primary key,
          user_id uuid not null,
          reward_id text not null,
          points_spent integer not null,
          redeemed_at timestamptz not null default now(),
          fulfilled boolean not null default false,
          fulfilled_at timestamptz
        )
      `);
      await db.query(`
        create index if not exists user_reward_redemptions_user_id_idx
          on user_reward_redemptions(user_id)
      `);
      await db.query(`
        create index if not exists user_reward_redemptions_reward_id_idx
          on user_reward_redemptions(reward_id)
      `);
    },
  },
  {
    name: "0037_forum_categories_main",
    async up(db) {
      // Garante as categorias principais que o fórum expõe em /forum/c/<slug>
      // (ajuda, laboratorios, projetos, carreira, meta), idempotentes, e
      // re-mapeia threads legados para a categoria correspondente.
      await db.query(`
        insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
        values ('ajuda', 'sec-academia', 'ajuda', 'Ajuda & Dúvidas', 'Dúvidas gerais de Linux, redes, programação e resolução de problemas.', 'question', 1, false)
        on conflict (slug) do nothing
      `);
      await db.query(`
        insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
        values ('laboratorios', 'sec-academia', 'laboratorios', 'Laboratórios Práticos', 'Exercícios do Lab Zero, sugestões para a Wiki e dúvidas sobre as bancadas.', 'flask', 2, false)
        on conflict (slug) do nothing
      `);
      await db.query(`
        insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
        values ('projetos', 'sec-comunidade', 'projetos', 'Projetos', 'Partilha o que estás a construir, pede feedback ou procura colaboradores.', 'rocket', 3, false)
        on conflict (slug) do nothing
      `);
      await db.query(`
        insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
        values ('carreira', 'sec-comunidade', 'carreira', 'Carreira', 'Mercado de TI em Portugal, recomendações de software open-source e hardware.', 'briefcase', 4, false)
        on conflict (slug) do nothing
      `);
      await db.query(`
        insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
        values ('meta', 'sec-comunidade', 'meta', 'Meta', 'Sugestões para a plataforma, reporte de bugs e anúncios oficiais da BitRaiz.', 'megaphone', 5, false)
        on conflict (slug) do nothing
      `);
      await db.query(`
        update forum_threads set category_id = 'ajuda'
         where category = 'ajuda' and category_id is null
      `);
      await db.query(`
        update forum_threads set category_id = 'laboratorios'
         where category = 'laboratorios' and category_id is null
      `);
      await db.query(`
        update forum_threads set category_id = 'projetos'
         where category = 'projetos' and category_id is null
      `);
      await db.query(`
        update forum_threads set category_id = 'carreira'
         where category = 'carreira' and category_id is null
      `);
      await db.query(`
        update forum_threads set category_id = 'meta'
         where category = 'meta' and category_id is null
      `);
      await db.query(`
        update forum_categories c
        set threads_count = (
          select count(*) from forum_threads t where t.category_id = c.id
        ),
        replies_count = (
          select count(*) from forum_replies r
          join forum_threads t on t.id = r.thread_id where t.category_id = c.id
        ),
        last_thread_id = (
          select t.id from forum_threads t
          where t.category_id = c.id order by t.created_at desc limit 1
        ),
        last_activity_at = (
          select max(t.updated_at) from forum_threads t where t.category_id = c.id
        )
      `);
    },
  },
  {
    name: "0038_forum_reputation_penalties",
    async up(db) {
      // Castigos de reputação: ajustes negativos auditáveis de karma e
      // pontos, com motivo e ator. O karma nunca fica negativo (piso 0).
      await db.query(`
        create table if not exists reputation_penalties (
          id text primary key,
          user_id uuid not null references users(id) on delete cascade,
          karma_delta integer not null,
          points_delta integer not null,
          reason text not null,
          actor_id uuid not null,
          created_at timestamptz not null default now()
        )
      `);
      await db.query(`
        create index if not exists reputation_penalties_user_id_idx
          on reputation_penalties(user_id)
      `);
      await db.query(`
        create index if not exists reputation_penalties_created_at_idx
          on reputation_penalties(created_at desc)
      `);
    },
  },
];

/** Nome do registo de migrações aplicadas. */
export const MIGRATIONS_TABLE = "schema_migrations";
