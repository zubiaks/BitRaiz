/**
 * BitRaiz — Rodapé global.
 *
 * Responsabilidade:
 * - Encerrar visualmente a plataforma;
 * - Disponibilizar atalhos para módulos e páginas legais;
 * - Comunicar o estado e licenciamento do projeto.
 *
 * Porque mudou: a coluna "Comunidade" prometia «Contas e fórum — sem
 * data» quando as contas já existem. Uma promessa sem data é uma promessa
 * que ninguém cumpre; agora estão os três sítios reais.
 *
 * Estilos:
 * - SiteFooter.module.css
 */

import Link from "next/link";
import { SITE } from "@/lib/site";
import styles from "./SiteFooter.module.css";

const currentYear = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <section className={styles.brandSection} aria-labelledby="footer-brand">
          <Link
            className={styles.brand}
            href="/"
            id="footer-brand"
            aria-label={`${SITE.name} — Página inicial`}
          >
            <span className={styles.brandMark} aria-hidden="true">
              <span>{SITE.initials.charAt(0)}</span>
              <span>{SITE.initials.charAt(1)}</span>
            </span>

            <span className={styles.brandText}>
              <strong>{SITE.name}</strong>
              <small>{SITE.tagline}</small>
            </span>
          </Link>

          <p>
            Artigos, ferramentas e laboratórios para desenvolver competências
            reais em informática.
          </p>

          <p className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            Plataforma em desenvolvimento ativo
          </p>
        </section>

        <nav className={styles.column} aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explorar</h2>
          <ul>
            <li>
              <Link href="/wiki">Wiki</Link>
            </li>
            <li>
              <Link href="/recursos">Recursos</Link>
            </li>
            <li>
              <Link href="/laboratorios">Laboratórios</Link>
            </li>
            <li>
              <Link href="/projetos">Projetos</Link>
            </li>
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-community">
          <h2 id="footer-community">Comunidade</h2>
          <ul>
            <li>
              <Link href="/contribuir">Contribuir</Link>
            </li>
            <li>
              <Link href="/contribuir/mural">Mural</Link>
            </li>
            <li>
              <Link href="/espacos">Espaços</Link>
            </li>
            <li>
              <Link href="/perfil">Conta</Link>
            </li>
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-legal">
          <h2 id="footer-legal">Projeto e legal</h2>
          <ul>
            <li>
              <Link href="/regulamento">Regulamento</Link>
            </li>
            <li>
              <Link href="/codigo-de-conduta">Código de Conduta</Link>
            </li>
            <li>
              <Link href="/politica-de-privacidade">Privacidade</Link>
            </li>
            <li>
              <Link href="/politica-de-cookies">Cookies</Link>
            </li>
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
      </div>
    </footer>
  );
}
