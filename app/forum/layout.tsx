/**
 * BitRaiz — Layout do fórum.
 *
 * Garante que o PresenceHeartbeat esteja ativo em qualquer página do fórum,
 * não apenas no índice, para que quem está autenticado apareça como online
 * independentemente da secção em que navega.
 */
import { PresenceHeartbeat } from "@/components/forum/PresenceHeartbeat";
import { OnlineUsersBar } from "@/components/forum/OnlineUsersBar";

export default function ForumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
      <main style={{ flex: 1 }}>{children}</main>
      <aside>{<OnlineUsersBar />}</aside>
      <PresenceHeartbeat />
    </div>
  );
}
