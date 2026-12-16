import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { spacesEnabled } from "@/lib/spaces";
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

  const returnPath = codigo
    ? `/espacos/entrar?codigo=${encodeURIComponent(codigo)}`
    : "/espacos/entrar";

  return (
    <div className="pageNarrow">
      <nav aria-label="Navegação estrutural" className="breadcrumb">
        <ol>
          <li>
            <Link href="/espacos">Espaços</Link>
          </li>
          <li aria-current="page">Convite</li>
        </ol>
      </nav>

      <header className={styles.hero}>
        <p className="eyebrow">Convite</p>
        <h1>Entrar num espaço</h1>
        <p className="lead">
          Um espaço é um grupo fechado. Para entrares, precisas de um código de
          convite de quem já lá está.
        </p>
      </header>

      {erroTexto ? (
        <p className="error" role="alert">
          {erroTexto}
        </p>
      ) : null}

      {!spacesEnabled() ? (
        <p className="note" role="status">
          Os espaços ainda não estão disponíveis neste servidor.
        </p>
      ) : user ? (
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
            placeholder="Ex.: cet-redes-2026"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
          <button type="submit" className="actionPrimary">
            Entrar no espaço
          </button>
        </form>
      ) : (
        <div className="stack">
          <p className="note">
            Precisas de iniciar sessão primeiro — um espaço precisa de saber
            quem és antes de validar o convite.
          </p>
          <div className="cluster">
            <Link
              className="actionPrimary"
              href={`/entrar?voltar=${encodeURIComponent(returnPath)}`}
            >
              Entrar com o GitHub
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
