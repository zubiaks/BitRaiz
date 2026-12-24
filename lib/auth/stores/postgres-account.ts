/**
 * BitRaiz
 *
 * Responsabilidade:
 * Apagar uma conta — e só isso. Um sítio único onde se vê o que sai e o que
 * fica, em vez de três `delete` espalhados por rotas diferentes.
 *
 * O que **sai**: o utilizador, todas as sessões, os favoritos, os projetos
 * pessoais, o avatar, a assinatura e os uploads de fórum que não estão anexados.
 * Os últimos já têm `on delete cascade` no esquema, mas o cascade do Postgres
 * não conta a ninguém quantas linhas levou — e o utilizador tem direito a saber
 * o que se apagou. Os ficheiros de storage são apagados aqui, porque o cascade
 * não os alcança.
 *
 * O que **fica**, e porquê:
 * - **Contribuições.** São conteúdo editorial revisto e publicado. Apagá-las
 *   deixaria buracos no mural e nas páginas. O que se faz é tirar o autor:
 *   `author_name` passa a «Membro eliminado» e o e-mail é apagado. É
 *   exatamente o que a Política de Privacidade §16.3 descreve.
 * - **Nada mais.** Não há histórico de IP, nem registos de acesso, nem
 *   contadores de níveis.
 *
 * Dependências:
 * - lib/db/dialect
 * - lib/auth/store (ErasedAccount)
 *
 * Utilizado por:
 * - lib/auth/index.ts
 */

import "server-only";

import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type { ErasedAccount } from "@/lib/auth/store";
import { eraseMediaForUser } from "@/lib/media/erase";
import type { StorageClient } from "@/lib/media/storage-client";

/** O nome que fica nas contribuições de quem apagou a conta. */
export const DELETED_MEMBER = "Membro eliminado";

async function count(
  db: Dialect,
  sql: string,
  params: SqlValue[],
): Promise<number> {
  const { rowCount } = await db.query(sql, params);
  return rowCount;
}

