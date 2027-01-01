/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contas e sessões em Postgres, sobre o esquema da migração 0002.
 *
 * Notas:
 * - As datas são `timestamptz` e viajam como texto ISO. A sessão compara-se
 *   com `expires_at > $2` para funcionar de forma idêntica em Postgres e no
 *   motor em memória.
 * - `handle` é único. O GitHub muda de handle; quando colide com outra conta,
 *   acrescenta-se um sufixo em vez de falhar o login.
 *
 * Dependências:
 * - lib/db/dialect
 * - lib/auth/types, lib/auth/store
 */

import "server-only";

import { randomToken } from "@/lib/auth/tokens";
import type { Dialect } from "@/lib/db/dialect";
import type { AuthStore } from "@/lib/auth/store";
import type { AuthProvider, Session, StoredUser } from "@/lib/auth/types";

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

function toUser(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    handle: String(row.handle),
    nick: row.nick == null ? null : String(row.nick),
    displayName: String(row.display_name),
    email: row.email == null ? null : String(row.email),
    avatarUrl: row.avatar_url == null ? null : String(row.avatar_url),
    bio: row.bio == null ? null : String(row.bio),
    signature: row.signature == null ? null : String(row.signature),
    team: row.team == null ? null : String(row.team),
    rank: row.rank == null ? null : String(row.rank),
    karma: typeof row.karma === "number" ? row.karma : Number(row.karma ?? 0),
    points:
      typeof row.points === "number" ? row.points : Number(row.points ?? 0),
    role: row.role == null ? null : String(row.role),
    createdAt: toIso(row.created_at),
    provider: row.provider as AuthProvider,
    providerId: String(row.provider_id),
  };
}

export class PostgresAuthStore implements AuthStore {
  readonly kind = "postgres:auth";

  constructor(private readonly db: Dialect) {}

  private supportsExtendedUserCols: boolean | null = null;
  private supportsNickCol: boolean | null = null;

  private async hasExtendedUserColumns(): Promise<boolean> {
    if (this.supportsExtendedUserCols !== null)
      return this.supportsExtendedUserCols;
    try {
      // `points` é a coluna mais recente (migração 0036). Se existe, o
      // esquema alargado (bio, signature, team, rank, karma, points) está
      // completo; caso contrário, cai para as colunas base para evitar 500
      // em bases onde a migração ainda não foi aplicada.
      await this.db.query(`select karma, points from users limit 0`);
      this.supportsExtendedUserCols = true;
    } catch {
      this.supportsExtendedUserCols = false;
    }
    return this.supportsExtendedUserCols;
  }

  private async hasNickColumn(): Promise<boolean> {
    if (this.supportsNickCol !== null) return this.supportsNickCol;
    try {
      await this.db.query(`select nick from users limit 0`);
      this.supportsNickCol = true;
    } catch {
      this.supportsNickCol = false;
    }
    return this.supportsNickCol;
  }

  private async userColumns(): Promise<string> {
    const withNick = await this.hasNickColumn();
    const base = withNick
      ? "id, handle, nick, display_name, email, avatar_url, created_at, provider, provider_id, role"
      : "id, handle, display_name, email, avatar_url, created_at, provider, provider_id, role";
    const ext = withNick
      ? "id, handle, nick, display_name, email, avatar_url, bio, signature, team, rank, karma, points, created_at, provider, provider_id, role"
      : "id, handle, display_name, email, avatar_url, bio, signature, team, rank, karma, points, created_at, provider, provider_id, role";
    return (await this.hasExtendedUserColumns()) ? ext : base;
  }

  async findUserByProvider(
    provider: AuthProvider,
    providerId: string,
  ): Promise<StoredUser | null> {
    if (!providerId.trim()) return null;

    const cols = await this.userColumns();
    const { rows } = await this.db.query(
      `select ${cols} from users where provider = $1 and provider_id = $2`,
      [provider, providerId],
    );
    return rows.length > 0 ? toUser(rows[0]) : null;
  }

  async findUserById(id: string): Promise<StoredUser | null> {
    if (!id.trim()) return null;

    const cols = await this.userColumns();
    const { rows } = await this.db.query(
      `select ${cols} from users where id = $1`,
      [id],
    );
    return rows.length > 0 ? toUser(rows[0]) : null;
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    if (!email.trim()) return null;

    const cols = await this.userColumns();
    const { rows } = await this.db.query(
      `select ${cols} from users
        where lower(email) = lower($1)
        limit 1`,
      [email],
    );
    return rows.length > 0 ? toUser(rows[0]) : null;
  }

  async findUserByHandle(handle: string): Promise<StoredUser | null> {
    if (!handle || !handle.trim()) return null;

    const cols = await this.userColumns();
    const { rows } = await this.db.query(
      `select ${cols} from users
        where lower(handle) = lower($1)
        limit 1`,
      [handle.trim()],
    );
    return rows.length > 0 ? toUser(rows[0]) : null;
  }

