import Link from "next/link";
import type { Metadata } from "next";
import { getComposerTaxonomy, searchForumThreads } from "@/lib/forum/queries";
import AreaHeader from "@/components/layout/AreaHeader";
import ThreadRow from "@/components/forum/ThreadRow";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesquisar no Fórum · BitRaiz",
};

type SearchParams = Promise<{
  q?: string;
  category?: string;
  prefix?: string;
  resolved?: string;
  page?: string;
}>;

export default async function ForumSearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const category = sp.category ?? "";
  const prefix = sp.prefix ?? "";
  const resolvedOnly = sp.resolved === "1";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const [taxonomy, results] = await Promise.all([
    getComposerTaxonomy(false),
    searchForumThreads(q, {
      category: category || null,
      prefix: prefix || null,
      resolvedOnly,
      page,
    }),
  ]);

  const categories = taxonomy.sections.flatMap((s) => s.categories);
  const prefixes = taxonomy.prefixes;

  const buildHref = (
    overrides: {
      q?: string;
      category?: string;
      prefix?: string;
      resolved?: string;
      page?: string;
    } = {},
  ) => {
    const sp = new URLSearchParams();
    const qq = overrides.q ?? q;
    if (qq) sp.set("q", qq);
    const cat =
      overrides.category !== undefined ? overrides.category : category;
    const pre = overrides.prefix !== undefined ? overrides.prefix : prefix;
    const res =
      overrides.resolved !== undefined
        ? overrides.resolved
        : resolvedOnly
          ? "1"
          : "";
    const pg = overrides.page ?? String(page);
    if (cat) sp.set("category", cat);
    if (pre) sp.set("prefix", pre);
    if (res) sp.set("resolved", res);
    if (pg !== "1") sp.set("page", pg);
    const query = sp.toString();
    return query ? `/forum/pesquisa?${query}` : "/forum/pesquisa";
  };

  const categoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.name ?? slug;

  return (
    <main className={`container ${styles.page}`}>
      <AreaHeader
        area="forum"
        title="Pesquisar no Fórum"
        description="Procure tópicos e respostas por palavra-chave, área, prefixo ou estado resolvido."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Fórum", href: "/forum" },
          { label: "Pesquisa", href: "/forum/pesquisa" },
        ]}
      />

      <form
        action="/forum/pesquisa"
        method="get"
        className={styles.searchBar}
        role="search"
      >
        <div className={styles.searchForm}>
          <label className={styles.searchField}>
            <span>Palavra-chave</span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Ex.: VLAN, OSPF, docker compose…"
              className={styles.input}
            />
          </label>
          <label className={styles.searchField}>
            <span>Área</span>
            <select
              name="category"
              defaultValue={category}
              className={styles.select}
            >
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.searchField}>
            <span>Prefixo</span>
            <select
              name="prefix"
              defaultValue={prefix}
              className={styles.select}
            >
              <option value="">Todos</option>
              {prefixes.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary}`}
          >
            Pesquisar
          </button>
        </div>
        <label className={styles.facetLabel}>
          <input
            type="checkbox"
            name="resolved"
            value="1"
            defaultChecked={resolvedOnly}
          />
          Apenas resolvidos
        </label>
        {q || category || prefix || resolvedOnly ? (
          <p style={{ margin: "0.6rem 0 0", fontSize: "0.85rem" }}>
            <Link href="/forum/pesquisa">Limpar pesquisa</Link>
          </p>
        ) : null}
      </form>

      {q ? (
        <>
          <div className={styles.searchMeta}>
            <strong>{results.total}</strong> resultado
            {results.total !== 1 ? "s" : ""} para “{q}”
            {category ? <> · área {category}</> : null}
            {prefix ? <> · prefixo {prefix}</> : null}
            {resolvedOnly ? <> · apenas resolvidos</> : null}
          </div>

          <div className={styles.facetRow} aria-label="Filtrar resultados">
            {["", ...categories.map((c) => c.slug)].map((slug) => (
              <Link
                key={slug || "todas"}
                href={buildHref({ category: slug, page: "1" })}
                className={`${styles.btn} ${category === slug ? styles.btnPrimary : ""}`}
              >
                {slug === "" ? "Todas as áreas" : categoryLabel(slug)}
              </Link>
            ))}
          </div>

          <div className={styles.topicsTable}>
            <div className={styles.topicsHead}>
              <span>Tópico</span>
              <span>Respostas</span>
              <span>Vistas</span>
              <span>Última mensagem</span>
            </div>
            {results.threads.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhum tópico encontrado para essa pesquisa. Tente termos mais
                curtos ou limpe os filtros.
              </p>
            ) : (
              results.threads.map((t) => <ThreadRow key={t.id} thread={t} />)
            )}
          </div>

          {results.total > results.threads.length ? (
            <div className={styles.pagination}>
              {page > 1 ? (
                <Link href={buildHref({ page: String(page - 1) })}>
                  ← Anterior
                </Link>
              ) : null}
              <span style={{ alignSelf: "center" }}>
                Página {page} de {Math.max(1, Math.ceil(results.total / 20))}
              </span>
              {page * 20 < results.total ? (
                <Link href={buildHref({ page: String(page + 1) })}>
                  Seguinte →
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <section className={styles.emptyState} aria-label="Pesquisa">
          <h2>Pesquisa por palavra-chave</h2>
          <p>
            Escreve um termo no campo acima para encontrar tópicos e respostas.
            Podes refinar por área, prefixo e apenas tópicos resolvidos.
          </p>
        </section>
      )}

      <p style={{ marginTop: "1.5rem" }}>
        <Link href="/forum">← Voltar ao Fórum</Link>
      </p>
    </main>
  );
}
