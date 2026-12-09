"use client";

/**
 * BitRaiz — Cabeçalho global.
 *
 * Responsabilidade:
 * - Apresentar a identidade da plataforma;
 * - Disponibilizar a navegação principal;
 * - Indicar visualmente a rota ativa;
 * - Adaptar a navegação a ecrãs pequenos.
 *
 * Estilos:
 * - SiteHeader.module.css
 */

import Link from "next/link";
import { SITE } from "@/lib/site";
import { usePathname } from "next/navigation";
import styles from "./SiteHeader.module.css";

type NavigationItem = {
  href: string;
  label: string;
  shortLabel: string;
  tone:
    | "wiki"
    | "resources"
    | "labs"
    | "projects"
    | "community"
    | "personal"
    | "account";
  pending?: boolean;
};

const navigationItems: NavigationItem[] = [
  {
    href: "/wiki",
    label: "Wiki",
    shortLabel: "Núcleo",
    tone: "wiki",
  },
  {
    href: "/recursos",
    label: "Recursos",
    shortLabel: "Arquivo",
    tone: "resources",
  },
  {
    href: "/laboratorios",
    label: "Laboratórios",
    shortLabel: "Lab Zero",
    tone: "labs",
  },
  {
    href: "/projetos",
    label: "Projetos",
    shortLabel: "Oficina",
    tone: "projects",
  },
  {
    href: "/contribuir",
    label: "Comunidade",
    shortLabel: "Mural",
    tone: "community",
  },
  {
    href: "/meu-espaco",
    label: "O meu espaço",
    shortLabel: "Meu",
    tone: "personal",
  },
  {
    href: "/espacos",
    label: "Espaços",
    shortLabel: "Turma",
    tone: "account",
  },
  {
    href: "/perfil",
    label: "Perfil",
    shortLabel: "Entrar",
    tone: "account",
  },
];

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className={styles.header}>
      <nav
        className={`container ${styles.nav}`}
        aria-label="Navegação principal"
      >
        <Link
          className={styles.brand}
          href="/"
          aria-label={`${SITE.name} — Página inicial`}
        >
          <span className={styles.brandMark} aria-hidden="true">
            <span>{SITE.initials.charAt(0)}</span>
            <span>{SITE.initials.charAt(1)}</span>
          </span>

          {/* O nome lê-se de lib/site.ts: uma mudança de identidade não pode
              voltar a ficar meio feita por causa de uma string escrita à mão. */}
          <span className={styles.brandText}>
            <strong>{SITE.name}</strong>
            <small>{SITE.tagline}</small>
          </span>
        </Link>

        <ul className={styles.list}>
          {navigationItems.map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  className={`
                    ${styles.navigationLink}
                    ${styles[item.tone]}
                    ${active ? styles.active : ""}
                  `}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                >
                  <span className={styles.linkSignal} aria-hidden="true" />

                  <span className={styles.linkText}>
                    <small>{item.shortLabel}</small>
                    <strong>{item.label}</strong>
                  </span>

                  {/* `pending` ficou sem uso quando Projetos entrou. Uma
                      etiqueta a prometer o futuro é uma promessa sem data: se
                      voltar a ser precisa, usa antes um estado real. */}
                  {item.pending && (
                    <span className={styles.pending}>Sem data</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
