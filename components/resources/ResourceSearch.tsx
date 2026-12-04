'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export type SearchableResource = {
  title: string;
  description: string;
  category: string;
  license: string;
  platforms: string[];
  difficulty: 'Iniciação' | 'Intermédio' | 'Avançado';
  tags: string[];
  featured: boolean;
  updatedAt: string;
  href: string;
};

function normalise(value: string) {
  return value.toLocaleLowerCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function ResourceSearch({ resources }: { resources: SearchableResource[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [platform, setPlatform] = useState('Todas');

  const categories = useMemo(() => [...new Set(resources.map((item) => item.category))].sort((a, b) => a.localeCompare(b, 'pt-PT')), [resources]);
  const platforms = useMemo(() => [...new Set(resources.flatMap((item) => item.platforms))].sort((a, b) => a.localeCompare(b, 'pt-PT')), [resources]);
  const featured = useMemo(() => resources.filter((item) => item.featured).slice(0, 6), [resources]);

  const filtered = useMemo(() => {
    const term = normalise(query.trim());
    return resources.filter((item) => {
      const haystack = normalise([item.title, item.description, item.category, item.license, ...item.platforms, ...item.tags].join(' '));
      return (!term || haystack.includes(term))
        && (category === 'Todas' || item.category === category)
        && (platform === 'Todas' || item.platforms.includes(platform));
    });
  }, [resources, query, category, platform]);

  const clear = () => { setQuery(''); setCategory('Todas'); setPlatform('Todas'); };
  const hasFilters = Boolean(query || category !== 'Todas' || platform !== 'Todas');

  return <>
    <section className="resource-search-panel" aria-labelledby="resource-search-title">
      <div><p className="eyebrow">Arquivo — Recursos</p><h2 id="resource-search-title">Encontra a ferramenta certa</h2><p>Pesquisa por nome, finalidade, sistema, licença ou etiqueta.</p></div>
      <label className="resource-search-field"><span>Pesquisar recursos</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex.: redes, Linux, editor, virtualização..." autoComplete="off" /></label>
      <div className="resource-filter-row">
        <label><span>Categoria</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>Todas</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label><span>Plataforma</span><select value={platform} onChange={(event) => setPlatform(event.target.value)}><option>Todas</option>{platforms.map((item) => <option key={item}>{item}</option>)}</select></label>
        <button type="button" className="resource-clear-button" onClick={clear} disabled={!hasFilters}>Limpar filtros</button>
      </div>
      <p className="resource-result-status" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'recurso encontrado' : 'recursos encontrados'}.</p>
    </section>

    <section className="resource-stats" aria-label="Estatísticas dos recursos"><div><strong>{resources.length}</strong><span>Recursos</span></div><div><strong>{categories.length}</strong><span>Categorias</span></div><div><strong>{platforms.length}</strong><span>Plataformas</span></div></section>

    {!hasFilters && featured.length > 0 && <section className="resource-section" aria-labelledby="featured-resources"><div className="resource-section-heading"><div><p className="eyebrow">Seleção inicial</p><h2 id="featured-resources">Recursos destacados</h2></div></div><div className="resource-grid">{featured.map((item) => <ResourceCard item={item} key={item.href} />)}</div></section>}

    <section className="resource-section" aria-labelledby="all-resources"><div className="resource-section-heading"><div><p className="eyebrow">Catálogo</p><h2 id="all-resources">{hasFilters ? 'Resultados' : 'Todos os recursos'}</h2></div>{hasFilters && <button className="resource-text-button" type="button" onClick={clear}>Mostrar tudo</button>}</div>
      {filtered.length > 0 ? <div className="resource-grid">{filtered.map((item) => <ResourceCard item={item} key={item.href} />)}</div> : <div className="resource-empty-state"><span aria-hidden="true">?</span><h3>Nenhum recurso encontrado</h3><p>Experimenta outras palavras ou limpa os filtros.</p><button type="button" className="resource-clear-button" onClick={clear}>Limpar filtros</button></div>}
    </section>
  </>;
}

function ResourceCard({ item }: { item: SearchableResource }) {
  return <article className="resource-card">
    <div className="resource-card-top"><span className="resource-card-symbol" aria-hidden="true">{item.title.slice(0, 1)}</span><div><span className="resource-category">{item.category}</span><h3><Link href={item.href}>{item.title}</Link></h3></div></div>
    <p>{item.description}</p>
    <dl className="resource-card-facts"><div><dt>Licença</dt><dd>{item.license}</dd></div><div><dt>Plataformas</dt><dd>{item.platforms.join(', ')}</dd></div></dl>
    <Link className="resource-card-link" href={item.href}>Consultar recurso <span aria-hidden="true">→</span></Link>
  </article>;
}
