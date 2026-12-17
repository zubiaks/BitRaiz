/**
 * BitRaiz
 *
 * Responsabilidade:
 * Apagar uma conta — e só isso. Um sítio único onde se vê o que sai e o que
 * fica, em vez de três `delete` espalhados por rotas diferentes.
 *
 * O que **sai**: o utilizador, todas as sessões, os favoritos e os projetos
 * pessoais. Os três últimos já têm `on delete cascade` no esquema, mas o
 * cascade do Postgres não conta a ninguém quantas linhas levou — e o
 * utilizador tem direito a saber o que se apagou.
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
): Promise<ErasedAccount> {
  if (!userId.trim()) {
    return {
      user: false,
      sessions: 0,
      favourites: 0,
      projects: 0,
      contributionsAnonymised: 0,
    };
  }

  const favourites = await count(
    db,
    `delete from favourites where user_id = $1`,
    [userId],
  );

  const sessions = await count(db, `delete from sessions where user_id = $1`, [
    userId,
  ]);

  const projects = await count(db, `delete from projects where owner_id = $1`, [
    userId,
  ]);

  // Contribuições: o texto fica, o autor sai. `author_email` é o único campo
  // que ligava a linha a uma pessoa — a partir daqui não liga.
  //
  // Duas instruções e não uma com subconsulta: o e-mail é lido antes de a
  // conta desaparecer, e uma subconsulta dentro do `update` obrigaria o motor
  // de teste a suportar mais SQL do que precisa. Ler e depois apagar é mais
  // chato de ler e mais fácil de verificar.
  const { rows: account } = await db.query(
    `select email from users where id = $1`,
    [userId],
  );
  const email =
    account[0]?.email == null ? null : String(account[0].email).trim();

  const contributionsAnonymised = email
    ? await count(
        db,
        `update contributions
            set author_name = $1, author_email = null
          where lower(author_email) = $2`,
        [DELETED_MEMBER, email.toLowerCase()],
      )
    : 0;

  const user = await count(db, `delete from users where id = $1`, [userId]);

  return {
    user: user > 0,
    sessions,
    favourites,
    projects,
    contributionsAnonymised,
  };
}
