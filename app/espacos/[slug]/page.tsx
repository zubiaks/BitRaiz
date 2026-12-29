import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";
import AreaHeader from "@/components/layout/AreaHeader";
import SpaceMaterialsClient from "./SpaceMaterialsClient";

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
      <AreaHeader
        area="spaces"
        title={view.space.name}
        description={
          view.role === "gestor" ? "Gestor deste espaço" : "Membro deste espaço"
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Espaços", href: "/espacos" },
          { label: view.space.name, href: `/espacos/${slug}` },
        ]}
      />

      <SpaceMaterialsClient
        spaceId={view.space.id}
        materials={view.materials}
        canManage={view.role === "gestor"}
      />

      {view.role === "gestor" && (
        <div className="cluster" style={{ marginTop: "1.5rem" }}>
          <Link className="actionPrimary" href={`/espacos/${slug}/convites`}>
            Gerir convites
          </Link>
        </div>
      )}
    </div>
  );
}
