/**
 * BitRaiz — Criar novo tópico do fórum.
 *
 * Delegado ao ForumComposer (editor clássico simples).
 */

import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { getComposerTaxonomy } from "@/lib/forum/queries";
import AreaHeader from "@/components/layout/AreaHeader";
import ForumComposer from "@/components/forum/ForumComposer";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ category?: string; title?: string }>;
};

export default async function NewForumThreadPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await currentUser();
  const canPost = user ? userCan(user, "forum:post") : false;
  const isStaff = user ? userCan(user, "forum:moderate") : false;
  const taxonomy = await getComposerTaxonomy(isStaff);
  const defaultCategoryId = params.category
    ? taxonomy.sections
        .flatMap((s) => s.categories)
        .find((c) => c.slug === params.category)?.id
    : undefined;
  const defaultTitle = params.title?.trim() || undefined;

  if (!user) {
    return (
      <main className={`container ${styles.page}`}>
        <AreaHeader
          area="forum"
          title="Criar novo tópico"
          description="Precisas de sessão aberta para criar um tópico no fórum."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Fórum", href: "/forum" },
            { label: "Novo tópico", href: "/forum/novo" },
          ]}
        />
        <section className={styles.emptyState} aria-label="Convidado">
          <h2>Inicia sessão para criar um tópico</h2>
          <p>
            Cria uma conta ou entra com o GitHub para abrir conversas no fórum.
          </p>
          <div style={{ marginTop: "1rem" }}>
            <Link href="/entrar" className={styles.btnPrimary}>
              Entrar
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!canPost) {
    return (
      <main className={`container ${styles.page}`}>
        <AreaHeader
          area="forum"
          title="Criar novo tópico"
          description="Não tens permissão para criar tópicos no fórum."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Fórum", href: "/forum" },
            { label: "Novo tópico", href: "/forum/novo" },
          ]}
        />
        <section className={styles.emptyState} aria-label="Sem permissão">
          <h2>Sem permissão para criar tópicos</h2>
          <p>
            A tua conta não tem permissão para criar tópicos no fórum. Contacta
            a moderação se achas que isto é um erro.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className={`container ${styles.page}`}>
      <AreaHeader
        area="forum"
        title="Criar novo tópico"
        description={
          "Escolhe a categoria, escreve a mensagem e publica a tua conversa."
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Fórum", href: "/forum" },
          { label: "Novo tópico", href: "/forum/novo" },
        ]}
      />

      <ForumComposer
        defaultCategoryId={defaultCategoryId}
        defaultTitle={defaultTitle}
        taxonomy={taxonomy}
      />
    </main>
  );
}
