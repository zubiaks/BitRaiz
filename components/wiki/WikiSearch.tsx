"use client";
/** Pesquisa, descoberta e filtros do Núcleo — Wiki. */
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { normalise } from "@/lib/search";
import { formatDate } from "@/lib/date";
import { isArticleRead } from "@/lib/personal/types";
import { usePersonal } from "@/components/personal/PersonalProvider";
import styles from "./WikiSearch.module.css";

export type WikiSearchArticle = {
  title: string;
  description: string;
  category: string;
  difficulty: "Iniciação" | "Intermédio" | "Avançado";
  tags: string[];
  updatedAt: string;
  href: string;
};

function subscribeNoop(): () => void {
  return () => {};
}

function getInitialQuerySnapshot(): string {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

function getServerQuerySnapshot(): string {
  return "";
}

export default function WikiSearch({
  articles,
}: {
  articles: WikiSearchArticle[];
}) {
  const initialQuery = useSyncExternalStore(
    subscribeNoop,
    getInitialQuerySnapshot,
    getServerQuerySnapshot,
  );
  const [customQuery, setCustomQuery] = useState<string | null>(null);
  const [category, setCategory] = useState("Todas");
  const [tag, setTag] = useState("");
  const [difficulty, setDifficulty] = useState("Todas");
  const [difficultySource, setDifficultySource] = useState<"auto" | "manual">(
    "auto",
  );
  const { ready, state } = usePersonal();

  const query = customQuery ?? initialQuery;

  const effectiveDifficulty =
    difficultySource === "manual"
      ? difficulty
      : ready && state.preferences.level !== "todos"
        ? state.preferences.level
        : "Todas";

  const categories = useMemo(
    () =>
      [...new Set(articles.map((a) => a.category))].sort((a, b) =>
        a.localeCompare(b, "pt-PT"),
      ),
    [articles],
  );

  const tagCounts = useMemo(() => {
    const m = new Map<string, number>();
    articles.forEach((a) =>
      a.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)),
    );
    return [...m.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-PT"),
    );
  }, [articles]);

  const filtered = useMemo(() => {
    const term = normalise(query.trim());
    return articles.filter(
      (a) =>
        (!term ||
          normalise(
            [a.title, a.description, a.category, ...a.tags].join(" "),
          ).includes(term)) &&
        (category === "Todas" || a.category === category) &&
        (effectiveDifficulty === "Todas" ||
          a.difficulty === effectiveDifficulty) &&
        (!tag || a.tags.includes(tag)),
    );
  }, [articles, query, category, effectiveDifficulty, tag]);

  const recent = useMemo(
    () =>
      [...articles]
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
        .slice(0, 4),
    [articles],
  );

  const clear = () => {
    setCustomQuery("");
    setCategory("Todas");
    setTag("");
    setDifficulty("Todas");
    setDifficultySource("manual");
  };

  const active = Boolean(
    query || category !== "Todas" || tag || effectiveDifficulty !== "Todas",
  );

  const isRead = (href: string) => {
    if (!ready) return false;
    const slug = href.replace(/^\/wiki\//, "");
    return isArticleRead(state.articles.find((entry) => entry.slug === slug));
  };
  return (
    <>
      <section
        className={styles.searchPanel}
        aria-labelledby="wiki-search-title"
      >
        <div>
          <p className="eyebrow">Pesquisa no Núcleo</p>
          <h2 id="wiki-search-title">O que queres descobrir?</h2>
          <p>Pesquisa por título, descrição, categoria ou etiqueta.</p>
        </div>
        <label className={styles.searchField}>
          <span>Pesquisar artigos</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder="Ex.: Git, redes, TCP/IP..."
          />
        </label>
        <div className={styles.filters}>
          <label>
            <span>Categoria</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Todas</option>
              {categories.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Dificuldade</span>
            <select
              value={effectiveDifficulty}
              onChange={(event) => {
                setDifficulty(event.target.value);
                setDifficultySource("manual");
              }}
            >
              <option>Todas</option>
              <option>Iniciação</option>
              <option>Intermédio</option>
              <option>Avançado</option>
            </select>
          </label>
          <button
            className={styles.clearButton}
            type="button"
            onClick={clear}
            disabled={!active}
          >
            Limpar filtros
          </button>
        </div>
        <p className={styles.status} role="status" aria-live="polite">
          {filtered.length}{" "}
          {filtered.length === 1 ? "artigo encontrado" : "artigos encontrados"}
          {tag ? ` com a etiqueta “${tag}”` : ""}.
        </p>
      </section>

      <section className={styles.stats} aria-label="Estatísticas">
        <div>
          <strong>{articles.length}</strong>
          <span>Artigos</span>
        </div>
        <div>
          <strong>{categories.length}</strong>
          <span>Categorias</span>
        </div>
        <div>
          <strong>{tagCounts.length}</strong>
          <span>Etiquetas</span>
        </div>
      </section>

      {!active && (
        <>
          <section className={styles.section}>
            <Heading eyebrow="Explorar" title="Categorias destacadas" />
            <div className={styles.categoryGrid}>
              {categories.map((i) => {
                const count = articles.filter((a) => a.category === i).length;
                return (
                  <button
                    className={styles.categoryCard}
                    key={i}
                    type="button"
                    onClick={() => setCategory(i)}
                  >
                    <span className={styles.symbol} aria-hidden="true">
                      {i.slice(0, 1)}
                    </span>
                    <span>
                      <strong>{i}</strong>
                      <small>
                        {count} {count === 1 ? "artigo" : "artigos"}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.section}>
            <Heading eyebrow="Atualizações" title="Artigos recentes" />
            <div className={styles.recent}>
              {recent.map((a) => (
                <article key={a.href}>
                  <div>
                    <span>{a.category}</span>
                    <time dateTime={a.updatedAt}>
                      {formatDate(a.updatedAt)}
                    </time>
                  </div>
                  <h3>
                    <Link href={a.href}>{a.title}</Link>
                  </h3>
                  <p>{a.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <Heading eyebrow="Atalhos" title="Etiquetas populares" />
            <div className={styles.tags}>
              {tagCounts.map(([t, c]) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setTag(t)}
                  aria-pressed={tag === t}
                >
                  {t} <span>{c}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      <section className={styles.section}>
        <div className={styles.heading}>
          <Heading
            eyebrow="Biblioteca"
            title={active ? "Resultados" : "Todos os artigos"}
          />
          {active && (
            <button className={styles.textButton} type="button" onClick={clear}>
              Mostrar tudo
            </button>
          )}
        </div>
        {filtered.length ? (
          <div className={styles.grid}>
            {filtered.map((a) => (
              <article className={styles.card} key={a.href}>
                <div className={styles.meta}>
                  <span>{a.difficulty}</span>
                  <span>{a.category}</span>
                  {isRead(a.href) ? (
                    <span className={styles.readBadge}>✓ Lido</span>
                  ) : null}
                </div>
                <h3>
                  <Link href={a.href}>{a.title}</Link>
                </h3>
                <p>{a.description}</p>
                <div className={styles.cardTags}>
                  {a.tags.map((t) => (
                    <button type="button" key={t} onClick={() => setTag(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <Link className={styles.cardLink} href={a.href}>
                  Abrir guia →
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <span aria-hidden="true">?</span>
            <h3>Nenhum sinal encontrado</h3>
            <p>Experimenta outro termo ou limpa os filtros.</p>
            <button
              className={styles.clearButton}
              type="button"
              onClick={clear}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function Heading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
    </div>
  );
}
