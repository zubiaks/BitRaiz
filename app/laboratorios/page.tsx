/**
 * Camada Zero — Página principal dos Laboratórios.
 *
 * Responsabilidade:
 * - Carregar laboratórios publicados;
 * - Disponibilizar dados seguros ao componente interativo;
 * - Apresentar o estado real do módulo.
 */

import type { Metadata } from 'next';
import LabSearch, { type SearchableLab } from '@/components/labs/LabSearch';
import { getLabs } from '@/lib/labs';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Laboratórios',
  description:
    'Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.',
};

export default async function LabsPage() {
  const allLabs = await getLabs();
  const publishedLabs = allLabs.filter((lab) => lab.status === 'Publicado');

  const searchableLabs: SearchableLab[] = publishedLabs.map((lab) => ({
    id: lab.id,
    title: lab.title,
    description: lab.description,
    category: lab.category,
    difficulty: lab.difficulty,
    estimatedTime: lab.estimatedTime,
    status: lab.status,
    featured: lab.featured,
    tags: lab.tags,
    prerequisitesCount: lab.prerequisites.length,
    href: `/laboratorios/${lab.slug.join('/')}`,
    updatedAt: lab.updatedAt,
  }));

  const categories = new Set(publishedLabs.map((lab) => lab.category));
  const totalMinutes = publishedLabs.reduce((total, lab) => total + lab.estimatedTime, 0);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <div>
          <p className="eyebrow">Lab Zero — Aprender fazendo</p>
          <h1>Experimenta. Valida. Evolui.</h1>
          <p className="lead">
            Atividades práticas com contexto, passos verificáveis, precauções de
            segurança e uma forma clara de confirmar o resultado.
          </p>
        </div>

        <dl className={styles.stats} aria-label="Estatísticas dos laboratórios">
          <div><dt>Laboratórios</dt><dd>{publishedLabs.length}</dd></div>
          <div><dt>Categorias</dt><dd>{categories.size}</dd></div>
          <div><dt>Prática guiada</dt><dd>{Math.round(totalMinutes / 60)} h</dd></div>
        </dl>
      </header>

      <LabSearch labs={searchableLabs} />
    </div>
  );
}
