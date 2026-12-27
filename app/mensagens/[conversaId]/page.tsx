import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getMessagesStore } from "@/lib/messages";
import AreaHeader from "@/components/layout/AreaHeader";
import MessageThread from "@/components/messages/MessageThread";
import MessageForm from "@/components/messages/MessageForm";

type RouteContext = {
  params: Promise<{ conversaId: string }>;
};

export async function generateMetadata(context: RouteContext): Promise<Metadata> {
  const { conversaId } = await context.params;
  return {
    title: `Conversa ${conversaId.slice(0, 8)}`,
    description: "Conversa privada na BitRaiz.",
    robots: { index: false, follow: false },
  };
}

export default async function ConversaPage(
  context: RouteContext,
) {
  const { conversaId } = await context.params;
  const user = await currentUser();
  const store = await getMessagesStore();

  if (!user) {
    return (
      <div className="pageNarrow">
        <AreaHeader
          area="personal"
          title="Mensagem privada"
          description="Leia e envie mensagens diretas."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Mensagens", href: "/mensagens" },
          ]}
        />
        <p>Inicie sessão para ver esta conversa.</p>
      </div>
    );
  }

  let conversation: {
    id: string;
    participantAId: string;
    participantBId: string;
    createdAt: string;
    updatedAt: string;
  } | null = null;
  let otherParticipant: {
    id: string;
    handle: string;
    nick: string | null;
    displayName: string;
    avatarUrl: string | null;
  } | null = null;
  let error: string | null = null;

  if (store) {
    try {
      conversation = await store.getConversation(conversaId, user.id);
      if (conversation) {
        const otherId =
          conversation.participantAId === user.id
            ? conversation.participantBId
            : conversation.participantAId;
        otherParticipant = await store.getUserById(otherId);
      } else {
        error = "Conversa não encontrada ou não tens acesso a ela.";
      }
    } catch {
      error = "Não foi possível carregar a conversa.";
    }
  } else {
    error = "Base de dados não configurada.";
  }

  if (error || !conversation || !otherParticipant) {
    return (
      <div className="pageNarrow">
        <AreaHeader
          area="personal"
          title="Mensagem privada"
          description="Leia e envie mensagens diretas."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Mensagens", href: "/mensagens" },
          ]}
        />
        {error ? (
          <p className="error" role="alert">{error}</p>
        ) : null}
        <p>
          <Link href="/mensagens">Voltar às conversas</Link>
        </p>
      </div>
    );
  }

  const displayName =
    otherParticipant.nick ?? otherParticipant.displayName ?? otherParticipant.handle;

  return (
    <div className="pageNarrow">
      <AreaHeader
        area="personal"
        title="Mensagem privada"
        description={`Conversa com ${displayName}.`}
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Mensagens", href: "/mensagens" },
          { label: displayName, href: `/mensagens/${conversaId}` },
        ]}
      />

      <div style={{ display: "grid", gap: "1rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "0.5rem" }}>
          <span
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              background: "var(--surface-overlay)",
              flexShrink: 0,
            }}
          />
          <div>
            <span style={{ fontWeight: 600 }}>{displayName}</span>
            <p style={{ margin: "0.125rem 0 0", fontSize: "0.875rem", color: "var(--muted)" }}>
              {otherParticipant.handle}
            </p>
          </div>
        </div>

        <MessageThread conversationId={conversaId} currentUserId={user.id} />

        <MessageForm
          conversationId={conversaId}
          onSuccess={() => {}}
        />

        <p>
          <Link href="/mensagens">Voltar às conversas</Link> ·
          <Link href="/perfil">Perfil</Link>
        </p>
      </div>
    </div>
  );
}
