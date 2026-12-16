"use client";

/**
 * BitRaiz — lista filtrável de contribuições aceites no Mural.
 *
 * Recebe as entradas já carregadas pelo Server Component (preservando SSR e SEO)
 * e permite filtrar por tipo de contribuição no cliente sem roundtrips.
 */

import { useState } from "react";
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

export default function MuralFilterList({ entries, statsByType }: Props) {
  const [selectedType, setSelectedType] = useState<ContributionType | "all">(
    "all",
  );

  const activeTypes = statsByType.filter((item) => item.count > 0);
  const filteredEntries =
    selectedType === "all"
      ? entries
      : entries.filter((entry) => entry.type === selectedType);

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
            onClick={() => setSelectedType("all")}
          >
            <strong>{entries.length}</strong> todas
          </button>

          {activeTypes.map((item) => (
            <button
              key={item.type}
              type="button"
              className={styles.filterBtn}
              aria-pressed={selectedType === item.type}
              onClick={() => setSelectedType(item.type)}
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
    </>
  );
}
