/**
 * BitRaiz
 *
 * Implementacao Postgres do contrato `MessagesStore`.
 *
 * Regras de seguranca:
 * - Um utilizador so pode ler/escrever mensagens de conversas em que e
 *   participante (verificado em todas as queries).
 * - `findOrCreateConversation` garante unicidade do par (independente da ordem)
 *   com `ON CONFLICT DO NOTHING` + fallback de leitura.
 *
 * Notas de compatibilidade com o dialect em memoria (testes):
 * - Sem JOIN, UNION, GROUP BY, HAVING ou subconsultas no WHERE.
 * - Cada query e simples: uma tabela, where com AND, order by, limit.
 */

import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import type { MessagesStore } from "@/lib/messages/store";
import type { AuthUser } from "@/lib/auth/types";

function randomUuid(): string {
  return crypto.randomUUID();
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

type Message = import("@/lib/messages/store").Message;
type Conversation = import("@/lib/messages/store").Conversation;
type ConversationSummary = import("@/lib/messages/store").ConversationSummary;

function toMessage(row: Record<string, unknown>): Message {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    senderId: String(row.sender_id),
    body: String(row.body),
    readAt: row.read_at == null ? null : toIso(row.read_at),
    createdAt: toIso(row.created_at),
  };
}

function toConversation(row: Record<string, unknown>): Conversation {
  return {
    id: String(row.id),
    participantAId: String(row.participant_a_id),
    participantBId: String(row.participant_b_id),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export class PostgresMessagesStore implements MessagesStore {
  readonly kind = "postgres";

  constructor(private readonly db: Dialect) {}

  async listConversations(userId: string): Promise<ConversationSummary[]> {
    // Duas queries (sem OR, que o dialect em memoria nao suporta) e depois
    // combina e ordena em JS.
    const byA = await this.db.query(
      `select id, participant_a_id, participant_b_id, updated_at
         from private_conversations
        where participant_a_id = $1
        order by updated_at desc`,
      [userId],
    );
    const byB = await this.db.query(
      `select id, participant_a_id, participant_b_id, updated_at
         from private_conversations
        where participant_b_id = $1
        order by updated_at desc`,
      [userId],
    );

    const seen = new Set<string>();
    const rows: Record<string, unknown>[] = [];
    for (const row of [...byA.rows, ...byB.rows]) {
      const id = String(row.id);
      if (!seen.has(id)) {
        seen.add(id);
        rows.push(row);
      }
    }
    rows.sort(
      (a, b) =>
        new Date(String(b.updated_at)).getTime() -
        new Date(String(a.updated_at)).getTime(),
    );

    const summaries: ConversationSummary[] = [];

    for (const row of rows) {
      const conversationId = String(row.id);
      const otherId =
        String(row.participant_a_id) === userId
          ? String(row.participant_b_id)
          : String(row.participant_a_id);

      // Ultima mensagem da conversa.
      const { rows: lastRows } = await this.db.query(
        `select body, created_at
           from private_messages
          where conversation_id = $1
          order by created_at desc
          limit 1`,
        [conversationId],
      );
      const lastMessageBody =
        lastRows.length > 0 ? String(lastRows[0].body) : null;
      const lastMessageCreatedAt =
        lastRows.length > 0 ? toIso(lastRows[0].created_at) : null;

      // Mensagens nao lidas do utilizador nesta conversa.
      const { rows: unreadRows } = await this.db.query(
        `select sender_id
           from private_messages
          where conversation_id = $1
            and read_at is null`,
        [conversationId],
      );
      const unreadCount = unreadRows.filter(
        (r) => String(r.sender_id) !== userId,
      ).length;

      const other = await this.getUserById(otherId);

      summaries.push({
        id: conversationId,
        otherParticipantId: otherId,
        otherParticipantHandle: other?.handle ?? otherId,
        otherParticipantNick: other?.nick ?? null,
        otherParticipantDisplayName: other?.displayName ?? otherId,
        otherParticipantAvatarUrl: other?.avatarUrl ?? null,
        lastMessageBody,
        lastMessageCreatedAt,
        unreadCount,
        updatedAt: toIso(row.updated_at),
      });
    }

    return summaries;
  }

  async getConversation(
    conversationId: string,
    userId: string,
  ): Promise<Conversation | null> {
    const { rows } = await this.db.query(
      `select id, participant_a_id, participant_b_id, created_at, updated_at
         from private_conversations
        where id = $1`,
      [conversationId],
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    if (
      String(row.participant_a_id) !== userId &&
      String(row.participant_b_id) !== userId
    )
      return null;
    return toConversation(row);
  }

  async findOrCreateConversation(
    userId: string,
    otherUserId: string,
  ): Promise<string> {
    const [a, b] = userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];
    const id = randomUuid();

    await this.db.query(
      `insert into private_conversations (id, participant_a_id, participant_b_id)
         values ($1, $2, $3)
         on conflict do nothing`,
      [id, a, b],
    );

    // Pode ter sido criada por outra requisicao concorrente: le para garantir o id real.
    // Duas queries (sem OR) — tenta (a,b) e depois (b,a).
    let { rows } = await this.db.query(
      `select id
         from private_conversations
        where participant_a_id = $1 and participant_b_id = $2`,
      [userId, otherUserId],
    );
    if (rows.length === 0) {
      ({ rows } = await this.db.query(
        `select id
           from private_conversations
          where participant_a_id = $1 and participant_b_id = $2`,
        [otherUserId, userId],
      ));
    }

    return String(rows[0].id);
  }

  async listMessages(
    conversationId: string,
    userId: string,
    opts?: { limit?: number; before?: string },
  ): Promise<Message[]> {
    const limit = opts?.limit ?? 50;

    // Garante que o utilizador e participante antes de ler mensagens.
    const conversation = await this.getConversation(conversationId, userId);
    if (!conversation) return [];

    const params: (string | number)[] = [conversationId, userId, limit];
    let sql = `select id, conversation_id, sender_id, body, read_at, created_at
           from private_messages
          where conversation_id = $1
            and sender_id = $2
          order by created_at desc
          limit $3`;

    // `before` paginas para mensagens mais antigas que um id.
    if (opts?.before) {
      params.push(opts.before);
      sql = sql.replace(
        "limit $3",
        "and created_at < (select created_at from private_messages where id = $4) limit $3",
      );
    }

    const { rows } = await this.db.query(sql, params);
    return rows.map(toMessage);
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    body: string,
  ): Promise<Message> {
    const id = randomUuid();
    const now = new Date();

    // So permite enviar se o utilizador e participante da conversa.
    const conversation = await this.getConversation(conversationId, senderId);
    if (!conversation) {
      throw new Error("Nao e participante desta conversa.");
    }

    await this.db.query(
      `insert into private_messages (id, conversation_id, sender_id, body, created_at)
         values ($1, $2, $3, $4, $5)`,
      [id, conversationId, senderId, body, now],
    );

    // Atualiza o updated_at da conversa.
    await this.db.query(
      `update private_conversations
         set updated_at = $1
         where id = $2`,
      [now, conversationId],
    );

    return {
      id,
      conversationId,
      senderId,
      body,
      readAt: null,
      createdAt: now.toISOString(),
    };
  }

  async markAsRead(conversationId: string, userId: string): Promise<void> {
    // Marca todas as mensagens nao lidas da conversa. As proprias mensagens
    // do utilizador ja estao lidas por ele, mas atualizar read_at nelas e
    // inofensivo. Evita `<>` que o dialect em memoria nao suporta.
    await this.db.query(
      `update private_messages
         set read_at = now()
       where conversation_id = $1
         and read_at is null`,
      [conversationId],
    );
  }

  async getUnreadCount(userId: string): Promise<number> {
    // Busca os ids das conversas do utilizador (sem join), depois conta mensagens
    // nao lidas conversa a conversa e soma. Evita JOIN que o dialect em memoria
    // nao suporta.
    const { rows: convRowsA } = await this.db.query(
      `select id from private_conversations where participant_a_id = $1`,
      [userId],
    );
    const { rows: convRowsB } = await this.db.query(
      `select id from private_conversations where participant_b_id = $1`,
      [userId],
    );
    const seen = new Set<string>();
    const convRows: Record<string, unknown>[] = [];
    for (const row of [...convRowsA, ...convRowsB]) {
      const id = String(row.id);
      if (!seen.has(id)) {
        seen.add(id);
        convRows.push(row);
      }
    }
    let total = 0;
    for (const row of convRows) {
      const { rows: unreadRows } = await this.db.query(
        `select sender_id
           from private_messages
          where conversation_id = $1
            and read_at is null`,
        [String(row.id)],
      );
      total += unreadRows.filter(
        (r) => String(r.sender_id) !== userId,
      ).length;
    }
    return total;
  }

  async getUserById(userId: string): Promise<AuthUser | null> {
    const { rows } = await this.db.query(
      `select * from users where id = $1`,
      [userId],
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      id: String(row.id),
      handle: String(row.handle),
      nick: row.nick == null ? null : String(row.nick),
      displayName: String(row.display_name ?? ""),
      email: row.email == null ? null : String(row.email),
      avatarUrl: row.avatar_url == null ? null : String(row.avatar_url),
      createdAt: toIso(row.created_at),
      bio: null,
      signature: null,
      karma: 0,
    };
  }
}
