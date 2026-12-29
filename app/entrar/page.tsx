import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { authEnabled, currentUser } from "@/lib/auth";
import { githubConfig } from "@/lib/auth/github";
import { googleConfig } from "@/lib/auth/google";
import { safeReturnTo } from "@/lib/auth/tokens";
import { emailAuthEnabled } from "@/lib/email";
import { EmailLoginMethods } from "@/components/auth/EmailLoginMethods";
import { ConfirmMagicLink } from "@/components/auth/ConfirmMagicLink";
import LinkChallengeConfirm from "@/components/auth/LinkChallengeConfirm";

export const metadata: Metadata = {
  title: "Entrar",
  description:
    "Entrar na BitRaiz com GitHub, um link por e-mail ou um código de 6 dígitos, para guardar favoritos e ver o teu perfil.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  indisponivel:
    "O início de sessão ainda não está configurado neste servidor. A plataforma funciona sem ele: o espaço pessoal fica guardado no teu browser.",
  recusado:
    "A autorização no GitHub foi cancelada. Não ficaste com sessão aberta.",
  invalido:
    "O pedido de início de sessão não era válido. Tenta outra vez a partir desta página.",
  expirado:
    "O pedido de início de sessão demorou demasiado. Um link destes vale quinze minutos — tenta outra vez.",
  troca: "O GitHub não confirmou o início de sessão. Tenta outra vez.",
  perfil: "Não foi possível ler o teu perfil do GitHub. Tenta outra vez.",
  guardar:
    "Houve um problema ao guardar a conta. Tenta mais tarde — o problema não é do teu lado.",
  email_em_uso:
    "Este e-mail já está associado a uma conta. Entra com o método atual.",
};

type Props = {
  searchParams: Promise<{
    erro?: string;
    voltar?: string;
    token?: string;
    estado?: string;
    desafio?: string;
  }>;
};

export default async function Page({ searchParams }: Props) {
  const { erro, voltar, token, estado, desafio } = await searchParams;

  const user = await currentUser();
  const githubReady = authEnabled() && githubConfig() !== null;
  const googleReady = authEnabled() && googleConfig() !== null;
  const emailReady = emailAuthEnabled();
  const showConfirm = Boolean(token) && !erro;
  const returnTo = safeReturnTo(voltar);
  const erroTexto = erro ? (ERROS[erro] ?? ERROS.invalido) : null;

  // O utilizador já está autenticado e acaba de autorizar outro provedor
  // (ex.: associar Google estando logado com GitHub). O callback de OAuth
  // devolveu `challenge_required` e redirecionou para aqui com o desafio.
  // Completar a ligação em vez de mostrar a página "já tens sessão".
  const linking = estado === "ligacao" && Boolean(desafio);

  return (
    <main className="pageNarrow">
      <div className="stack">
        <p className="eyebrow">Conta</p>
        <h1>Entrar na {SITE.name}</h1>

        {user && linking ? (
          <LinkChallengeConfirm challengeId={desafio!} returnTo={returnTo} />
        ) : user ? (
          <>
            <p className="lede">
              Já tens sessão aberta como <strong>{user.displayName}</strong>.
            </p>
            <div className="cluster">
              <Link className="actionPrimary" href="/perfil">
                Ver o meu perfil
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="lede">
              Uma conta serve para guardar favoritos e teres um perfil. Não
              precisas de conta para ler nada — tudo o que é conteúdo está
              aberto.
            </p>

            {erroTexto ? (
              <p className="error" role="alert">
                {erroTexto}
              </p>
            ) : null}

            {showConfirm && token ? (
              <ConfirmMagicLink token={token} returnTo={returnTo} />
            ) : githubReady || emailReady ? (
              <>
                {githubReady ? (
                  <div className="cluster">
                    <a
                      className="actionPrimary"
                      href={`/api/auth/github${
                        voltar ? `?voltar=${encodeURIComponent(voltar)}` : ""
                      }`}
                    >
                      Entrar com o GitHub
                    </a>
                  </div>
                ) : null}

                {googleReady ? (
                  <div className="cluster">
                    <a
                      className="actionPrimary"
                      href={`/api/auth/google${
                        voltar ? `?voltar=${encodeURIComponent(voltar)}` : ""
                      }`}
                    >
                      Entrar com o Google
                    </a>
                  </div>
                ) : null}

                {emailReady ? <EmailLoginMethods returnTo={returnTo} /> : null}
              </>
            ) : (
              <p className="note" role="status">
                O início de sessão ainda não está disponível neste servidor. O
                espaço pessoal continua a funcionar no teu browser, sem conta.
              </p>
            )}

            <p>
              Guardamos apenas o nome, o handle, o avatar e um e-mail verificado
              (do GitHub, do link por e-mail ou de um código). Sem passwords,
              sem data de nascimento, sem perguntas de segurança. Podes apagar a
              conta quando quiseres.
            </p>
          </>
        )}

        <p>
          <Link href="/meu-espaco">Continuar sem conta</Link>
        </p>
      </div>
    </main>
  );
}