export async function eraseAccount(
  db: Dialect,
  userId: string,
  storage: StorageClient | null = null,
): Promise<ErasedAccount> {
  if (!userId.trim()) {
    return {
      user: false,
      sessions: 0,
      favourites: 0,
      projects: 0,
      contributionsAnonymised: 0,
      identitiesDeleted: 0,
      authSessionsRevoked: 0,
      webauthnCredentialsDeleted: 0,
      webauthnChallengesDeleted: 0,
      recoveryCodesDeleted: 0,
      threadsAnonymised: 0,
      repliesAnonymised: 0,
      notificationsDeleted: 0,
      reportsAnonymized: 0,
      preferencesDeleted: 0,
      mutesDeleted: 0,
      bookmarksDeleted: 0,
      profileExtrasCleared: 0,
      threadReadsDeleted: 0,
      mediaFilesDeleted: 0,
      mediaUploadsDeleted: 0,
    };
  }

  // Tudo numa transação: ou sai a conta e fica o conteúdo anónimo, ou fica
  // exactamente como estava. A ordem é a do esquema — o fórum tem a anonimizar
  // o `author` ANTES do `delete from users`, porque `author_id` passa a `null`
  // por `on delete set null` e, depois disso, já não se consegue filtrar por
  // `userId`. As tabelas auth (0006) não têm FK para `users`, mas apagá-las
  // aqui, antes, evita ficar com órfãos.
  return await db.transaction(async (tx) => {
    // (a) Fórum: o texto do autor fica, a ligação à pessoa sai. Antes do delete.
    const threadsAnonymised = await count(
      tx,
      `update forum_threads set author = $1 where author_id = $2`,
      [DELETED_MEMBER, userId],
    );
    const repliesAnonymised = await count(
      tx,
      `update forum_replies set author = $1 where author_id = $2`,
      [DELETED_MEMBER, userId],
    );

    // (b) Contribuições por e-mail (ler o e-mail antes de apagar o user).
    const { rows: account } = await tx.query(
      `select email, avatar_url, signature from users where id = $1`,
      [userId],
    );
    const email =
      account[0]?.email == null ? null : String(account[0].email).trim();
    const contributionsAnonymised = email
      ? await count(
          tx,
          `update contributions
             set author_name = $1, author_email = null
           where lower(author_email) = $2`,
          [DELETED_MEMBER, email.toLowerCase()],
        )
      : 0;

    // (c) Modelo auth 0006: sessões e identidades do utilizador.
    const authSessionsRevoked = await count(
      tx,
      `delete from auth_sessions where user_id = $1`,
      [userId],
    );
    const identitiesDeleted = await count(
      tx,
      `delete from auth_identities where user_id = $1`,
      [userId],
    );

    // (c1) WebAuthn e códigos de recuperação (0012) — antes do users,
    // para não ficar com órfãos mesmo com ON DELETE CASCADE.
    const webauthnCredentialsDeleted = await count(
      tx,
      `delete from webauthn_credentials where user_id = $1`,
      [userId],
    );
    const webauthnChallengesDeleted = await count(
      tx,
      `delete from webauthn_challenges where user_id = $1`,
      [userId],
    );
    const recoveryCodesDeleted = await count(
      tx,
      `delete from recovery_codes where user_id = $1`,
      [userId],
    );

    // (c2) Notificações e denúncias do fórum (0014): apaga notificações do
    // utilizador e anonimiza o autor das denúncias que fez (preserva o
    // histórico de moderação sem expor quem denunciou).
    const notificationsDeleted = await count(
      tx,
      `delete from forum_notifications where user_id = $1`,
      [userId],
    );
    const reportsAnonymized = await count(
      tx,
      `update forum_reports set reporter_user_id = null where reporter_user_id = $1`,
      [userId],
    );

    // (c3) Preferências de notificação e mutes de tópico (0016): remove os
    // registos do utilizador ao apagar a conta.
    const preferencesDeleted = await count(
      tx,
      `delete from forum_notification_preferences where user_id = $1`,
      [userId],
    );
    const mutesDeleted = await count(
      tx,
      `delete from forum_thread_mutes where user_id = $1`,
      [userId],
    );

    // (c4) Guardados de tópico (0018): remove os registos do utilizador.
    const bookmarksDeleted = await count(
      tx,
      `delete from forum_thread_bookmarks where user_id = $1`,
      [userId],
    );

    // (c5) Perfil rico (0020): limpa avatar_url, bio e signature.
    const profileExtrasCleared = await count(
      tx,
      `update users
         set avatar_url = null, bio = null, signature = null
       where id = $1`,
      [userId],
    );

    const mediaErasure = await eraseMediaForUser(
      tx,
      userId,
      storage,
      account[0]?.avatar_url == null ? null : String(account[0].avatar_url),
      account[0]?.signature == null ? null : String(account[0].signature),
    );

    // (c6) Leituras de tópico do fórum (0021): remove os registos do utilizador.
    const threadReadsDeleted = await count(
      tx,
      `delete from forum_thread_reads where user_id = $1`,
      [userId],
    );

    // (d) Resto — e o `users` por último.
    const favourites = await count(
      tx,
      `delete from favourites where user_id = $1`,
      [userId],
    );
    const sessions = await count(
      tx,
      `delete from sessions where user_id = $1`,
      [userId],
    );
    const projects = await count(
      tx,
      `delete from projects where owner_id = $1`,
      [userId],
    );
    const user = await count(tx, `delete from users where id = $1`, [userId]);

    return {
      user: user > 0,
      sessions,
      favourites,
      projects,
      contributionsAnonymised,
      identitiesDeleted,
      authSessionsRevoked,
      webauthnCredentialsDeleted,
      webauthnChallengesDeleted,
      recoveryCodesDeleted,
      threadsAnonymised,
      repliesAnonymised,
      notificationsDeleted,
      reportsAnonymized,
      preferencesDeleted,
      mutesDeleted,
      bookmarksDeleted,
      profileExtrasCleared,
      threadReadsDeleted,
      mediaFilesDeleted: mediaErasure.objectsDeleted,
      mediaUploadsDeleted: mediaErasure.rowsDeleted,
    };
  });
}
