import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";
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
      <main className={`container ${styles.page}`}>
        <h1>Espaços</h1>
        <p className={styles.lead}>
          Os espaços são grupos fechados — uma turma, um curso, um clube. Não
          aparecem em nenhum motor de busca e não se veem de fora.
        </p>
        <p>
          <Link href="/entrar?voltar=/espacos">Entrar com o GitHub</Link> para
          ver os teus espaços.
        </p>
      </main>
    );
  }

  if (!spacesEnabled()) {
    return (
      <main className={`container ${styles.page}`}>
        <h1>Espaços</h1>
        <p className={styles.note} role="status">
          Os espaços ainda não estão disponíveis neste servidor.
        </p>
      </main>
    );
  }

  const spaces = await getSpaceStore().then((store) =>
    store.listSpacesFor(user.id),
  );

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <p className="eyebrow">Grupos fechados</p>
        <h1>Espaços</h1>
        <p className={styles.lead}>
          Só vês os espaços de que fazes parte. Não aparecem em motores de busca
          nem são visíveis de fora.
        </p>
      </header>

      {spaces.length === 0 ? (
        <p className={styles.empty}>
          Ainda não fazes parte de nenhum espaço. Um convite abre a porta — o
          endereço começa por <code>/espacos/entrar?codigo=</code>.
        </p>
      ) : (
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
      )}
    </main>
  );
}
