/**
 * BitRaiz — Cabeçalho global.
 *
 * Responsabilidade:
 * - Apresentar a identidade da plataforma;
 * - Disponibilizar a navegação principal;
 * - Indicar visualmente a rota ativa;
 * - Adaptar a navegação a ecrãs pequenos;
 * - Manter as acções de conta (espaços, perfil, tema) à direita.
 *
 * Porque mudou: com oito itens a barra esticava até `min-width: 7rem` por
 * item e o último saía do ecrã em 1280px. Os cinco módulos de conteúdo
 * ficam na barra; o resto fica à direita, atrás de um botão quando o ecrã
 * não chega.
 *
 * Acessibilidade: o `<Link>` da brand não tem `aria-label` — o nome
 * acessível é o texto visível ("BitRaiz" + tagline). Um `aria-label` que
 * não contenha o texto visível é uma violação WCAG (o axe chama-lhe
 * `label-content-name-mismatch`); um que o contenha é redundante. Não há
 * terceira via: o nome acessível que já se lê no ecrã serve.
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
  shortLabel: string;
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
  { href: "/wiki", label: "Wiki", shortLabel: "Wiki", tone: "wiki" },
  {
    href: "/recursos",
    label: "Recursos",
    shortLabel: "Recursos",
    tone: "resources",
  },
  {
    href: "/laboratorios",
    label: "Laboratórios",
    shortLabel: "Labs",
    tone: "labs",
  },
  {
    href: "/projetos",
    label: "Projetos",
    shortLabel: "Projetos",
    tone: "projects",
  },
  {
    href: "/contribuir",
    label: "Contribuir",
    shortLabel: "Contribuir",
    tone: "community",
  },
];

/** O que depende de haver alguém: à direita, depois de uma linha. */
const accountItems: NavigationItem[] = [
  {
    href: "/espacos",
    label: "Espaços",
    shortLabel: "Espaços",
    tone: "personal",
  },
  { href: "/perfil", label: "Perfil", shortLabel: "Perfil", tone: "account" },
];

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Mudar de página fecha o painel. Não num efeito — o lint (e o React)
  // têm razão em recusar `setState` síncrono num efeito: provoca renders em
  // cascata. Guarda-se a rota em que o painel foi aberto; se a rota mudou,
  // o painel está fechado por definição, sem estado a corrigir depois.
  const [openedOn, setOpenedOn] = useState(pathname);
  const isOpen = open && openedOn === pathname;

  // Escape fecha e devolve o foco ao botão — quem navega por teclado não
  // pode ficar preso num painel aberto.
  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const renderLink = (item: NavigationItem) => {
    const active = isActiveRoute(pathname, item.href);

    return (
      <li key={item.href}>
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
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link className={styles.brand} href="/">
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

        <nav className={styles.primary} aria-label="Navegação principal">
          <ul className={styles.list}>
            {moduleItems.map((item) => renderLink(item))}
          </ul>
        </nav>

        <div className={styles.trailing}>
          <nav className={styles.secondary} aria-label="Conta e espaços">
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
