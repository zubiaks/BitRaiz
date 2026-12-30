/**
 * BitRaiz — Cabeçalho global.
 *
 * Responsabilidade:
 * - Apresentar a identidade da plataforma;
 * - Navegação principal entre áreas;
 * - Indicar a área ativa com cor própria;
 * - Acesso à conta / entrar.
 *
 * Limpo: sem barra de pesquisa, sem menus flutuantes, sem sobreposições.
 * Cada área tem a sua cor de marca no cabeçalho local da página.
 */

"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";
import { areaTheme } from "@/lib/area";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import ThemeToggle from "@/components/personal/ThemeToggle";
import NotificationBell from "./NotificationBell";
import styles from "./SiteHeader.module.css";

const NAV_ITEMS = [
  { href: "/", label: "Início" },
  { href: "/wiki", label: "Wiki" },
  { href: "/recursos", label: "Recursos" },
  { href: "/laboratorios", label: "Laboratórios" },
  { href: "/projetos", label: "Projetos" },
  { href: "/forum", label: "Fórum" },
  { href: "/blogs", label: "Blogs" },
  { href: "/reviews", label: "Reviews" },
  { href: "/loja", label: "Loja" },
] as const;

export default function SiteHeader({
  user,
}: {
  user: { id: string; displayName: string; avatarUrl: string | null; role?: string | null | undefined } | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = areaTheme(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const menuId = useId();
  const mobileId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!rightOpen && !mobileOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setRightOpen(false);
      setMobileOpen(false);
      toggleRef.current?.focus();
    }

    function onPointerDown(event: PointerEvent) {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setRightOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [rightOpen, mobileOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setMobileOpen(false);
    setRightOpen(false);
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/sair", { method: "POST" });
      if (!response.ok) return;
      router.push("/");
      router.refresh();
    } catch {
      // Se a requisição falhar, mantém a sessão e permite tentar novamente.
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header
      ref={headerRef}
      className={styles.header}
      style={
        {
          "--header-brand": theme.brand,
        } as React.CSSProperties & Record<string, string>
      }
    >
      <div className={styles.bar}>
        <Link className={styles.brand} href="/" aria-label={SITE.name}>
          <img
            src="/logo.svg"
            alt=""
            width="32"
            height="32"
            className={styles.mark}
            aria-hidden="true"
          />
          <span className={styles.name}>
            <strong>{SITE.name}</strong>
            <small>{SITE.tagline}</small>
          </span>
        </Link>

        <nav className={styles.primary} aria-label="Navegação principal">
          <ul className={styles.list}>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href} className={styles.navItem}>
                  <Link
                    className={`${styles.link} ${active ? styles.active : ""}`}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    style={
                      active
                        ? {
                            background: `color-mix(in srgb, ${theme.brand} 12%, transparent)`,
                          }
                        : undefined
                    }
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.trailing}>
          <ThemeToggle compact userRole={user?.role ?? "member"} />
          {user ? <NotificationBell initialUnread={0} /> : null}
          <button
            ref={toggleRef}
            type="button"
            className={styles.accountButton}
            aria-expanded={rightOpen}
            aria-controls={menuId}
            onClick={() => setRightOpen((v) => !v)}
            style={{
              borderColor: `color-mix(in srgb, ${theme.brand} 60%, transparent)`,
            }}
          >
            <span className={styles.dot} aria-hidden="true" />
            <span>{user ? `Sair (${user.displayName})` : "Entrar"}</span>
          </button>

          {rightOpen && (
            <div id={menuId} className={styles.menu}>
              {user ? (
                <>
                  <a className={styles.menuItem} href="/perfil">
                    Perfil
                  </a>
                  <a className={styles.menuItem} href="/definicoes">
                    Definições
                  </a>
                  <Link className={styles.menuItem} href="/mensagens">
                    Mensagens
                  </Link>
                  <hr className={styles.menuDivider} />
                  <button className={styles.menuItem} onClick={handleSignOut}>
                    Sair
                  </button>
                </>
              ) : (
                <a className={styles.menuItem} href="/entrar">
                  Entrar
                </a>
              )}
            </div>
          )}
        </div>

        <button
          className={styles.mobileButton}
          aria-expanded={mobileOpen}
          aria-controls={mobileId}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span className={styles.menuIcon} />
          <span className={styles.srOnly}>
            {mobileOpen ? "Fechar menu" : "Abrir menu"}
          </span>
        </button>
      </div>

      {mobileOpen && (
        <div id={mobileId} className={styles.mobilePanel}>
          <nav aria-label="Navegação principal (móvel)">
            <ul className={styles.mobileList}>
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href} className={styles.mobileNavItem}>
                    <Link
                      className={`${styles.mobileLink} ${
                        active ? styles.mobileActive : ""
                      }`}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <hr className={styles.mobileDivider} />
          <nav aria-label="Conta (móvel)">
            <ul className={styles.mobileList}>
              {user ? (
                <>
                  <li className={styles.mobileNavItem}>
                    <a className={styles.mobileLink} href="/perfil">
                      Perfil
                    </a>
                  </li>
                  <li className={styles.mobileNavItem}>
                    <a className={styles.mobileLink} href="/definicoes">
                      Definições
                    </a>
                  </li>
                  <li className={styles.mobileNavItem}>
                    <Link className={styles.mobileLink} href="/mensagens">
                      Mensagens
                    </Link>
                  </li>
                  <li className={styles.mobileNavItem}>
                    <button
                      className={styles.mobileLink}
                      onClick={handleSignOut}
                    >
                      Sair
                    </button>
                  </li>
                </>
              ) : (
                <li className={styles.mobileNavItem}>
                  <a className={styles.mobileLink} href="/entrar">
                    Entrar
                  </a>
                </li>
              )}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
