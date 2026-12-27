import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getMessagesStore } from "@/lib/messages";
import AreaHeader from "@/components/layout/AreaHeader";

export const metadata: Metadata = {
  title: "Mensagens",
  description: "Conversas privadas na BitRaiz.",
  robots: { index: false, follow: false },
};

export default async function MensagensPage() {
  const user = await currentUser();
  const store = await getMessagesStore();

  if (!user) {
    return (
      <div className="pageNarrow">
        <AreaHeader
          area="personal"
          title="Mensagens privadas"
          description="Leia e envie mensagens diretas para outros utilizadores da BitRaiz."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Mensagens", href: "/mensagens" },
          ]}
        />
        <p>Inicie sessão para ver as tuas conversas privadas.</p>
      </div>
    );
  }

  let conversations: Array<{
    id: string;
    otherParticipantId: string;
    otherParticipantHandle: string;
    otherParticipantNick: string | null;
    otherParticipantDisplayName: string;
    otherParticipantAvatarUrl: string | null;
    lastMessageBody: string | null;
    lastMessageCreatedAt: string | null;
    unreadCount: number;
    updatedAt: string;
  }> = [];

  let error: string | null = null;

  if (store) {
    try {
      conversations = await store.listConversations(user.id);
    } catch {
      error = "Não foi possível carregar as conversas.";
    }
  } else {
    error = "Base de dados não configurada.";
  }

  const displayName = (c: (typeof conversations)[number]) =>
    c.otherParticipantNick ?? c.otherParticipantDisplayName ?? c.otherParticipantHandle;

  return (
    <div className="pageNarrow">
      <AreaHeader
        area="personal"
        title="Mensagens privadas"
        description="Conversas diretas com outros utilizadores da BitRaiz."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Mensagens", href: "/mensagens" },
        ]}
      />

      {error ? (
        <p className="error" role="alert">{error}</p>
      ) : null}

      {conversations.length === 0 ? (
        <p className="note">
          Ainda não tens conversas privadas. Começa uma nova conversa abaixo.
        </p>
      ) : (
        <ul
          style={{
            display: "grid",
            gap: "0.5rem",
            margin: 0,
            paddingLeft: 0,
            listStyle: "none",
          }}
        >
          {conversations.map((conv) => {
            const isUnread = conv.unreadCount > 0;
            return (
              <li
                key={conv.id}
                style={{
                  display: "flex",
                  gap: "0.75rem",
                  alignItems: "center",
                  padding: "0.75rem",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  background: isUnread ? "var(--surface-raised)" : "var(--surface)",
                  cursor: "pointer",
                  textDecoration: "none",
                }}
              >
                <span
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    background: "var(--surface-overlay)",
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: "0.5rem",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {displayName(conv)}
                    </span>
                    {isUnread ? (
                      <span
                        style={{
                          fontSize: "0.75rem",
                          background: "var(--brand)",
                          color: "#000",
                          borderRadius: "var(--radius-sm)",
                          padding: "0.1rem 0.4rem",
                        }}
                      >
                        {conv.unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <p
                    style={{
                      margin: "0.25rem 0 0",
                      fontSize: "0.875rem",
                      color: "var(--muted)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {conv.lastMessageBody ?? "Sem mensagens ainda."}
                  </p>
                </div>
                <Link href={`/mensagens/${conv.id}`} style={{ textDecoration: "none" }}>
                  <span
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--subtle)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {new Date(conv.updatedAt).toLocaleDateString("pt-PT", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p>
        <Link href="/perfil">Voltar ao perfil</Link> ·
        <Link href="/">{/* SITE name */}</Link>
      </p>
    </div>
  );
}
