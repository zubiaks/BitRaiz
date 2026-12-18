"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  groupSearchResults,
  searchItems,
  tokeniseQuery,
  type SearchableItem,
  type SearchKind,
} from "@/lib/search";
import styles from "./GlobalSearch.module.css";

type Props = {
  items: readonly SearchableItem[];
  initialQuery?: string;
};

const KIND_META: Record<
  SearchKind,
  { label: string; description: string; toneClass: string }
> = {
  wiki: {
    label: "Wiki",
    description: "Artigos, guias de referência e conceitos base",
    toneClass: styles.toneWiki,
  },
  resource: {
    label: "Recursos",
    description: "Ferramentas, referências e materiais de apoio",
    toneClass: styles.toneResource,
  },
  lab: {
    label: "Laboratórios",
    description: "Exercícios práticos passo a passo",
    toneClass: styles.toneLab,
  },
  project: {
    label: "Projetos",
    description: "Construções e sistemas da comunidade",
    toneClass: styles.toneProject,
  },
  contribution: {
    label: "Contribuições",
    description: "Partilhas, notas e propostas publicadas",
    toneClass: styles.toneContribution,
  },
  forum: {
    label: "Fórum",
    description: "Tópicos, dúvidas e discussões da comunidade",
    toneClass: styles.toneForum,
  },
};

const KIND_ORDER: SearchKind[] = [
  "wiki",
  "resource",
  "lab",
  "project",
  "contribution",
  "forum",
];

const SUGGESTED_QUERIES = ["linux permissoes", "dns", "git", "rede"];

export default function GlobalSearch({ items, initialQuery = "" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const paramQuery = searchParams.get("q") ?? initialQuery;
  const [query, setQuery] = useState(paramQuery);

  const terms = useMemo(() => tokeniseQuery(query), [query]);
  const results = useMemo(() => searchItems(items, query), [items, query]);
  const grouped = useMemo(() => groupSearchResults(results), [results]);

  const activeKinds = KIND_ORDER.filter(
    (kind) => (grouped[kind]?.length ?? 0) > 0,
  );

  function updateQueryParam(nextValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = nextValue.trim();

    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateQueryParam(query);
  }

  function handleClear() {
    setQuery("");
    updateQueryParam("");
    inputRef.current?.focus();
  }

  function handleSuggestion(term: string) {
    setQuery(term);
    updateQueryParam(term);
    inputRef.current?.focus();
  }

  return (
    <div className={styles.wrapper}>
      <form className={styles.searchBox} role="search" onSubmit={handleSubmit}>
        <div className={styles.inputRow}>
          <label className={styles.srOnly} htmlFor="pesquisa-global-input">
            Pesquisar na BitRaiz
          </label>
          <input
            ref={inputRef}
            id="pesquisa-global-input"
            className={styles.input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar na wiki, recursos, laboratórios, projetos ou fórum..."
            autoComplete="off"
          />
          <button type="submit" className="actionPrimary">
            Pesquisar
          </button>
          {query ? (
            <button
              type="button"
              className="actionSecondary"
              onClick={handleClear}
            >
              Limpar
            </button>
          ) : null}
        </div>

        <div className={styles.suggestions} aria-label="Sugestões rápidas">
          <span className={styles.suggestionsLabel}>Sugestões:</span>
          {SUGGESTED_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              className={styles.suggestionBtn}
              onClick={() => handleSuggestion(sample)}
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      <div className={styles.metaBar}>
        <p className={styles.status} aria-live="polite">
          {terms.length === 0
            ? `A mostrar ${results.length} ${results.length === 1 ? "item indexado" : "itens indexados"} em ${activeKinds.length} ${activeKinds.length === 1 ? "secção" : "secções"}.`
            : `${results.length} ${results.length === 1 ? "resultado" : "resultados"} para "${query.trim()}" (${terms.length} ${terms.length === 1 ? "termo" : "termos"}).`}
        </p>
      </div>

      {results.length === 0 ? (
        <div className={styles.empty} role="status">
          <h2 className={styles.emptyTitle}>Nenhum resultado encontrado</h2>
          <p className={styles.emptyText}>
            Não encontrámos correspondências para{" "}
            <strong>{query.trim()}</strong>. Tenta usar palavras mais gerais,
            escrever sem acentos ou limpar a pesquisa para ver o catálogo
            disponível.
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className="actionSecondary"
              onClick={handleClear}
            >
              Repor pesquisa
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.groups}>
          {activeKinds.map((kind) => {
            const list = grouped[kind] ?? [];
            const meta = KIND_META[kind];

            return (
              <section
                key={kind}
                className={`${styles.group} ${meta.toneClass}`}
                aria-labelledby={`grupo-${kind}`}
              >
                <header className={styles.groupHeader}>
                  <div>
                    <h2 id={`grupo-${kind}`} className={styles.groupTitle}>
                      <span className={styles.groupDot} aria-hidden="true" />
                      <span>{meta.label}</span>
                    </h2>
                    <p className={styles.groupDescription}>
                      {meta.description}
                    </p>
                  </div>
                  <span className={styles.groupCount}>
                    {list.length} {list.length === 1 ? "item" : "itens"}
                  </span>
                </header>

                <ul className={styles.list}>
                  {list.map((item) => (
                    <li key={item.id} className={styles.card}>
                      <div className={styles.cardTop}>
                        <Link className={styles.link} href={item.href}>
                          <strong className={styles.cardTitle}>
                            {item.title}
                          </strong>
                        </Link>
                        {item.meta ? (
                          <span className={styles.cardMeta}>{item.meta}</span>
                        ) : null}
                      </div>

                      <p className={styles.summary}>{item.summary}</p>

                      {item.tags && item.tags.length > 0 ? (
                        <ul className={styles.tags} aria-label="Etiquetas">
                          {item.tags.map((tag) => (
                            <li key={tag} className={styles.tag}>
                              {tag}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
