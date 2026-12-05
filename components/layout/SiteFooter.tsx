/** Camada Zero — Rodapé global e atalhos legais. */
import Link from 'next/link';
import styles from './SiteFooter.module.css';

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.layout}`}>
        <div><strong>Camada Zero</strong><p>Conhecimento técnico, ferramentas e prática organizada.</p></div>
        <nav aria-label="Ligações de rodapé"><Link href="/regulamento">Regulamento</Link><Link href="/codigo-de-conduta">Código de Conduta</Link><Link href="/politica-de-cookies">Cookies</Link><Link href="/politica-de-privacidade">Privacidade</Link></nav>
      </div>
    </footer>
  );
}
