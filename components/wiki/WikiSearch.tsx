'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export type WikiSearchArticle = {
  title: string;
  description: string;
  category: string;
  difficulty: 'Iniciação' | 'Intermédio' | 'Avançado';
  tags: string[];
  updatedAt: string;
  href: string;
};

type Props = {
  articles: WikiSearchArticle[];
};

function normalise(value: string) {
  return value
    .toLocaleLowerCase('pt-PT')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function categoryId(value: string) {
  return normalise(value).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function WikiSearch({ articles }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [tag, setTag] = useState('');

  const categories = useMemo(
    () => [...new Set(articles.map((article) => article.category))].sort((a, b) => a.localeCompare(b, 'pt-PT')),
    [articles],
  );

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const article of articles) {
      for (const articleTag of article.tags) {
        counts.set(articleTag, (counts.get(articleTag) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-PT'));
  }, [articles]);

  const filtered = useMemo(() => {
    const term = normalise(query.trim());
    return articles.filter((article) => {
      const searchable = normalise([
        article.title,
        article.description,
        article.category,
        ...article.tags,
      ].join(' '));

      return (!term || searchable.includes(term))
        && (category === 'Todas' || article.category === category)
        && (!tag || article.tags.includes(tag));
    });
  }, [articles, category, query, tag]);

  const recent = useMemo(
    () => [...articles]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 4),
    [articles],
  );

  const clearFilters = () => {
    setQuery('');
    setCategory('Todas');
    setTag('');
  };

  return (
    <>
      <section className="wiki-search-panel" aria-labelledby="wiki-search-title">
        <div>
          <p className="eyebrow">Pesquisa no Núcleo</p>
          <h2 id="wiki-search-title">O que queres descobrir?</h2>
          <p>Pesquisa por título, descrição, categoria ou etiqueta.</p>
        </div>

        <label className="wiki-search-field">
          <span>Pesquisar artigos</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ex.: Git, redes, TCP/IP..."
            autoComplete="off"
          />
        </label>

        <div className="wiki-filter-row">
          <label>
            <span>Categoria</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option>Todas</option>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>

          <button className="wiki-clear-button" type="button" onClick={clearFilters} disabled={!query && category === 'Todas' && !tag}>
            Limpar filtros
          </button>
        </div>

        <p className="wiki-result-status" role="status" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'artigo encontrado' : 'artigos encontrados'}
          {tag ? ` com a etiqueta “${tag}”` : ''}.
        </p>
      </section>

      <section className="wiki-stats" aria-label="Estatísticas da Wiki">
        <div><strong>{articles.length}</strong><span>Artigos</span></div>
        <div><strong>{categories.length}</strong><span>Categorias</span></div>
        <div><strong>{tagCounts.length}</strong><span>Etiquetas</span></div>
      </section>

      {!query && category === 'Todas' && !tag && (
        <>
          <section className="wiki-portal-section" aria-labelledby="categories-title">
            <div className="wiki-section-heading">
              <div><p className="eyebrow">Explorar</p><h2 id="categories-title">Categorias destacadas</h2></div>
            </div>
            <div className="wiki-category-grid">
              {categories.map((item) => {
                const count = articles.filter((article) => article.category === item).length;
                return (
                  <button type="button" className="wiki-category-card" key={item} onClick={() => setCategory(item)}>
                    <span className="wiki-category-symbol" aria-hidden="true">{item.slice(0, 1)}</span>
                    <span><strong>{item}</strong><small>{count} {count === 1 ? 'artigo' : 'artigos'}</small></span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="wiki-portal-section" aria-labelledby="recent-title">
            <div className="wiki-section-heading"><div><p className="eyebrow">Atualizações</p><h2 id="recent-title">Artigos recentes</h2></div></div>
            <div className="wiki-recent-list">
              {recent.map((article) => (
                <article key={article.href}>
                  <div><span>{article.category}</span><time dateTime={article.updatedAt}>{new Intl.DateTimeFormat('pt-PT').format(new Date(article.updatedAt))}</time></div>
                  <h3><Link href={article.href}>{article.title}</Link></h3>
                  <p>{article.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="wiki-portal-section" aria-labelledby="tags-title">
            <div className="wiki-section-heading"><div><p className="eyebrow">Atalhos</p><h2 id="tags-title">Etiquetas populares</h2></div></div>
            <div className="wiki-tag-cloud">
              {tagCounts.map(([item, count]) => (
                <button type="button" key={item} onClick={() => setTag(item)} aria-pressed={tag === item}>
                  {item} <span>{count}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="wiki-portal-section" aria-labelledby="all-articles-title">
        <div className="wiki-section-heading">
          <div><p className="eyebrow">Biblioteca</p><h2 id="all-articles-title">{query || category !== 'Todas' || tag ? 'Resultados' : 'Todos os artigos'}</h2></div>
          {(query || category !== 'Todas' || tag) && <button className="wiki-text-button" type="button" onClick={clearFilters}>Mostrar tudo</button>}
        </div>

        {filtered.length > 0 ? (
          <div className="wiki-grid">
            {filtered.map((article) => (
              <article className="wiki-card" key={article.href}>
                <div className="wiki-card-meta"><span>{article.difficulty}</span><span>{article.category}</span></div>
                <h3><Link href={article.href}>{article.title}</Link></h3>
                <p>{article.description}</p>
                <div className="wiki-card-tags" aria-label="Etiquetas">
                  {article.tags.map((articleTag) => (
                    <button type="button" key={articleTag} onClick={() => setTag(articleTag)}>{articleTag}</button>
                  ))}
                </div>
                <Link className="wiki-card-link" href={article.href}>Abrir guia <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="wiki-empty-state">
            <p className="wiki-empty-symbol" aria-hidden="true">?</p>
            <h3>Nenhum sinal encontrado</h3>
            <p>Experimenta outro termo ou limpa os filtros atuais.</p>
            <button type="button" className="wiki-clear-button" onClick={clearFilters}>Limpar filtros</button>
          </div>
        )}
      </section>
    </>
  );
}
