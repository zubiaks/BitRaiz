import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";
import MaterialForm from "./MaterialForm";
import styles from "../Espacos.module.css";

export const metadata: Metadata = {
  title: "Espaço",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;

  const user = await currentUser();
  if (!user || !spacesEnabled()) notFound();

  const view = await getSpaceStore().then((store) =>
    store.findSpaceFor(user.id, slug),
  );

  // Quem não é membro vê o mesmo que veria se o espaço não existisse. Um 403
  // confirmaria que o nome está certo — e o nome é metade do segredo.
  if (!view) notFound();

  return (
    <main className={`container ${styles.page}`}>
      <nav aria-label="Navegação estrutural">
        <Link href="/espacos">Espaços</Link>
      </nav>

      <header className={styles.hero}>
        <p className="eyebrow">
          {view.role === "gestor" ? "Gestor" : "Membro"}
        </p>
        <h1>{view.space.name}</h1>
        {view.space.description ? (
          <p className={styles.lead}>{view.space.description}</p>
        ) : null}
      </header>

      <h2>Materiais</h2>

      {view.materials.length === 0 ? (
        <p className={styles.empty}>
          Ainda não há materiais publicados neste espaço.
        </p>
      ) : (
        <ul className={styles.materials}>
          {view.materials.map((material) => (
            <li key={material.id}>
              <strong>{material.title}</strong>
              {material.published ? null : (
                <span className={styles.draft}>Rascunho</span>
              )}
              <pre className={styles.code}>{material.body}</pre>
            </li>
          ))}
        </ul>
      )}

      {view.role === "gestor" ? <MaterialForm spaceId={view.space.id} /> : null}
    </main>
  );
}
