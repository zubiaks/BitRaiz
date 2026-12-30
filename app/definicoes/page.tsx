import type { Metadata } from "next";
import Link from "next/link";
import AreaHeader from "@/components/layout/AreaHeader";
import AccountSecurity from "@/components/personal/AccountSecurity";
import BioSettings from "@/components/personal/BioSettings";
import NickSettings from "@/components/personal/NickSettings";
import { googleConfig } from "@/lib/auth/google";
import StudySettingsCard from "@/components/personal/StudySettingsCard";
import ThemeToggle from "@/components/personal/ThemeToggle";
import NotificationPreferences from "@/components/forum/NotificationPreferences";
import PageBackgroundsSelector from "@/components/personal/PageBackgroundsSelector";
import { authEnabled, currentUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Definições",
  description:
    "Preferências de tema, cópia de segurança do estudo e ligação às políticas na BitRaiz.",
  robots: { index: false, follow: false },
};

export default async function DefinicoesPage() {
  const user = await currentUser();
  const googleEnabled = authEnabled() && googleConfig() !== null;

  return (
    <div className="page" style={{ minHeight: "100vh" }}>
      <AreaHeader
        area="personal"
        title="Preferências da plataforma"
        description="Ajusta a aparência da interface, gere os teus dados de estudo locais e acede às informações de privacidade e cookies."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Definições", href: "/definicoes" },
        ]}
      />
      <div className="stack">
        <section aria-labelledby="definicoes-tema">
          <h2 id="definicoes-tema">Tema</h2>
          <p>Escolhe entre modo escuro, modo claro ou visão noturna quente.</p>
          <ThemeToggle />
        </section>

        {authEnabled() && user ? (
          <section aria-labelledby="definicoes-fundos">
            <h2 id="definicoes-fundos">Fundos da página</h2>
            <p>
              Escolhe quais fundos queres ver disponíveis no topo da página.
            </p>
            <PageBackgroundsSelector />
          </section>
        ) : null}

        <StudySettingsCard />

        {authEnabled() && user ? (
          <section aria-labelledby="definicoes-nick">
            <h2 id="definicoes-nick">Nick público</h2>
            <NickSettings
              currentNick={user.nick ?? null}
              handle={user.handle}
            />
          </section>
        ) : null}

        {authEnabled() && user ? (
          <section aria-labelledby="definicoes-bio">
            <h2 id="definicoes-bio">Bio pública</h2>
            <p>
              Escreve uma breve descrição que aparece no teu perfil público.
            </p>
            <BioSettings currentBio={user.bio ?? null} />
          </section>
        ) : null}

        <section aria-labelledby="definicoes-conta">
          <h2 id="definicoes-conta">Conta e sessões</h2>
          <p>
            Consulta os métodos de entrada e as sessões abertas. Podes
            desassociar um método (se não fores o único) ou terminar sessões nos
            outros dispositivos.
          </p>
          {authEnabled() ? (
            <AccountSecurity googleEnabled={googleEnabled} />
          ) : (
            <p className="note">
              Contas e sessões só estão disponíveis com autenticação
              configurada.
            </p>
          )}
        </section>

        <section aria-labelledby="definicoes-notificacoes">
          <h2 id="definicoes-notificacoes">Notificações do fórum</h2>
          <p>
            Define quais tipos de notificações queres receber e em que tópicos
            as queres silenciar.
          </p>
          {authEnabled() ? (
            <NotificationPreferences />
          ) : (
            <p className="note">
              As notificações do fórum só estão disponíveis com sessão iniciada.
            </p>
          )}
        </section>

        <section aria-labelledby="definicoes-privacidade">
          <h2 id="definicoes-privacidade">Cookies e privacidade</h2>
          <p>
            Após a tua escolha inicial, o aviso de cookies desaparece da
            navegação. Podes consultar os detalhes legais em{" "}
            <Link href="/politica-de-cookies">Política de Cookies</Link> ou
            rever a{" "}
            <Link href="/politica-de-privacidade">Política de Privacidade</Link>
            .
          </p>
        </section>

        <p>
          <Link href="/meu-espaco">O meu espaço</Link> ·{" "}
          <Link href="/perfil">Voltar ao perfil</Link> ·{" "}
          <Link href="/">{SITE.name}</Link>
        </p>
      </div>
    </div>
  );
}
