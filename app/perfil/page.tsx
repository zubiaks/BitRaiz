import { formatDateLong } from "@/lib/date";
import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { authEnabled, currentUser } from "@/lib/auth";
import { spacesEnabled } from "@/lib/spaces";
import { REAUTH_MESSAGE } from "@/lib/auth/step-up";
import AreaHeader from "@/components/layout/AreaHeader";
import { MediaUpload } from "@/components/profile/MediaUpload";
import styles from "./Perfil.module.css";

export const metadata: Metadata = {
  title: "Perfil",
  description: "O teu perfil na BitRaiz.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  confirmacao:
    "O nome não corresponde. Escreve o teu handle exatamente como aparece no perfil para confirmar que é mesmo isto que queres.",
  apagar:
    "Não consegui apagar a conta. Nada foi apagado — tenta outra vez, ou escreve para o contacto da Política de Privacidade.",
  reauth: REAUTH_MESSAGE,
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
      <div className={styles.profilePage}>
        <AreaHeader
          area="personal"
          title="Perfil"
          description="Um perfil precisa de conta, e uma conta precisa de sessão. Podes continuar a usar a plataforma sem nenhuma das duas — o espaço pessoal funciona no teu browser."
        />
        <div className="stack">
          <div className="cluster">
            {authEnabled() ? (
              <Link className="actionPrimary" href="/entrar?voltar=/perfil">
                Entrar com o GitHub
              </Link>
            ) : null}
            <Link className="actionSecondary" href="/meu-espaco">
              Ir para o meu espaço
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const githubProfileUrl = [
    "https://github.com",
    encodeURIComponent(user.handle),
  ].join("/");

  return (
    <div className={styles.profilePage}>
      <AreaHeader
        area="personal"
        title={user.displayName}
        description="O teu perfil na BitRaiz."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Perfil", href: "/perfil" },
        ]}
      />
      <div className="stack">
        <div className={styles.userCard}>
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- [perfil/page.tsx] motivo: avatar externo de dimensões variáveis sem domínio fixo no next.config | rever quando: migrar avatares para Cloudflare R2 ou detetar impacto em LCP/CLS
            <img
              className={styles.avatar}
              src={user.avatarUrl}
              alt=""
              width={160}
              height={160}
              loading="lazy"
            />
          ) : (
            <span className={styles.avatarFallback} aria-hidden="true">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
          )}

          <div>
            <p className={styles.handle}>
              <a
                href={githubProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                @{user.handle}
              </a>
            </p>
          </div>
        </div>

        <section className="stack" aria-labelledby="media-title">
          <h2
            id="media-title"
            className={styles.dangerTitle}
            style={{ color: "inherit" }}
          >
            Avatar e assinatura
          </h2>
          <div className="stack">
            <div>
              <p className={styles.fine} style={{ marginBottom: "0.5rem" }}>
                Avatar
              </p>
              <MediaUpload
                kind="avatar"
                currentUrl={user.avatarUrl}
                displayName={user.displayName}
              />
            </div>
            <div>
              <p className={styles.fine} style={{ marginBottom: "0.5rem" }}>
                Assinatura
              </p>
              <MediaUpload
                kind="signature"
                currentUrl={user.signature}
                displayName={user.displayName}
              />
            </div>
          </div>
        </section>

        <dl className={styles.details}>
          <div>
            <dt>Conta criada</dt>
            <dd>
              <time dateTime={user.createdAt}>
                {formatDateLong(user.createdAt)}
              </time>
            </dd>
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

        <div className="cluster">
          <Link className="actionSecondary" href={`/u/${user.handle}`}>
            Ver o teu perfil público
          </Link>
          <Link className="actionSecondary" href="/meu-espaco">
            O meu espaço
          </Link>
          {spacesEnabled() ? (
            <Link className="actionSecondary" href="/espacos">
              Os meus espaços
            </Link>
          ) : null}
          <form action="/api/auth/sair" method="post">
            <button className="actionSecondary" type="submit">
              Terminar sessão
            </button>
          </form>
        </div>

        <p className="note">
          Os favoritos já viajam com a conta. O histórico e o progresso dos
          laboratórios continuam no browser — e continuam a funcionar sem conta
          nenhuma.
        </p>

        <section
          id="apagar-conta"
          className={styles.danger}
          aria-labelledby="apagar-title"
        >
          <h2 id="apagar-title" className={styles.dangerTitle}>
            Apagar a conta
          </h2>

          <p className={styles.dangerText}>
            Apaga a conta, as sessões, os favoritos, os projetos, o avatar, a
            assinatura e os uploads de fórum que não estão anexados a um tópico.
            As contribuições que já foram revistas e publicadas ficam, mas
            deixam de ter autor: passam a dizer «Membro eliminado» e o e-mail é
            apagado. As imagens já publicadas nos tópicos fazem parte do
            conteúdo e ficam. É imediato e não se desfaz.
          </p>

          {erroTexto ? (
            <p className="error" role="alert">
              {erroTexto}
            </p>
          ) : null}

          {erro === "reauth" ? (
            <Link className="actionSecondary" href="/entrar?voltar=/perfil">
              Entrar outra vez
            </Link>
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
              placeholder={user.handle}
              autoComplete="off"
              autoCapitalize="none"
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
    </div>
  );
}
