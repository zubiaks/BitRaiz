import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";
import AreaHeader from "@/components/layout/AreaHeader";
import styles from "./Espacos.module.css";

export const metadata: Metadata = {
  title: "Espaços",
  description: "Os espaços fechados de que fazes parte na BitRaiz.",
  // Um espaço fechado não tem nada que fazer num motor de busca.
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await currentUser();

  if (!user) {
    return (
      <div className="page">
        <AreaHeader
          area="spaces"
          title="Espaços"
          description="Grupos fechados — uma turma, um curso, um clube. Não aparecem em nenhum motor de busca e não se veem de fora."
        />
        <div className="stack">
          <div className="cluster">
            <Link className="actionPrimary" href="/entrar?voltar=/espacos">
              Entrar com o GitHub
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!spacesEnabled()) {
    return (
      <div className="page">
        <AreaHeader
          area="spaces"
          title="Espaços"
          description="Os espaços ainda não estão disponíveis neste servidor."
        />
      </div>
    );
  }

  const spaces = await getSpaceStore().then((store) =>
    store.listSpacesFor(user.id),
  );

  const isAdmin = user.role === "admin";

  return (
    <div className="page">
      <AreaHeader
        area="spaces"
        title="Espaços"
        description="Só vês os espaços de que fazes parte. Não aparecem em motores de busca nem são visíveis de fora."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Espaços", href: "/espacos" },
        ]}
      />

      {isAdmin && (
        <div className="cluster" style={{ marginBottom: "1.5rem" }}>
          <Link className="actionPrimary" href="/espacos/novo">
            Criar espaço
          </Link>
          <Link className="actionSecondary" href="/espacos/gerir">
            Gerir todos os espaços
          </Link>
        </div>
      )}

      {spaces.length === 0 ? (
        <div className="stack">
          <p className="note">
            Ainda não fazes parte de nenhum espaço. Um convite abre a porta — o
            endereço começa por <code>/espacos/entrar?codigo=</code>.
          </p>
          <div className="cluster">
            <Link className="actionPrimary" href="/espacos/entrar">
              Tenho um código de convite
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ul className={styles.list}>
            {spaces.map((space) => (
              <li key={space.id}>
                <Link href={`/espacos/${space.slug}`}>
                  <strong>{space.name}</strong>
                </Link>
                <span className={styles.role}>
                  {space.role === "gestor" ? "Gestor" : "Membro"}
                </span>
                {space.description ? <p>{space.description}</p> : null}
              </li>
            ))}
          </ul>

          <p className={styles.inviteAction}>
            <Link href="/espacos/entrar">Entrar num espaço com convite →</Link>
          </p>
        </>
      )}
    </div>
  );
}
