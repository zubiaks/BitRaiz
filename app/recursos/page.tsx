import type { Metadata } from 'next';
import ResourceSearch, { type SearchableResource } from '@/components/resources/ResourceSearch';
import { getResources } from '@/lib/resources';

export const metadata: Metadata = {
  title: 'Arquivo — Recursos',
  description: 'Catálogo verificado de ferramentas, software, sistemas e serviços para informática.',
};

export default async function ResourcesPage() {
  const resources = await getResources();
  const searchable: SearchableResource[] = resources.map((item) => ({
    title: item.title, description: item.description, category: item.category,
    license: item.license, platforms: item.platforms, difficulty: item.difficulty,
    tags: item.tags, featured: item.featured, updatedAt: item.updatedAt,
    href: `/recursos/${item.slug.join('/')}`,
  }));

  return <div className="container resource-page"><header className="resource-hero"><p className="eyebrow">Arquivo — Recursos</p><h1>Ferramentas para aprender e trabalhar</h1><p className="lead">Um catálogo organizado de software, sistemas e serviços, com ligações oficiais, licenças, limitações e recomendações de utilização segura.</p></header><ResourceSearch resources={searchable} /></div>;
}
