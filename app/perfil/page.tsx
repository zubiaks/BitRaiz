import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { authEnabled, currentUser } from "@/lib/auth";
import styles from "./Perfil.module.css";

export const metadata: Metadata = {
  title: "Perfil",
  description: "O teu perfil na BitRaiz.",
  // Perfil de uma pessoa não se indexa: não é conteúdo público, é um registo.
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const DATE_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

function formatDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : DATE_FMT.format(parsed);
}

export default async function Page() {
  const user = await currentUser();

  if (!user) {
    return (
      <main className={styles.page}>
        <div className={styles.panel}>
          <p className={styles.eyebrow}>Perfil</p>
          <h1 className={styles.title}>Ainda não tens sessão aberta</h1>
          <p className={styles.lead}>
            Um perfil precisa de conta, e uma conta precisa de sessão. Podes
            continuar a usar a plataforma sem nenhuma das duas — o espaço
            pessoal funciona no teu browser.
          </p>
          <div className={styles.actions}>
            {authEnabled() ? (
              <Link className={styles.primary} href="/entrar?voltar=/perfil">
                Entrar com o GitHub
              </Link>
            ) : null}
            <Link className={styles.secondary} href="/meu-espaco">
              Ir para o meu espaço
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <p className={styles.eyebrow}>Perfil</p>

        <div className={styles.identity}>
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar de outro domínio, sem otimização do Next
            <img
              className={styles.avatar}
              src={user.avatarUrl}
              alt=""
              width={72}
              height={72}
              loading="lazy"
            />
          ) : (
            <span className={styles.avatarFallback} aria-hidden="true">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
          )}

          <div>
            <h1 className={styles.title}>{user.displayName}</h1>
            <p className={styles.handle}>@{user.handle}</p>
          </div>
        </div>

        <dl className={styles.details}>
          <div>
            <dt>Conta criada</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>
              {user.email ?? "O GitHub não forneceu nenhum e-mail verificado"}
            </dd>
          </div>
        </dl>

        <p className={styles.fine}>
          Guardamos o nome, o handle, o avatar e um e-mail verificado do GitHub
          — nada mais. Sem passwords. O e-mail nunca é publicado; serve para te
          contactar sobre uma contribuição, se for preciso.
        </p>

        <div className={styles.actions}>
          <Link className={styles.secondary} href="/meu-espaco">
            O meu espaço
          </Link>
          <form action="/api/auth/sair" method="post">
            <button className={styles.secondary} type="submit">
              Terminar sessão
            </button>
          </form>
        </div>

        <p className={styles.note}>
          Os favoritos e o histórico continuam a viver no browser. Ligá-los à
          conta é o passo seguinte — e será feito sem perder o que já tens,
          porque o que está guardado são pares de tipo e identificador.
        </p>

        <p className={styles.back}>
          <Link href="/">{SITE.name}</Link>
        </p>
      </div>
    </main>
  );
}
