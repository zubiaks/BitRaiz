import type { Metadata } from "next";
import Link from "next/link";
import StudySettingsCard from "@/components/personal/StudySettingsCard";
import ThemeToggle from "@/components/personal/ThemeToggle";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Definições",
  description:
    "Preferências de tema, cópia de segurança do estudo e ligação às políticas na BitRaiz.",
  robots: { index: false, follow: false },
};

export default function DefinicoesPage() {
  return (
    <div className="pageNarrow">
      <div className="stack">
        <p className="eyebrow">Definições</p>
        <h1>Preferências da plataforma</h1>
        <p className="lead">
          Ajusta a aparência da interface, gere os teus dados de estudo locais e
          acede às informações de privacidade e cookies.
        </p>

        <section aria-labelledby="definicoes-tema">
          <h2 id="definicoes-tema">Tema</h2>
          <p>Escolhe entre seguir o sistema, modo escuro ou modo claro.</p>
          <ThemeToggle />
        </section>

        <StudySettingsCard />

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
