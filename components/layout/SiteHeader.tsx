/**
 * BitRaiz — Cabeçalho global.
 *
 * Responsabilidade:
 * - Apresentar a identidade da plataforma;
 * - Disponibilizar a navegação principal;
 * - Indicar visualmente a rota ativa;
 * - Adaptar a navegação a ecrãs médios e pequenos;
 * - Manter as ações de conta (meu espaço, espaços, perfil, tema) à direita.
 *
 * Acessibilidade: o `<Link>` da brand não tem `aria-label` — o nome
 * acessível é o texto visível ("BitRaiz" + tagline).
 *
 * Estilos:
 * - SiteHeader.module.css
 */

"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import ThemeToggle from "@/components/personal/ThemeToggle";
import styles from "./SiteHeader.module.css";

type NavigationItem = {
  href: string;
  label: string;
  tone:
    | "wiki"
    | "resources"
    | "labs"
    | "projects"
    | "community"
    | "personal"
    | "account";
};

/** Os módulos de conteúdo: os que aparecem sempre. */
const moduleItems: NavigationItem[] = [
  { href: "/wiki", label: "Wiki", tone: "wiki" },
  { href: "/recursos", label: "Recursos", tone: "resources" },
  { href: "/laboratorios", label: "Laboratórios", tone: "labs" },
  { href: "/projetos", label: "Projetos", tone: "projects" },
  { href: "/contribuir", label: "Contribuir", tone: "community" },
];

/** Área pessoal, espaços fechados e conta: à direita, depois de uma linha. */
const accountItems: NavigationItem[] = [
  { href: "/meu-espaco", label: "Meu espaço", tone: "personal" },
  { href: "/espacos", label: "Espaços", tone: "personal" },
  { href: "/perfil", label: "Perfil", tone: "account" },
];

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Mudar de página fecha o painel sem precisar de `setState` num efeito.
  const [openedOn, setOpenedOn] = useState(pathname);
  const isOpen = open && openedOn === pathname;

  // Escape ou clique fora do cabeçalho fecha o painel mobile/médio.
  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    }

    function onPointerDown(event: PointerEvent) {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  const renderLink = (item: NavigationItem) => {
    const active = isActiveRoute(pathname, item.href);

    return (
      <li key={item.href} className={styles.navItem}>
        <Link
          className={`${styles.link} ${styles[item.tone]} ${active ? styles.active : ""}`}
          href={item.href}
          aria-current={active ? "page" : undefined}
        >
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.linkText}>{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <header ref={headerRef} className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark} aria-hidden="true">
            <span>{SITE.initials.charAt(0)}</span>
            <span>{SITE.initials.charAt(1)}</span>
          </span>

          <span className={styles.brandText}>
            <strong>{SITE.name}</strong>
            <small>{SITE.tagline}</small>
          </span>
        </Link>

        <nav className={styles.primary} aria-label="Navegação principal">
          <ul className={styles.list}>
            {moduleItems.map((item) => renderLink(item))}
          </ul>
        </nav>

        <div className={styles.trailing}>
          <nav className={styles.secondary} aria-label="Área pessoal e conta">
            <ul className={styles.list}>
              {accountItems.map((item) => renderLink(item))}
            </ul>
          </nav>

          <ThemeToggle compact />

          <button
            ref={toggleRef}
            type="button"
            className={styles.menuButton}
            aria-expanded={isOpen}
            aria-controls={menuId}
            onClick={() => {
              setOpenedOn(pathname);
              setOpen((value) => !value);
            }}
          >
            <span
              aria-hidden="true"
              className={styles.menuIcon}
              data-open={isOpen}
            />
            <span className={styles.srOnly}>
              {isOpen ? "Fechar menu" : "Abrir menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Ecrãs médios e pequenos: a mesma navegação, num painel. */}
      <div id={menuId} className={styles.panel} hidden={!isOpen}>
        <nav
          aria-label="Navegação principal (menu)"
          className={`container ${styles.panelInner}`}
        >
          <ul className={styles.panelList}>
            {moduleItems.map((item) => renderLink(item))}
          </ul>
          <hr className={styles.panelDivider} />
          <ul className={styles.panelList}>
            {accountItems.map((item) => renderLink(item))}
          </ul>
          <hr className={styles.panelDivider} />
          <div className={styles.panelTheme}>
            <ThemeToggle compact />
          </div>
        </nav>
      </div>
    </header>
  );
}
