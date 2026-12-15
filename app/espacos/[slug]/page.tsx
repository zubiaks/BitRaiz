import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";
import SpaceMaterialsClient from "./SpaceMaterialsClient";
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
    <div className="page">
      <nav aria-label="Navegação estrutural">
        <Link href="/espacos">Espaços</Link>
      </nav>

      <header className={styles.hero}>
        <p className="eyebrow">
          {view.role === "gestor" ? "Gestor" : "Membro"}
        </p>
        <h1>{view.space.name}</h1>
        {view.space.description ? (
          <p className="lead">{view.space.description}</p>
        ) : null}
      </header>

      <SpaceMaterialsClient
        spaceId={view.space.id}
        materials={view.materials}
        canManage={view.role === "gestor"}
      />
    </div>
  );
}
