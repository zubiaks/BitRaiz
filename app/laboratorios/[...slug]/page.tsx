/**
 * Camada Zero
 *
 * Responsabilidade: Página de detalhe de um laboratório.
 *
 * Dependências: lib/labs.ts, components/wiki/MarkdownContent.tsx
 *
 * Utilizado por: rotas /laboratorios/<categoria>/<slug>
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import MarkdownContent from '@/components/wiki/MarkdownContent';
import { getLab, getLabs } from '@/lib/labs';

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const labs = await getLabs();
  return labs.map((lab) => ({ slug: lab.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lab = await getLab(slug);
  if (!lab) return { title: 'Laboratório não encontrado' };

  return {
    title: lab.title,
    description: lab.description,
    alternates: { canonical: `/laboratorios/${lab.slug.join('/')}` },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const lab = await getLab(slug);
  if (!lab) notFound();

  return (
    <article className="container">
      <header>
        <h1>{lab.title}</h1>
        <p>{lab.description}</p>

        <dl>
          <dt>Categoria</dt>
          <dd>{lab.category}</dd>
          <dt>Dificuldade</dt>
          <dd>{lab.difficulty}</dd>
          <dt>Tempo estimado</dt>
          <dd>{lab.estimatedTime} min</dd>
          <dt>Estado</dt>
          <dd>{lab.status}</dd>
        </dl>

        {lab.tags.length > 0 && (
          <ul aria-label="Etiquetas">
            {lab.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}

        {lab.prerequisites.length > 0 && (
          <section>
            <h2>Pré-requisitos</h2>
            <ul>
              {lab.prerequisites.map((id) => (
                <li key={id}>{id}</li>
              ))}
            </ul>
          </section>
        )}
      </header>

      <MarkdownContent source={lab.content} />

      {lab.relatedArticles.length > 0 && (
        <section>
          <h2>Artigos relacionados</h2>
          <ul>
            {lab.relatedArticles.map((id) => (
              <li key={id}>{id}</li>
            ))}
          </ul>
        </section>
      )}

      {lab.relatedResources.length > 0 && (
        <section>
          <h2>Recursos relacionados</h2>
          <ul>
            {lab.relatedResources.map((id) => (
              <li key={id}>{id}</li>
            ))}
          </ul>
        </section>
      )}

      <p>
        <Link href="/laboratorios">← Voltar aos laboratórios</Link>
      </p>
    </article>
  );
}