/**
 * BitRaiz — Layout do fórum.
 *
 * Garante que o PresenceHeartbeat esteja ativo em qualquer página do fórum,
 * não apenas no índice, para que quem está autenticado apareça como online
 * independentemente da secção em que navega.
 */
import { currentUser } from "@/lib/auth";
import { PresenceHeartbeat } from "@/components/forum/PresenceHeartbeat";
import { OnlineUsersBar } from "@/components/forum/OnlineUsersBar";

export default async function ForumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  return (
    <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
      <main style={{ flex: 1 }}>{children}</main>
      <aside>
        <OnlineUsersBar
          currentUser={user ? { id: user.id, handle: user.handle } : null}
        />
      </aside>
      <PresenceHeartbeat />
    </div>
  );
}
