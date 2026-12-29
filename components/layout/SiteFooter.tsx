/**
 * BitRaiz — Rodapé global.
 *
 * Responsabilidade:
 * - Encerrar visualmente a plataforma;
 * - Disponibilizar atalhos para módulos e páginas legais;
 * - Comunicar o estado e licenciamento do projeto;
 * - Ligar aos canais da comunidade (GitHub);
 * - Voltar ao topo da página (ataalho de teclado e clique).
 *
 * Estilos:
 * - SiteFooter.module.css
 */

"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./SiteFooter.module.css";

const currentYear = new Date().getFullYear();

const exploreLinks = [
  { href: "/wiki", label: "Wiki" },
  { href: "/recursos", label: "Recursos" },
  { href: "/laboratorios", label: "Laboratórios" },
  { href: "/projetos", label: "Projetos" },
  { href: "/blogs", label: "Blogs" },
  { href: "/reviews", label: "Reviews" },
];

const communityLinks = [
  { href: "/forum", label: "Fórum" },
  { href: "/contribuir", label: "Contribuir" },
  { href: "/contribuir/mural", label: "Mural" },
  { href: "/meu-espaco", label: "O meu espaço" },
  { href: "/espacos", label: "Espaços" },
  { href: "/perfil", label: "Perfil" },
];

const legalLinks = [
  { href: "/regulamento", label: "Regulamento" },
  { href: "/codigo-de-conduta", label: "Código de Conduta" },
  { href: "/politica-de-privacidade", label: "Privacidade" },
  { href: "/politica-de-cookies", label: "Cookies" },
];

const socialLinks = [
  {
    href: SITE.repoUrl,
    label: "GitHub",
    ariaLabel: "Repositório no GitHub",
  },
];

export default function SiteFooter() {
  const [scrolled, setScrolled] = useState(false);
  const backToTopRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 400);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <section className={styles.brandSection} aria-labelledby="footer-brand">
          <Link className={styles.brand} href="/" id="footer-brand">
            <img
              src="/logo.svg"
              alt=""
              width="32"
              height="32"
              className={styles.brandMark}
              aria-hidden="true"
            />

            <span className={styles.brandText}>
              <strong>{SITE.name}</strong>
              <small>{SITE.tagline}</small>
            </span>
          </Link>

          <p>
            Artigos, ferramentas, laboratórios, análises e opinião para
            desenvolver competências reais em informática.
          </p>

          <p className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            Plataforma em desenvolvimento ativo
          </p>

          <nav aria-label="Redes sociais">
            <ul className={styles.socialList}>
              {socialLinks.map((social) => (
                <li key={social.label} className={styles.socialItem}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={social.ariaLabel}
                  >
                    <span className={styles.socialIcon} aria-hidden="true">
                      {social.label.charAt(0)}
                    </span>
                    <span className={styles.srOnly}>{social.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <nav className={styles.column} aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explorar</h2>
          <ul>
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-community">
          <h2 id="footer-community">Comunidade e conta</h2>
          <ul>
            {communityLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-legal">
          <h2 id="footer-legal">Projeto e legal</h2>
          <ul>
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={`container ${styles.base}`}>
        <p>
          © {currentYear} {SITE.name}. Desenvolvido por {SITE.author}.
        </p>

        <nav aria-label="Licenciamento">
          <ul>
            <li>
              Código <strong>MIT</strong>
            </li>
            <li>
              Conteúdo <strong>CC BY-NC-SA 4.0</strong>
            </li>
          </ul>
        </nav>

        <button
          ref={backToTopRef}
          type="button"
          className={`${styles.backToTop} ${scrolled ? styles.visible : ""}`}
          aria-label="Voltar ao topo da página"
          onClick={scrollToTop}
        >
          ↑
        </button>
      </div>
    </footer>
  );
}
