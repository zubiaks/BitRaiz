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

/** Erros que vêm da rota de apagar conta, em linguagem de gente. */
const ERROS: Record<string, string> = {
  confirmacao:
    "O nome não corresponde. Escreve o teu handle exatamente como aparece no perfil para confirmar que é mesmo isto que queres.",
  apagar:
    "Não consegui apagar a conta. Nada foi apagado — tenta outra vez, ou escreve para o contacto da Política de Privacidade.",
};

type Props = {
  searchParams: Promise<{ erro?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const { erro } = await searchParams;
  const erroTexto = erro ? (ERROS[erro] ?? null) : null;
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
          Os favoritos já viajam com a conta. O histórico e o progresso dos
          laboratórios continuam no browser — e continuam a funcionar sem
          conta nenhuma.
        </p>

        <section className={styles.danger} aria-labelledby="apagar-title">
          <h2 id="apagar-title" className={styles.dangerTitle}>
            Apagar a conta
          </h2>

          <p className={styles.dangerText}>
            Apaga a conta, as sessões, os favoritos e os projetos que tenhas
            aqui. As contribuições que já foram revistas e publicadas ficam,
            mas deixam de ter autor: passam a dizer «Membro eliminado» e o
            e-mail é apagado. É imediato e não se desfaz.
          </p>

          {erroTexto ? (
            <p className={styles.error} role="alert">
              {erroTexto}
            </p>
          ) : null}

          <form
            action="/api/auth/apagar"
            method="post"
            className={styles.dangerForm}
          >
            <label className={styles.dangerLabel} htmlFor="confirmar-handle">
              Escreve <strong>{user.handle}</strong> para confirmar
            </label>
            <input
              className={styles.dangerInput}
              id="confirmar-handle"
              name="handle"
              type="text"
              autoComplete="off"
              spellCheck={false}
              required
            />
            <button className={styles.dangerButton} type="submit">
              Apagar a minha conta
            </button>
          </form>
        </section>

        <p className={styles.back}>
          <Link href="/">{SITE.name}</Link>
        </p>
      </div>
    </main>
  );
}
