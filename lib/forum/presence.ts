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

export function presenceWindowMs(): number {
  return PRESENCE_WINDOW_MS;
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
): Promise<string[]> {
  const cutoff = new Date(Date.now() - windowMs);
  const { rows }: { rows: Record<string, unknown>[] } = await db.query(
    `select distinct u.handle
       from presence_sessions p
       join users u on u.id = p.user_id::uuid
       where p.user_id is not null
         and p.last_seen_at >= $1
       order by p.last_seen_at desc`,
    [cutoff],
  );
  return rows.map((row) => String(row.handle ?? "")).filter(Boolean);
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
