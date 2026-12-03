import Link from 'next/link';

export default function SiteHeader() {
  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Navegação principal">
        <Link className="brand" href="/">Camada Zero</Link>
        <ul className="nav-list">
          <li><Link href="/wiki">Núcleo — Wiki</Link></li>
          <li><Link href="/regulamento">Regulamento</Link></li>
          <li><Link href="/codigo-de-conduta">Código de Conduta</Link></li>
          <li><Link href="/politica-de-privacidade">Privacidade</Link></li>
        </ul>
      </nav>
    </header>
  );
}
