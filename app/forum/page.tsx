import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getForumHomeData } from "@/lib/forum/queries";
import AreaHeader from "@/components/layout/AreaHeader";
import CategoryRow from "@/components/forum/CategoryRow";
import ForumSidebar from "@/components/forum/ForumSidebar";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

export default async function ForumPage() {
  const user = await currentUser();
  const data = await getForumHomeData();

  return (
    <main className={`container ${styles.page}`}>
      <AreaHeader
        area="forum"
        title="Fórum da Comunidade"
        description="Espaços de conversa organizados por tema. Escolhe uma categoria, lê o que se passa ou inicia uma nova conversa."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Fórum", href: "/forum" },
        ]}
      />

      <form
        action="/forum/pesquisa"
        method="get"
        className={styles.searchBar}
        role="search"
        style={{ display: "flex", gap: "0.5rem" }}
      >
        <input
          type="search"
          name="q"
          placeholder="Pesquisar tópicos e respostas…"
          className={styles.input}
          aria-label="Pesquisar no fórum"
          style={{ flex: 1 }}
        />
        <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>
          Pesquisar
        </button>
      </form>

      {user ? (
        <div className={styles.hero} aria-label="Nova conversa">
          <div>
            <Link href="/forum/novo" className={styles.btnPrimary}>
              Criar tópico
            </Link>
          </div>
          <p>
            Qualquer pessoa pode ler. Só quem tem sessão aberta cria tópicos e
            responde.
          </p>
        </div>
      ) : (
        <div className={styles.hero} aria-label="Convidado">
          <div>
            <Link href="/entrar" className={styles.btnPrimary}>
              Entrar
            </Link>
          </div>
          <p>
            Não tens sessão aberta. Podes ler tudo, mas criar tópicos e
            responder requer entrar.
          </p>
        </div>
      )}

      <div className={styles.forumHomeLayout}>
        {/* Coluna Principal: 4 Blocos */}
        <div className={styles.forumHomeMain}>
          {data.sections.map((section) => (
            <section key={section.id} className={styles.forumSection}>
              <header className={styles.forumSectionHeader}>
                <h2 className={styles.forumSectionTitle}>{section.title}</h2>
                {section.description && (
                  <p className={styles.forumSectionDesc}>
                    {section.description}
                  </p>
                )}
              </header>
              <div className={styles.forumSectionBody}>
                {section.categories.map((cat) => (
                  <CategoryRow key={cat.id} category={cat} />
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Sidebar: 320px */}
        <ForumSidebar latestThreads={data.latestThreads} stats={data.stats} />
      </div>

      {/* Legenda de cores das categorias */}
      {(() => {
        const colored = data.sections.flatMap((s) =>
          s.categories.filter((c) => c.color),
        );
        if (colored.length === 0) return null;
        return (
          <section className={styles.categoryColorLegend} aria-label="Cores das categorias">
            <h2 className={styles.categoryColorLegendTitle}>
              Cores das categorias
            </h2>
            <ul className={styles.categoryColorLegendList}>
              {colored.map((c) => (
                <li key={c.id} className={styles.categoryColorLegendItem}>
                  <span
                    className={styles.categoryColorLegendDot}
                    style={{ background: c.color! }}
                    aria-hidden="true"
                  />
                  <Link href={`/forum/c/${c.slug}`} className={styles.categoryColorLegendName}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })()}

      {!user && (
        <section className={styles.emptyState} aria-label="Convidado">
          <h2>Inicia sessão para participar</h2>
          <p>
            Cria uma conta ou entra com o GitHub para abrir tópicos, responder e
            guardar favoritos.
          </p>
        </section>
      )}
    </main>
  );
}
