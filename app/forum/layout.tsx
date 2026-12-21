/**
 * BitRaiz — Layout do fórum.
 *
 * Garante que o PresenceHeartbeat esteja ativo em qualquer página do fórum,
 * não apenas no índice, para que quem está autenticado apareça como online
 * independentemente da secção em que navega.
 */
import { PresenceHeartbeat } from "@/components/forum/PresenceHeartbeat";

export default function ForumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <PresenceHeartbeat />
    </>
  );
}
