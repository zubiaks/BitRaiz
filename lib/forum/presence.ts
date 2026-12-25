/**
 * BitRaiz — Presença online no fórum.
 *
 * Registo leve de sessões ativas. Sem IP nem PII para visitantes:
 * `user_id` fica null quando não há sessão autenticada.
 *
 * Utilizado por:
 * - app/api/forum/presenca/route.ts
 * - components/forum/PresenceHeartbeat.tsx
 */

import type { Dialect } from "@/lib/db/dialect";

const PRESENCE_WINDOW_MS = 5 * 60 * 1000; // 5 minutos

export type OnlineUser = {
  nick: string;
  userId: string;
  color: string;
};

const NICK_COLORS = [
  "#3b82f6", // azul
  "#10b981", // verde
  "#a855f7", // roxo
  "#f59e0b", // laranja
  "#ef4444", // vermelho
  "#ec4899", // rosa
  "#6366f1", // índigo
  "#06b6d4", // ciano
];

export function presenceWindowMs(): number {
  return PRESENCE_WINDOW_MS;
}

export function nickColor(nick: string): string {
  let hash = 0;
  for (let i = 0; i < nick.length; i++) {
    hash = (hash * 31 + nick.charCodeAt(i)) | 0;
  }
  return NICK_COLORS[Math.abs(hash) % NICK_COLORS.length];
}

export async function upsertPresence(
  db: Dialect,
  sessionKey: string,
  userId: string | null,
): Promise<void> {
  await db.query(
    `insert into presence_sessions (session_key, user_id, last_seen_at)
     values ($1, $2, $3)
     on conflict (session_key) do update
       set user_id = $2, last_seen_at = $3`,
    [sessionKey, userId, new Date()],
  );
}

export async function listOnlineUsers(
  db: Dialect,
  windowMs = PRESENCE_WINDOW_MS,
): Promise<OnlineUser[]> {
  const cutoff = new Date(Date.now() - windowMs);
  const { rows }: { rows: Record<string, unknown>[] } = await db.query(
    `select distinct on (u.id) u.id as user_id, u.handle as nick
       from presence_sessions p
       join users u on u.id = p.user_id::uuid
       where p.user_id is not null
         and p.last_seen_at >= $1
       order by u.id, p.last_seen_at desc`,
    [cutoff],
  );
  return rows
    .map((row) => {
      const nick = String(row.nick ?? "");
      if (!nick) return null;
      return {
        nick,
        userId: String(row.user_id ?? ""),
        color: nickColor(nick),
      };
    })
    .filter((user): user is OnlineUser => user !== null);
}

export async function countPresence(
  db: Dialect,
  windowMs = PRESENCE_WINDOW_MS,
): Promise<{ registados: number; visitantes: number }> {
  const cutoff = new Date(Date.now() - windowMs);
  const { rows }: { rows: Record<string, unknown>[] } = await db.query(
    `select user_id, count(*) as c
       from presence_sessions
       where last_seen_at >= $1
       group by user_id`,
    [cutoff],
  );

  let registados = 0;
  let visitantes = 0;

  for (const row of rows) {
    const userIdRaw = row.user_id;
    const countRaw = row.c;
    const count =
      typeof countRaw === "number" ? countRaw : Number(countRaw) || 0;
    if (userIdRaw == null || userIdRaw === "") {
      visitantes += count;
    } else {
      registados += count;
    }
  }

  return { registados, visitantes };
}

export async function cleanupPresence(
  db: Dialect,
  windowMs = PRESENCE_WINDOW_MS,
): Promise<void> {
  const cutoff = new Date(Date.now() - windowMs * 2); // retém 2 janelas
  await db.query(`delete from presence_sessions where last_seen_at < $1`, [
    cutoff,
  ]);
}
