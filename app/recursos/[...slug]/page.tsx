import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import MarkdownContent from '@/components/wiki/MarkdownContent';
import { getResource, getResources } from '@/lib/resources';

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const resources = await getResources();
  return resources.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const item = await getResource(slug);
  if (!item) return { title: 'Recurso não encontrado' };
  return { title: item.title, description: item.description };
}

export default async function ResourcePage({ params }: Props) {
  const { slug } = await params; const item = await getResource(slug); if (!item) notFound();
  return <article className="container resource-detail">
    <nav aria-label="Navegação estrutural" className="breadcrumbs"><Link href="/">Início</Link><span>/</span><Link href="/recursos">Recursos</Link><span>/</span><span aria-current="page">{item.title}</span></nav>
    <header><p className="eyebrow">{item.category}</p><h1>{item.title}</h1><p className="lead">{item.description}</p>
      <dl className="resource-details"><div><dt>Licença</dt><dd>{item.license}</dd></div><div><dt>Plataformas</dt><dd>{item.platforms.join(', ')}</dd></div><div><dt>Dificuldade</dt><dd>{item.difficulty}</dd></div><div><dt>Atualizado</dt><dd><time dateTime={item.updatedAt}>{new Intl.DateTimeFormat('pt-PT').format(new Date(item.updatedAt))}</time></dd></div></dl>
      <a className="resource-official-link" href={item.website} target="_blank" rel="noreferrer">Abrir website oficial <span aria-hidden="true">↗</span></a>
    </header>
    <MarkdownContent source={item.content} />
    <footer className="resource-detail-footer"><p>Confirma sempre os requisitos, termos e integridade do download no website oficial.</p><Link href="/recursos">← Voltar aos Recursos</Link></footer>
  </article>;
}
