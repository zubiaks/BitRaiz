/**
 * BitRaiz — Cabeçalho global.
 *
 * Responsabilidade:
 * - Apresentar a identidade da plataforma;
 * - Disponibilizar a navegação principal;
 * - Disponibilizar pesquisa rápida na barra e pesquisa avançada no menu;
 * - Indicar visualmente a rota ativa;
 * - Reunir conta e preferências num menu à direita;
 * - Adaptar a navegação a ecrãs médios e pequenos.
 */

"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import ThemeToggle from "@/components/personal/ThemeToggle";
import { NotificationBadge } from "@/components/forum/NotificationBadge";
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

const moduleItems: NavigationItem[] = [
  { href: "/wiki", label: "Wiki", tone: "wiki" },
  { href: "/recursos", label: "Recursos", tone: "resources" },
  { href: "/laboratorios", label: "Laboratórios", tone: "labs" },
  { href: "/projetos", label: "Projetos", tone: "projects" },
  { href: "/forum", label: "Fórum", tone: "community" },
  { href: "/contribuir", label: "Contribuir", tone: "community" },
];

const accountMenuItems: NavigationItem[] = [
  {
    href: "/pesquisar?avancado=1",
    label: "Pesquisa avançada",
    tone: "personal",
  },
  { href: "/meu-espaco", label: "Meu espaço", tone: "personal" },
  { href: "/espacos", label: "Espaços", tone: "personal" },
  { href: "/perfil", label: "Perfil", tone: "account" },
  { href: "/definicoes", label: "Definições", tone: "account" },
];

function isActiveRoute(pathname: string, href: string): boolean {
  const target = href.split("?")[0] || href;
  return pathname === target || pathname.startsWith(`${target}/`);
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className={styles.searchIcon}
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [rightMenuOpen, setRightMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");

  const mobileMenuId = useId();
  const rightMenuId = useId();
  const desktopSearchId = useId();
  const mobileSearchId = useId();

  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const rightToggleRef = useRef<HTMLButtonElement>(null);

  const [openedOn, setOpenedOn] = useState(pathname);
  const isMobileOpen = mobileOpen && openedOn === pathname;
  const isRightMenuOpen = rightMenuOpen && openedOn === pathname;

  useEffect(() => {
    if (!isMobileOpen && !isRightMenuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (isRightMenuOpen) {
        setRightMenuOpen(false);
        rightToggleRef.current?.focus();
      } else if (isMobileOpen) {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setMobileOpen(false);
        setRightMenuOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isMobileOpen, isRightMenuOpen]);

  const submitQuickSearch = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setMobileOpen(false);
    setRightMenuOpen(false);
    router.push(
      trimmed ? `/pesquisar?q=${encodeURIComponent(trimmed)}` : "/pesquisar",
    );
  };

  const renderLink = (item: NavigationItem, onSelect?: () => void) => {
    const active = isActiveRoute(pathname, item.href);

    return (
      <li key={item.href} className={styles.navItem}>
        <Link
          className={`${styles.link} ${styles[item.tone]} ${active ? styles.active : ""}`}
          href={item.href}
          aria-current={active ? "page" : undefined}
          onClick={onSelect}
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
          <form
            className={styles.searchForm}
            role="search"
            aria-label="Pesquisa rápida"
            onSubmit={(event) => {
              event.preventDefault();
              submitQuickSearch(quickQuery);
            }}
          >
            <label htmlFor={desktopSearchId} className={styles.srOnly}>
              Pesquisar na plataforma
            </label>
            <input
              id={desktopSearchId}
              type="search"
              value={quickQuery}
              onChange={(event) => setQuickQuery(event.target.value)}
              placeholder="Pesquisar..."
              className={styles.searchInput}
            />
            <button
              type="submit"
              aria-label="Executar pesquisa"
              className={styles.searchSubmit}
            >
              <SearchIcon />
            </button>
          </form>

          <NotificationBadge />

          <div className={styles.rightMenuWrap}>
            <button
              ref={rightToggleRef}
              type="button"
              className={styles.rightMenuButton}
              aria-expanded={isRightMenuOpen}
              aria-controls={rightMenuId}
              onClick={() => {
                setOpenedOn(pathname);
                setMobileOpen(false);
                setRightMenuOpen((value) => !value);
              }}
            >
              <span className={styles.dot} aria-hidden="true" />
              <span>Menu</span>
            </button>

            <div
              id={rightMenuId}
              className={styles.dropdown}
              hidden={!isRightMenuOpen}
            >
              <nav aria-label="Pesquisa avançada, área pessoal, conta e definições">
                <ul className={styles.dropdownList}>
                  {accountMenuItems.map((item) =>
                    renderLink(item, () => setRightMenuOpen(false)),
                  )}
                </ul>
              </nav>
            </div>
          </div>

          <button
            ref={mobileToggleRef}
            type="button"
            className={styles.menuButton}
            aria-expanded={isMobileOpen}
            aria-controls={mobileMenuId}
            onClick={() => {
              setOpenedOn(pathname);
              setRightMenuOpen(false);
              setMobileOpen((value) => !value);
            }}
          >
            <span
              aria-hidden="true"
              className={styles.menuIcon}
              data-open={isMobileOpen}
            />
            <span className={styles.srOnly}>
              {isMobileOpen ? "Fechar menu" : "Abrir menu"}
            </span>
          </button>
        </div>
      </div>

      <div id={mobileMenuId} className={styles.panel} hidden={!isMobileOpen}>
        <nav
          aria-label="Navegação principal (menu)"
          className={`container ${styles.panelInner}`}
        >
          <form
            className={styles.mobileSearchForm}
            role="search"
            aria-label="Pesquisa rápida"
            onSubmit={(event) => {
              event.preventDefault();
              submitQuickSearch(quickQuery);
            }}
          >
            <label htmlFor={mobileSearchId} className={styles.srOnly}>
              Pesquisar na plataforma
            </label>
            <input
              id={mobileSearchId}
              type="search"
              value={quickQuery}
              onChange={(event) => setQuickQuery(event.target.value)}
              placeholder="Pesquisar na plataforma..."
              className={styles.mobileSearchInput}
            />
            <button
              type="submit"
              aria-label="Executar pesquisa"
              className={styles.searchSubmit}
            >
              <SearchIcon />
            </button>
          </form>
          <hr className={styles.panelDivider} />
          <ul className={styles.panelList}>
            {moduleItems.map((item) =>
              renderLink(item, () => setMobileOpen(false)),
            )}
          </ul>
          <hr className={styles.panelDivider} />
          <ul className={styles.panelList}>
            {accountMenuItems.map((item) =>
              renderLink(item, () => setMobileOpen(false)),
            )}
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
