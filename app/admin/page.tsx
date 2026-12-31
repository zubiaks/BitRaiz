import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { USER_ROLE_LABELS } from "@/lib/auth/permissions";
import { getAvailableAdminModules } from "@/lib/admin/modules";
import { getAuditStore } from "@/lib/admin/audit";
import { subjectFromAuthUser } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import { getForumNotifications, getBannedUsers } from "@/lib/forum";
import DirectoryTreePreview from "@/components/admin/DirectoryTreePreview";
import { ModerationSection } from "./moderacao-section";
import { AuditoriaSection } from "./auditoria-section";
import { BannedUsersSection } from "./banned-users-section";
import { ReputationSection } from "./reputation-section";
import { CategoriesPrefixesSection } from "./categories-prefixes-section";
import { RolesSection } from "./roles-section";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ auditoriaThread?: string }>;
}) {
  const user = await currentUser();
  const subject = subjectFromAuthUser(user);
  const modules = getAvailableAdminModules(subject);
  const { auditoriaThread } = await searchParams;

  if (!user || modules.length === 0) {
    notFound();
  }

  const tree = getForumDirectoryTree(user);
  const auditStore = await getAuditStore();
  const recentAudit = await auditStore.list({ limit: 10 });

  const notificationsStore = await getForumNotifications();
  const openReports = await notificationsStore.listReports("open", 10, 0);
  const bannedUsers = await getBannedUsers();
  const { getPostgresDialect } = await import("@/lib/db/postgres");
  const db = await getPostgresDialect();
  type PenaltyRow = {
    id: string;
    user_id: string;
    karma_delta: number;
    points_delta: number;
    reason: string;
    actor_id: string;
    created_at: Date;
    handle: string;
    display_name: string;
  };
  const penaltyRows = await db.query(
    `select p.id, p.user_id, p.karma_delta, p.points_delta, p.reason,
            p.actor_id, p.created_at, u.handle, u.display_name
       from reputation_penalties p
       join users u on u.id = p.user_id
      order by p.created_at desc
      limit 50`,
  );
  const initialPenalties = (penaltyRows.rows as PenaltyRow[]).map((row) => ({
    id: row.id,
    userId: row.user_id,
    handle: row.handle,
    displayName: row.display_name,
    karmaDelta: row.karma_delta,
    pointsDelta: row.points_delta,
    reason: row.reason,
    actorId: row.actor_id,
    createdAt: new Date(row.created_at).toISOString(),
  }));
  const rolesRows = await db.query(
    `select id, handle, nick, display_name, email, avatar_url, role, created_at from users order by created_at desc limit 200`,
  );
  const rolesUsers = rolesRows.rows.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    handle: String(r.handle),
    nick: r.nick ? String(r.nick) : null,
    displayName: String(r.display_name),
    email: r.email ? String(r.email) : null,
    avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
    role: String(r.role ?? "member"),
    createdAt: String(r.created_at),
  }));

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Ring 0 · Staff Console</p>
          <h1 className={styles.title}>Painel de Administração</h1>
          <p className={styles.subtitle}>
            Sessão ativa: <strong>{user.email ?? user.id}</strong> · Papel:{" "}
            <strong>{USER_ROLE_LABELS[subject.role]}</strong>
          </p>
        </div>

        <div className={styles.stats} aria-label="Resumo administrativo">
          <div className={styles.statBox}>
            <strong>{modules.length}</strong>
            <span>Módulos</span>
          </div>
          <div className={styles.statBox}>
            <strong>{tree.length}</strong>
            <span>Áreas</span>
          </div>
          <div className={styles.statBox}>
            <strong>{recentAudit.length}</strong>
            <span>Auditorias</span>
          </div>
          <div className={styles.statBox}>
            <strong>{openReports.length}</strong>
            <span>Denúncias abertas</span>
          </div>
        </div>
      </header>

      <section className={styles.board} aria-label="Módulos disponíveis">
        <div className={styles.boardHead}>
          <span>Módulo</span>
          <span>Permissão</span>
          <span>Estado</span>
        </div>

        {modules.map((mod) => (
          <div key={mod.id} className={styles.row}>
            <div>
              <h2 className={styles.threadTitle}>{mod.label}</h2>
              <p className={styles.threadExcerpt}>{mod.description}</p>
            </div>

            <div className={styles.countCell}>
              <strong>{mod.requiredPermission}</strong>
              <span>RBAC</span>
            </div>

            <div className={styles.activityCell}>
              <strong>Pronto</strong>
              <span>v0.20.1</span>
            </div>
          </div>
        ))}
      </section>

      <DirectoryTreePreview branches={tree} />

      <section
        className={styles.board}
        aria-label="Registo de auditoria recente"
      >
        <div className={styles.boardHead}>
          <span>Evento</span>
          <span>Alvo</span>
          <span>Ator</span>
          <span>Data</span>
        </div>

        {recentAudit.length === 0 ? (
          <div className={styles.row}>
            <p className={styles.threadExcerpt}>
              Sem registos de auditoria nesta sessão.
            </p>
          </div>
        ) : (
          recentAudit.map((entry) => (
            <div key={entry.id} className={styles.row}>
              <div>
                <h2 className={styles.threadTitle}>{entry.action}</h2>
                <p className={styles.threadExcerpt}>
                  {Object.keys(entry.metadata).length > 0
                    ? JSON.stringify(entry.metadata)
                    : "Sem metadados"}
                  {entry.requestId ? ` · req ${entry.requestId}` : ""}
                  {entry.ipHash ? ` · ip ${entry.ipHash}` : ""}
                </p>
              </div>

              <div className={styles.countCell}>
                <strong>{entry.targetType}</strong>
                <span>{entry.targetId}</span>
              </div>

              <div className={styles.activityCell}>
                <strong>{entry.actorRole ?? "sistema"}</strong>
                <span>{entry.actorId}</span>
              </div>

              <div className={styles.activityCell}>
                <strong>{entry.createdAt.slice(0, 10)}</strong>
                <span>{new Date(entry.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))
        )}
      </section>

      <p>
        <Link href="/forum">Voltar ao fórum</Link>
      </p>

      <ModerationSection initialReports={openReports} />

      <AuditoriaSection initialThreadSlug={auditoriaThread} />

      <BannedUsersSection initialUsers={bannedUsers} />

      <ReputationSection initialPenalties={initialPenalties} />

      <RolesSection
        initialUsers={rolesUsers}
        roles={["guest", "member", "editor", "mod", "super_mod", "admin"]}
      />

      <CategoriesPrefixesSection initialCategories={[]} initialPrefixes={[]} />

      <p>
        <Link href="/forum">Voltar ao fórum</Link>
      </p>
    </main>
  );
}
