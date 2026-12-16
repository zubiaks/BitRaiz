"use client";

/**
 * BitRaiz — lista filtrável e pesquisável de contribuições aceites no Mural.
 *
 * Recebe as entradas já carregadas pelo Server Component (preservando SSR, ISR e SEO)
 * e permite filtrar por tipo e pesquisar no cliente, sincronizando o filtro ativo
 * com `?tipo=` no URL via `useSyncExternalStore`.
 */

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { formatDateLong } from "@/lib/date";
import { typeLabel } from "@/lib/contributions";
import type { ContributionType } from "@/lib/contributions";
import type { getAcceptedContributions } from "@/lib/community";
import styles from "./MuralPage.module.css";

type AcceptedEntry = Awaited<
  ReturnType<typeof getAcceptedContributions>
>[number];

type TypeStat = {
  type: ContributionType;
  label: string;
  count: number;
};

type Props = {
  entries: AcceptedEntry[];
  statsByType: TypeStat[];
};

const URL_CHANGE_EVENT = "bitraiz:mural-url-change";

function subscribeToUrl(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  window.addEventListener(URL_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(URL_CHANGE_EVENT, callback);
  };
}

function getTipoParamSnapshot(): string | null {
  return new URLSearchParams(window.location.search).get("tipo");
}

function getServerTipoSnapshot(): string | null {
  return null;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export default function MuralFilterList({ entries, statsByType }: Props) {
  const [query, setQuery] = useState("");

  const rawTipoParam = useSyncExternalStore(
    subscribeToUrl,
    getTipoParamSnapshot,
    getServerTipoSnapshot,
  );

  const activeTypes = useMemo(
    () => statsByType.filter((item) => item.count > 0),
    [statsByType],
  );

  const selectedType: ContributionType | "all" = useMemo(() => {
    if (
      rawTipoParam &&
      activeTypes.some((item) => item.type === rawTipoParam)
    ) {
      return rawTipoParam as ContributionType;
    }
    return "all";
  }, [rawTipoParam, activeTypes]);

  function handleSelectType(nextType: ContributionType | "all") {
    const url = new URL(window.location.href);
    if (nextType === "all") {
      url.searchParams.delete("tipo");
    } else {
      url.searchParams.set("tipo", nextType);
    }
    window.history.replaceState(null, "", url.toString());
    window.dispatchEvent(new Event(URL_CHANGE_EVENT));
  }

  const filteredEntries = useMemo(() => {
    const normalizedQuery = normalizeText(query);

    return entries.filter((entry) => {
      if (selectedType !== "all" && entry.type !== selectedType) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = normalizeText(
        `${entry.title} ${entry.body} ${entry.author} ${entry.target ?? ""}`,
      );
      return haystack.includes(normalizedQuery);
    });
  }, [entries, selectedType, query]);

  const hasActiveFilters = selectedType !== "all" || query.trim().length > 0;

  return (
    <>
      {activeTypes.length > 1 ? (
        <div
          className={styles.filters}
          role="group"
          aria-label="Filtrar contribuições por tipo"
        >
          <button
            type="button"
            className={styles.filterBtn}
            aria-pressed={selectedType === "all"}
            onClick={() => handleSelectType("all")}
          >
            <strong>{entries.length}</strong> todas
          </button>

          {activeTypes.map((item) => (
            <button
              key={item.type}
              type="button"
              className={styles.filterBtn}
              aria-pressed={selectedType === item.type}
              onClick={() => handleSelectType(item.type)}
            >
              <strong>{item.count}</strong> {item.label.toLowerCase()}
            </button>
          ))}
        </div>
      ) : activeTypes.length === 1 ? (
        <ul className={styles.filtersStatic} aria-label="Distribuição por tipo">
          {activeTypes.map((item) => (
            <li key={item.type}>
              <strong>{item.count}</strong> {item.label.toLowerCase()}
            </li>
          ))}
        </ul>
      ) : null}

      {entries.length >= 4 ? (
        <div className={styles.searchBar}>
          <input
            id="mural-search"
            type="search"
            aria-label="Pesquisar contribuições aceites"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar por tema, autor ou página (ex: /wiki/git)…"
            className={styles.searchInput}
          />
          {hasActiveFilters ? (
            <span className={styles.resultCount} aria-live="polite">
              {filteredEntries.length}{" "}
              {filteredEntries.length === 1 ? "resultado" : "resultados"}
            </span>
          ) : null}
        </div>
      ) : null}

      {filteredEntries.length === 0 ? (
        <div className={styles.noResults} role="status">
          <p>Nenhuma contribuição aceite corresponde aos filtros atuais.</p>
          <button
            type="button"
            className={styles.resetBtn}
            onClick={() => {
              setQuery("");
              handleSelectType("all");
            }}
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <ol className={styles.list}>
          {filteredEntries.map((entry) => {
            const isInternalPath = entry.target?.startsWith("/");

            return (
              <li key={entry.id} className={styles.item}>
                <article>
                  <p className={styles.type}>{typeLabel(entry.type)}</p>
                  <h2>{entry.title}</h2>
                  <p className={styles.body}>{entry.body}</p>
                  <footer className={styles.meta}>
                    <span>{entry.author}</span>
                    <time dateTime={entry.createdAt}>
                      {formatDateLong(entry.createdAt)}
                    </time>
                    {entry.target ? (
                      isInternalPath ? (
                        <Link href={entry.target} className={styles.targetLink}>
                          {entry.target}
                        </Link>
                      ) : (
                        <span className={styles.target}>{entry.target}</span>
                      )
                    ) : null}
                  </footer>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
