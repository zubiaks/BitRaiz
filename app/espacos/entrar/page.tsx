import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import styles from "../Espacos.module.css";

export const metadata: Metadata = {
  title: "Entrar num espaço",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  vazio: "Falta o código do convite.",
  invalido:
    "Este convite não serve. Pode já ter sido usado, ter passado do prazo, ou estar mal escrito.",
  indisponivel: "Os espaços ainda não estão disponíveis neste servidor.",
};

type Props = {
  searchParams: Promise<{ codigo?: string; erro?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const { codigo, erro } = await searchParams;
  const user = await currentUser();
  const erroTexto = erro ? (ERROS[erro] ?? ERROS.invalido) : null;

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <p className="eyebrow">Convite</p>
        <h1>Entrar num espaço</h1>
        <p className={styles.lead}>
          Um espaço é um grupo fechado. Para entrares, precisas de um código de
          convite de quem já lá está.
        </p>
      </header>

      {erroTexto ? (
        <p className={styles.note} role="alert">
          {erroTexto}
        </p>
      ) : null}

      {user ? (
        <form
          className={styles.form}
          action="/api/espacos/entrar"
          method="post"
        >
          <label htmlFor="codigo">Código do convite</label>
          <input
            id="codigo"
            name="codigo"
            defaultValue={codigo ?? ""}
            autoComplete="off"
            spellCheck={false}
            required
          />
          <button type="submit">Entrar no espaço</button>
        </form>
      ) : (
        <p>
          <Link href="/entrar?voltar=/espacos/entrar">Entrar com o GitHub</Link>{" "}
          primeiro — um espaço precisa de saber quem és.
        </p>
      )}
    </main>
  );
}
