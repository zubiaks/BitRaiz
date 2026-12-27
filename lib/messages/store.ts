/**
 * BitRaiz
 *
 * Camada de mensagens privadas (PM) entre utilizadores.
 *
 * Responsabilidade:
 * - Definir o contrato da store de mensagens (interface `MessagesStore`)
 * e os tipos de conversa/mensagem.
 * - Tudo o resto (rotas, componentes) fala com esta interface, nunca com SQL.
 *
 * Dependências:
 * - lib/auth/types (AuthUser)
 *
 * Utilizado por:
 * - lib/messages/stores/postgres-messages.ts
 * - app/api/mensagens/*.ts
 */

import type { AuthUser } from "@/lib/auth/types";

export type Message = {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly body: string;
  readonly readAt: string | null;
  readonly createdAt: string;
};

export type Conversation = {
  readonly id: string;
  readonly participantAId: string;
  readonly participantBId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type ConversationSummary = {
  readonly id: string;
  readonly otherParticipantId: string;
  readonly otherParticipantHandle: string;
  readonly otherParticipantNick: string | null;
  readonly otherParticipantDisplayName: string;
  readonly otherParticipantAvatarUrl: string | null;
  readonly lastMessageBody: string | null;
  readonly lastMessageCreatedAt: string | null;
  readonly unreadCount: number;
  readonly updatedAt: string;
};

/**
 * Contrato da store de mensagens privadas.
 *
 * Implementacoes:
 * - PostgresMessagesStore (lib/messages/stores/postgres-messages.ts)
 */
export interface MessagesStore {
  readonly kind: string;

  /** Lista as conversas de um utilizador, com resumo da ultima mensagem. */
  listConversations(userId: string): Promise<ConversationSummary[]>;

  /** Devolve uma conversa pelo id, se o utilizador for participante. */
  getConversation(
    conversationId: string,
    userId: string,
  ): Promise<Conversation | null>;

  /** Busca uma conversa existente entre dois utilizadores ou cria uma nova. */
  findOrCreateConversation(userId: string, otherUserId: string): Promise<string>;

  /** Lista mensagens de uma conversa (mais recentes primeiro). */
  listMessages(
    conversationId: string,
    userId: string,
    opts?: { limit?: number; before?: string },
  ): Promise<Message[]>;

  /** Envia uma mensagem numa conversa. */
  sendMessage(
    conversationId: string,
    senderId: string,
    body: string,
  ): Promise<Message>;

  /** Marca todas as mensagens de uma conversa como lidas para o utilizador. */
  markAsRead(conversationId: string, userId: string): Promise<void>;

  /** Contagem de mensagens nao lidas de um utilizador em todas as conversas. */
  getUnreadCount(userId: string): Promise<number>;

  /** Nome do utilizador pelo id (para enriquecer resumos de conversa). */
  getUserById(userId: string): Promise<AuthUser | null>;
}