  async upsertUser(user: StoredUser): Promise<StoredUser> {
    const existing = await this.findUserByProvider(
      user.provider,
      user.providerId,
    );

    const withNick = await this.hasNickColumn();
    const nextEmail = user.email ?? existing?.email ?? null;
    const nextNick = user.nick ?? existing?.nick ?? null;

    if (existing) {
      if (withNick) {
        await this.db.query(
          `update users
              set display_name = $1, email = $2, avatar_url = $3, karma = $4, points = $5, nick = $6, updated_at = now()
            where id = $7`,
          [
            user.displayName,
            nextEmail,
            user.avatarUrl,
            user.karma ?? 0,
            user.points ?? 0,
            nextNick,
            existing.id,
          ],
        );
      } else {
        await this.db.query(
          `update users
              set display_name = $1, email = $2, avatar_url = $3, karma = $4, points = $5, updated_at = now()
            where id = $6`,
          [
            user.displayName,
            nextEmail,
            user.avatarUrl,
            user.karma ?? 0,
            user.points ?? 0,
            existing.id,
          ],
        );
      }

      return {
        ...existing,
        displayName: user.displayName,
        email: nextEmail,
        avatarUrl: user.avatarUrl,
        karma: user.karma ?? existing.karma,
        nick: nextNick,
      };
    }

    const handle = await this.freeHandle(user.handle);
    const nick = user.nick ?? null;

    if (withNick) {
      await this.db.query(
        `insert into users
           (id, handle, nick, display_name, email, avatar_url, karma, points, provider, provider_id)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          user.id,
          handle,
          nick,
          user.displayName,
          user.email,
          user.avatarUrl,
          user.karma ?? 0,
          user.points ?? 0,
          user.provider,
          user.providerId,
        ],
      );
    } else {
      await this.db.query(
        `insert into users
           (id, handle, display_name, email, avatar_url, karma, points, provider, provider_id)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          user.id,
          handle,
          user.displayName,
          user.email,
          user.avatarUrl,
          user.karma ?? 0,
          user.points ?? 0,
          user.provider,
          user.providerId,
        ],
      );
    }

    return {
      ...user,
      handle,
      nick,
      karma: user.karma ?? 0,
      points: user.points ?? 0,
    };
  }

  /** Define ou altera o nick publico do utilizador. Devolve o nick gravado. */
  async updateNick(
    userId: string,
    nick: string | null,
  ): Promise<string | null> {
    const trimmed = nick?.trim();
    if (trimmed && trimmed.length < 3) {
      throw new Error("O nick precisa de pelo menos 3 caracteres.");
    }
    if (trimmed && trimmed.length > 30) {
      throw new Error("O nick pode ter no máximo 30 caracteres.");
    }
    if (trimmed && !/^[a-z0-9_-]+$/i.test(trimmed)) {
      throw new Error(
        "O nick so pode conter letras, numeros, traços e underline.",
      );
    }

    const existing = await this.findUserById(userId);
    if (!existing) throw new Error("Utilizador não encontrado.");

    const withNick = await this.hasNickColumn();
    if (!withNick) {
      throw new Error(
        "A coluna de nick ainda não está disponível na base de dados.",
      );
    }

    if (trimmed) {
      const ocupante = await this.findUserByHandle(trimmed);
      if (ocupante && ocupante.id !== userId) {
        throw new Error("Este nick já está em uso.");
      }
    }

    await this.db.query(
      `update users set nick = $1, updated_at = now() where id = $2`,
      [trimmed ?? null, userId],
    );

    return trimmed ?? null;
  }

  /** Define ou altera a bio pública do utilizador. Devolve a bio gravada. */
  async updateBio(userId: string, bio: string | null): Promise<string | null> {
    const trimmed = bio?.trim();
    if (trimmed && trimmed.length > 280) {
      throw new Error("A bio pode ter no máximo 280 carateres.");
    }

    const existing = await this.findUserById(userId);
    if (!existing) throw new Error("Utilizador não encontrado.");

    const extended = await this.hasExtendedUserColumns();
    if (!extended) {
      throw new Error(
        "A coluna de bio ainda não está disponível na base de dados.",
      );
    }

    await this.db.query(
      `update users set bio = $1, updated_at = now() where id = $2`,
      [trimmed ?? null, userId],
    );

    return trimmed ?? null;
  }

  /** `ana`, `ana-2`, `ana-3`… Um handle nunca rouba o lugar a outro. */
  private async freeHandle(wanted: string): Promise<string> {
    const base =
      wanted
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 30) || "utilizador";

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
      const { rows } = await this.db.query(
        `select id from users where handle = $1`,
        [candidate],
      );
      if (rows.length === 0) return candidate;
    }

    // Improvável, mas um login nunca deve falhar por causa do handle.
    return `${base}-${randomToken(4).toLowerCase()}`;
  }

  async createSession(session: Session): Promise<Session> {
    await this.db.query(
      `insert into sessions (token, user_id, created_at, expires_at)
       values ($1, $2, $3, $4)`,
      [session.token, session.userId, session.createdAt, session.expiresAt],
    );
    return session;
  }

  async findSession(token: string): Promise<Session | null> {
    if (!token.trim()) return null;

    const { rows } = await this.db.query(
      `select token, user_id, created_at, expires_at
         from sessions
        where token = $1 and expires_at > $2`,
      [token, new Date().toISOString()],
    );

    if (rows.length === 0) return null;
    const row = rows[0];

    return {
      token: String(row.token),
      userId: String(row.user_id),
      createdAt: toIso(row.created_at),
      expiresAt: toIso(row.expires_at),
    };
  }

  async deleteSession(token: string): Promise<void> {
    if (!token.trim()) return;
    await this.db.query(`delete from sessions where token = $1`, [token]);
  }

  async deleteSessionsForUser(userId: string): Promise<number> {
    if (!userId.trim()) return 0;

    const { rowCount } = await this.db.query(
      `delete from sessions where user_id = $1`,
      [userId],
    );
    return rowCount;
  }

  async pruneExpiredSessions(): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from sessions where expires_at <= $1`,
      [new Date().toISOString()],
    );
    return rowCount;
  }
}
