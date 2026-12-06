/**
 * Camada Zero — Rodapé global.
 *
 * Responsabilidade:
 * - Encerrar visualmente a plataforma;
 * - Disponibilizar atalhos para módulos e páginas legais;
 * - Comunicar o estado e licenciamento do projeto;
 * - Preparar a navegação futura para Fórum e Espaços.
 *
 * Estilos:
 * - SiteFooter.module.css
 */

import Link from 'next/link';
import styles from './SiteFooter.module.css';

const currentYear = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div
        className={`container ${styles.footerInner}`}
      >
        <section
          className={styles.brandSection}
          aria-labelledby="footer-brand"
        >
          <Link
            className={styles.brand}
            href="/"
            id="footer-brand"
            aria-label="Camada Zero — Página inicial"
          >
            <span
              className={styles.brandMark}
              aria-hidden="true"
            >
              <span>C</span>
              <span>Z</span>
            </span>

            <span className={styles.brandText}>
              <strong>Camada Zero</strong>
              <small>
                Conhecimento técnico sem ruído
              </small>
            </span>
          </Link>

          <p>
            Artigos, ferramentas e laboratórios
            para desenvolver competências reais
            em informática.
          </p>

          <div
            className={styles.projectStatus}
            aria-label="Estado do projeto"
          >
            <span
              className={styles.statusIndicator}
              aria-hidden="true"
            />

            <span>
              Plataforma em desenvolvimento ativo
            </span>
          </div>
        </section>

        <div className={styles.linkColumns}>
          <nav
            className={styles.linkColumn}
            aria-labelledby="footer-explore"
          >
            <h2 id="footer-explore">
              Explorar
            </h2>

            <ul>
              <li>
                <Link
                  className={styles.wikiLink}
                  href="/wiki"
                >
                  <span aria-hidden="true" />
                  Wiki
                </Link>
              </li>

              <li>
                <Link
                  className={styles.resourcesLink}
                  href="/recursos"
                >
                  <span aria-hidden="true" />
                  Recursos
                </Link>
              </li>

              <li>
                <Link
                  className={styles.labsLink}
                  href="/laboratorios"
                >
                  <span aria-hidden="true" />
                  Laboratórios
                </Link>
              </li>

              <li>
                <Link
                  className={styles.projectsLink}
                  href="/projetos"
                >
                  <span aria-hidden="true" />
                  Projetos
                </Link>
              </li>
            </ul>
          </nav>

          <nav
            className={styles.linkColumn}
            aria-labelledby="footer-community"
          >
            <h2 id="footer-community">
              Comunidade
            </h2>

            <ul>
              <li>
                <span className={styles.pendingLink}>
                  Fórum
                  <small>Brevemente</small>
                </span>
              </li>

              <li>
                <span className={styles.pendingLink}>
                  Espaços privados
                  <small>Planeado</small>
                </span>
              </li>

              <li>
                <span className={styles.pendingLink}>
                  Perfis
                  <small>Planeado</small>
                </span>
              </li>

              <li>
                <span className={styles.pendingLink}>
                  Favoritos
                  <small>Planeado</small>
                </span>
              </li>
            </ul>
          </nav>

          <nav
            className={styles.linkColumn}
            aria-labelledby="footer-legal"
          >
            <h2 id="footer-legal">
              Projeto e legal
            </h2>

            <ul>
              <li>
                <Link href="/regulamento">
                  Regulamento
                </Link>
              </li>

              <li>
                <Link href="/codigo-de-conduta">
                  Código de Conduta
                </Link>
              </li>

              <li>
                <Link href="/politica-de-privacidade">
                  Privacidade
                </Link>
              </li>

              <li>
                <Link href="/politica-de-cookies">
                  Cookies
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div className={`container ${styles.bottomBar}`}>
        <p>
          © {currentYear} Camada Zero.
          Desenvolvido por Zubiaks.
        </p>

        <div
          className={styles.licenseList}
          aria-label="Licenciamento"
        >
          <span>
            Código
            <strong>MIT</strong>
          </span>

          <span>
            Conteúdo
            <strong>CC BY-NC-SA 4.0</strong>
          </span>
        </div>
      </div>
    </footer>
  );
}