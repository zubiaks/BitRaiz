import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getCategoryThreadsData } from "@/lib/forum/queries";
import AreaHeader from "@/components/layout/AreaHeader";
import ThreadRow from "@/components/forum/ThreadRow";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string; prefix?: string; status?: string }>;
};

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;
  const prefix = sp.prefix ?? null;
  const status = sp.status ?? null;

  const data = await getCategoryThreadsData(category, { page, prefix, status });
  if (!data) notFound();

  const user = await currentUser();
  const pinned = data.threads.filter((t) => t.isPinned);
  const rest = data.threads.filter((t) => !t.isPinned);

  return (
    <main className={`container ${styles.page}`}>
      <AreaHeader
        area="forum"
        title={data.category.name}
        description={data.category.description ?? ""}
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Fórum", href: "/forum" },
          { label: data.section.title, href: "/forum" },
          { label: data.category.name, href: `/forum/c/${data.category.slug}` },
        ]}
      />

      <div className={styles.topicsToolbar}>
        <div>
          <strong>{data.total}</strong> tópico{data.total !== 1 ? "s" : ""}
        </div>
        <div className={styles.topicsActions}>
          {user ? (
            <Link
              href={`/forum/novo?category=${data.category.slug}`}
              className={styles.btnPrimary}
            >
              + Novo Tópico
            </Link>
          ) : (
            <Link href="/entrar" className={styles.btnPrimary}>
              Entrar para criar
            </Link>
          )}
        </div>
      </div>

      <div className={styles.prefixBar}>
        <Link
          href={`/forum/c/${data.category.slug}`}
          className={`${styles.prefixPill} ${!prefix ? styles.prefixPillActive : ""}`}
        >
          Todos
        </Link>
        {data.prefixes.map((p) => (
          <Link
            key={p.id}
            href={`/forum/c/${data.category.slug}?prefix=${p.slug}`}
            className={`${styles.prefixPill} ${prefix === p.slug ? styles.prefixPillActive : ""}`}
          >
            {p.label}
          </Link>
        ))}
      </div>

      {pinned.length > 0 && (
        <section className={styles.pinnedBlock}>
          <header className={styles.blockHeader}>Tópicos Fixos</header>
          <div className={styles.topicsTable}>
            {pinned.map((t) => (
              <ThreadRow key={t.id} thread={t} />
            ))}
          </div>
        </section>
      )}

      <div className={styles.topicsTable}>
        <div className={styles.topicsHead}>
          <span>Tópico</span>
          <span>Respostas</span>
          <span>Vistas</span>
          <span>Última mensagem</span>
        </div>
        {rest.length === 0 && pinned.length === 0 ? (
          <p className={styles.emptyState}>Ainda não há tópicos aqui.</p>
        ) : (
          rest.map((t) => <ThreadRow key={t.id} thread={t} />)
        )}
      </div>

      <div className={styles.pagination}>
        {page > 1 && (
          <Link
            href={`/forum/c/${data.category.slug}?page=${page - 1}${prefix ? `&prefix=${prefix}` : ""}`}
          >
            ← Anterior
          </Link>
        )}
        {page * data.pageSize < data.total && (
          <Link
            href={`/forum/c/${data.category.slug}?page=${page + 1}${prefix ? `&prefix=${prefix}` : ""}`}
          >
            Seguinte →
          </Link>
        )}
      </div>
    </main>
  );
}
