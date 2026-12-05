/**
 * Camada Zero — Cabeçalho global.
 * Responsabilidade: apresentar identidade e navegação principal.
 * Estilos: SiteHeader.module.css.
 */
import Link from 'next/link';
import styles from './SiteHeader.module.css';

export default function SiteHeader() {
  return (
    <header className={styles.header}>
      <nav className={`container ${styles.nav}`} aria-label="Navegação principal">
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark} aria-hidden="true">CZ</span>
          <span>Camada Zero</span>
        </Link>
        <ul className={styles.list}>
          <li><Link href="/wiki">Wiki</Link></li>
          <li><Link href="/recursos">Recursos</Link></li>
          <li><Link href="/laboratorios">Laboratórios</Link></li>
          <li><Link href="/projetos">Projetos</Link></li>
          <li><Link href="/regulamento">Regulamento</Link></li>
          <li><Link href="/politica-de-privacidade">Privacidade</Link></li>
        </ul>
      </nav>
    </header>
  );
}
