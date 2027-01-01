import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthStore, currentUser } from "@/lib/auth";
import { resolveDisplayRankLabel } from "@/lib/auth/permissions";
import { formatDateLong } from "@/lib/date";
import { SITE } from "@/lib/site";
import AreaHeader from "@/components/layout/AreaHeader";
import { Avatar } from "@/components/media/Avatar";
import styles from "./UserPublic.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const store = await getAuthStore();
  const user = await store.findUserByHandle(handle);
  if (!user) {
    return { title: "Perfil não encontrado · BitRaiz" };
  }
  return {
    title: `${user.nick ?? user.displayName} · Perfil`,
    description: `Perfil público de ${user.nick ?? user.displayName} (@${user.handle}) na BitRaiz.`,
    alternates: { canonical: `/u/${user.handle}` },
    openGraph: {
      type: "profile",
      url: `/u/${user.handle}`,
      title: `${user.nick ?? user.displayName} · Perfil · BitRaiz`,
      description: user.bio ?? undefined,
      images: user.avatarUrl ? [{ url: user.avatarUrl }] : undefined,
    },
  };
}

type Props = {
  params: Promise<{ handle: string }>;
};

export default async function UserPublicPage({ params }: Props) {
  const { handle } = await params;
  const store = await getAuthStore();
  const viewer = await currentUser();
  const user = await store.findUserByHandle(handle);

  if (!user) {
    notFound();
  }

  const isOwner = Boolean(viewer && viewer.id === user.id);
  const displayName = user.nick ?? user.displayName;
  const displayRank = resolveDisplayRankLabel(user.role, user.rank, user.karma);
  const githubProfileUrl = [
    "https://github.com",
    encodeURIComponent(user.handle),
  ].join("/");

  return (
    <div className={`container ${styles.page}`}>
      <AreaHeader
        area="personal"
        title={displayName}
        description={`Perfil público de ${displayName}.`}
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Perfil", href: `/u/${user.handle}` },
        ]}
      />

      <div className={styles.card}>
        <div className={styles.avatarGroup}>
          {user.avatarUrl ? (
            <Avatar
              src={user.avatarUrl}
              displayName={displayName}
              size={160}
              circle
            />
          ) : (
            <span className={styles.avatarFallback} aria-hidden="true">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>

        <h1 className={styles.name}>{displayName}</h1>
        <p className={styles.handle}>
          <a href={githubProfileUrl} target="_blank" rel="noopener noreferrer">
            @{user.handle}
          </a>
        </p>

        <div className={styles.profileBadges}>
          {displayRank ? (
            <span className={styles.rankBadge}>{displayRank}</span>
          ) : null}
          <span className={styles.karmaBadge}>★ {user.karma ?? 0}</span>
        </div>

        {user.bio ? <p className={styles.bio}>{user.bio}</p> : null}

        {user.signature ? (
          <div className={styles.signatureBlock}>
            <img
              className={styles.signature}
              src={user.signature}
              alt="Assinatura"
              loading="lazy"
            />
          </div>
        ) : null}

        <dl className={styles.details}>
          <div>
            <dt>Membro desde</dt>
            <dd>
              <time dateTime={user.createdAt}>
                {formatDateLong(user.createdAt)}
              </time>
            </dd>
          </div>
          {user.team ? (
            <div>
              <dt>Equipa</dt>
              <dd>{user.team}</dd>
            </div>
          ) : null}
        </dl>

        {isOwner ? (
          <p className={styles.ownerNote}>
            <Link href="/definicoes">Editar o teu perfil</Link>
          </p>
        ) : null}
      </div>

      <p className={styles.back}>
        <Link href="/">{SITE.name}</Link>
      </p>
    </div>
  );
}
