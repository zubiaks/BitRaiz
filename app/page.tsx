/**
 * Camada Zero — Página inicial.
 * Responsabilidade: apresentar os módulos ativos e o caminho de entrada no projeto.
 */
import Link from 'next/link';
import { getWikiArticles } from '@/lib/wiki';
import { getResources } from '@/lib/resources';
import styles from './page.module.css';

export default async function HomePage() {
  const [articles, resources] = await Promise.all([getWikiArticles(), getResources()]);
  const recentArticles = [...articles].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 3);
  const featuredResources = resources.filter((item) => item.featured).slice(0, 3);

  return (
    <>
      <section className={`container ${styles.hero}`}>
        <div><p className="eyebrow">Plataforma comunitária de informática</p><h1>Começa na Camada Zero.</h1><p className="lead">Aprende conceitos, encontra ferramentas verificadas e prepara-te para passar da teoria à prática.</p><div className={styles.actions}><Link className={styles.primary} href="/wiki">Explorar a Wiki</Link><Link className={styles.secondary} href="/recursos">Consultar Recursos</Link></div></div>
        <aside className={styles.heroPanel} aria-label="Estado da plataforma"><span>Alpha público</span><strong>{articles.length + resources.length}</strong><p>entradas disponíveis entre artigos e recursos.</p></aside>
      </section>

      <section className={`container ${styles.stats}`} aria-label="Estatísticas"><div><strong>{articles.length}</strong><span>Artigos</span></div><div><strong>{resources.length}</strong><span>Recursos</span></div><div><strong>2</strong><span>Módulos ativos</span></div></section>

      <section className={`container ${styles.section}`}><div className={styles.sectionHeading}><div><p className="eyebrow">Começar aqui</p><h2>Dois caminhos, uma base comum</h2></div></div><div className={styles.moduleGrid}><article><span>Núcleo</span><h3>Wiki pública</h3><p>Conceitos de Linux, redes, Git, hardware e outras áreas explicados com exemplos.</p><Link href="/wiki">Abrir Wiki →</Link></article><article><span>Arquivo</span><h3>Recursos</h3><p>Software, sistemas e serviços com licença, plataformas, utilização e ligação oficial.</p><Link href="/recursos">Abrir Recursos →</Link></article><article className={styles.planned}><span>Em preparação</span><h3>Laboratórios</h3><p>Atividades práticas com pré-requisitos, validação, segurança e resultado esperado.</p></article></div></section>

      <section className={`container ${styles.section}`}><div className={styles.sectionHeading}><div><p className="eyebrow">Atualizações</p><h2>Artigos recentes</h2></div><Link href="/wiki">Ver todos</Link></div><div className={styles.contentGrid}>{recentArticles.map((article) => <article key={article.slug.join('/')}><small>{article.category}</small><h3><Link href={`/wiki/${article.slug.join('/')}`}>{article.title}</Link></h3><p>{article.description}</p></article>)}</div></section>

      <section className={`container ${styles.section}`}><div className={styles.sectionHeading}><div><p className="eyebrow">Seleção</p><h2>Recursos destacados</h2></div><Link href="/recursos">Ver catálogo</Link></div><div className={styles.contentGrid}>{featuredResources.map((item) => <article key={item.slug.join('/')}><small>{item.category}</small><h3><Link href={`/recursos/${item.slug.join('/')}`}>{item.title}</Link></h3><p>{item.description}</p></article>)}</div></section>
    </>
  );
}
