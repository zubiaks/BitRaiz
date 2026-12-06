/** Camada Zero — Página individual de laboratório no App Router. */

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import MarkdownContent from '@/components/wiki/MarkdownContent';
import { getLab, getLabs } from '@/lib/labs';
import { getWikiArticles } from '@/lib/wiki';
import { getResources } from '@/lib/resources';
import styles from './LabDetail.module.css';

type Props = {
  params: Promise<{ slug: string[] }>;
};

function referenceMatches(
  reference: string,
  candidateId: string | undefined,
  candidateSlug: string[],
) {
  const cleanReference = reference
    .replace(/^article-/, '')
    .replace(/^resource-/, '')
    .replace(/^lab-/, '');

  return (
    reference === candidateId
    || reference === candidateSlug.join('/')
    || reference === candidateSlug.at(-1)
    || cleanReference === candidateSlug.at(-1)
    || candidateId?.endsWith(cleanReference) === true
  );
}

export async function generateStaticParams() {
  const labs = await getLabs();
  return labs
    .filter((lab) => lab.status === 'Publicado')
    .map((lab) => ({ slug: lab.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lab = await getLab(slug);

  if (!lab || lab.status !== 'Publicado') {
    return { title: 'Laboratório não encontrado' };
  }

  return {
    title: lab.title,
    description: lab.description,
  };
}

export default async function LabDetailPage({ params }: Props) {
  const { slug } = await params;
  const lab = await getLab(slug);

  if (!lab || lab.status !== 'Publicado') notFound();

  const [articles, resources, labs] = await Promise.all([
    getWikiArticles(),
    getResources(),
    getLabs(),
  ]);

  const relatedArticles = articles.filter((article) =>
    lab.relatedArticles.some((reference) =>
      referenceMatches(reference, 'id' in article ? String(article.id) : undefined, article.slug),
    ),
  );

  const relatedResources = resources.filter((resource) =>
    lab.relatedResources.some((reference) =>
      referenceMatches(reference, 'id' in resource ? String(resource.id) : undefined, resource.slug),
    ),
  );

  const prerequisites = labs.filter((candidate) =>
    lab.prerequisites.some((reference) =>
      referenceMatches(reference, candidate.id, candidate.slug),
    ),
  );

  const nextLabs = labs.filter((candidate) =>
    lab.nextLab.some((reference) =>
      referenceMatches(reference, candidate.id, candidate.slug),
    ),
  );

  return (
    <article className={`container ${styles.detail}`}>
      <nav className={styles.breadcrumbs} aria-label="Navegação estrutural">
        <Link href="/">Início</Link><span>/</span>
        <Link href="/laboratorios">Laboratórios</Link><span>/</span>
        <span aria-current="page">{lab.title}</span>
      </nav>

      <header className={styles.hero}>
        <div>
          <p className="eyebrow">Lab Zero · {lab.category}</p>
          <h1>{lab.title}</h1>
          <p className="lead">{lab.description}</p>
        </div>

        <dl className={styles.facts}>
          <div><dt>Dificuldade</dt><dd>{lab.difficulty}</dd></div>
          <div><dt>Duração</dt><dd>{lab.estimatedTime} minutos</dd></div>
          <div><dt>Estado</dt><dd>{lab.status}</dd></div>
          <div><dt>Atualizado</dt><dd><time dateTime={lab.updatedAt}>{new Intl.DateTimeFormat('pt-PT').format(new Date(`${lab.updatedAt}T00:00:00`))}</time></dd></div>
        </dl>
      </header>

      {prerequisites.length > 0 && (
        <aside className={styles.prerequisites} aria-labelledby="prerequisites-title">
          <div><p className="eyebrow">Antes de começar</p><h2 id="prerequisites-title">Pré-requisitos</h2></div>
          <ul>{prerequisites.map((item) => <li key={item.id}><Link href={`/laboratorios/${item.slug.join('/')}`}>{item.title}</Link></li>)}</ul>
        </aside>
      )}

      <div className={styles.content}><MarkdownContent source={lab.content} /></div>

      {(relatedArticles.length > 0 || relatedResources.length > 0) && (
        <section className={styles.related} aria-labelledby="related-title">
          <div className={styles.relatedHeading}><p className="eyebrow">Continuar a aprender</p><h2 id="related-title">Conteúdo relacionado</h2></div>
          <div className={styles.relatedGrid}>
            {relatedArticles.map((article) => (
              <Link className={styles.articleRelation} href={`/wiki/${article.slug.join('/')}`} key={article.slug.join('/')}>
                <small>Wiki</small><strong>{article.title}</strong><span>{article.description}</span>
              </Link>
            ))}
            {relatedResources.map((resource) => (
              <Link className={styles.resourceRelation} href={`/recursos/${resource.slug.join('/')}`} key={resource.slug.join('/')}>
                <small>Recurso</small><strong>{resource.title}</strong><span>{resource.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className={styles.footer}>
        <Link href="/laboratorios">← Voltar aos Laboratórios</Link>
        {nextLabs[0] && (
          <Link className={styles.nextLab} href={`/laboratorios/${nextLabs[0].slug.join('/')}`}>
            <span>Próximo laboratório</span><strong>{nextLabs[0].title}</strong><i aria-hidden="true">→</i>
          </Link>
        )}
      </footer>
    </article>
  );
}
