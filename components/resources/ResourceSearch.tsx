"use client";
/** Pesquisa e filtragem local do catálogo de Recursos. */
import Link from "next/link";
import { normalise } from "@/lib/search";
import { useMemo, useState } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";
import styles from "./ResourceSearch.module.css";

export type SearchableResource = {
  title: string;
  description: string;
  category: string;
  license: string;
  platforms: string[];
  difficulty: "Iniciação" | "Intermédio" | "Avançado";
  tags: string[];
  featured: boolean;
  updatedAt: string;
  href: string;
};

export default function ResourceSearch({
  resources,
}: {
  resources: SearchableResource[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [platform, setPlatform] = useState("Todas");
  const [license, setLicense] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const [difficultySource, setDifficultySource] = useState<"auto" | "manual">(
    "auto",
  );
  const { ready, state, isFavourite } = usePersonal();

  const effectiveDifficulty =
    difficultySource === "manual"
      ? difficulty
      : ready && state.preferences.level !== "todos"
        ? state.preferences.level
        : "Todas";

  const categories = useMemo(
    () =>
      [...new Set(resources.map((i) => i.category))].sort((a, b) =>
        a.localeCompare(b, "pt-PT"),
      ),
    [resources],
  );

  const platforms = useMemo(
    () =>
      [...new Set(resources.flatMap((i) => i.platforms))].sort((a, b) =>
        a.localeCompare(b, "pt-PT"),
      ),
    [resources],
  );

  const licenses = useMemo(
    () =>
      [...new Set(resources.map((i) => i.license).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, "pt-PT"),
      ),
    [resources],
  );

  const featured = useMemo(
    () => resources.filter((i) => i.featured).slice(0, 6),
    [resources],
  );

  const filtered = useMemo(() => {
    const term = normalise(query.trim());
    return resources.filter(
      (i) =>
        (!term ||
          normalise(
            [
              i.title,
              i.description,
              i.category,
              i.license,
              ...i.platforms,
              ...i.tags,
            ].join(" "),
          ).includes(term)) &&
        (category === "Todas" || i.category === category) &&
        (effectiveDifficulty === "Todas" ||
          i.difficulty === effectiveDifficulty) &&
        (platform === "Todas" || i.platforms.includes(platform)) &&
        (license === "Todas" || i.license === license),
    );
  }, [resources, query, category, effectiveDifficulty, platform, license]);

  const clear = () => {
    setQuery("");
    setCategory("Todas");
    setPlatform("Todas");
    setLicense("Todas");
    setDifficulty("Todas");
    setDifficultySource("manual");
  };

  const active = Boolean(
    query ||
    category !== "Todas" ||
    platform !== "Todas" ||
    license !== "Todas" ||
    effectiveDifficulty !== "Todas",
  );

  const checkSaved = (href: string) =>
    ready && isFavourite("recurso", href.replace(/^\/recursos\//, ""));

  return (
    <>
      <section
        className={styles.searchPanel}
        aria-labelledby="resource-search-title"
      >
        <div>
          <p className="eyebrow">Arquivo — Recursos</p>
          <h2 id="resource-search-title">Encontra a ferramenta certa</h2>
          <p>Pesquisa por nome, finalidade, sistema, licença ou etiqueta.</p>
        </div>
        <label className={styles.searchField}>
          <span>Pesquisar recursos</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex.: redes, Linux, editor..."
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
            <span>Plataforma</span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
            >
              <option>Todas</option>
              {platforms.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Licença</span>
            <select
              value={license}
              onChange={(e) => setLicense(e.target.value)}
            >
              <option>Todas</option>
              {licenses.map((i) => (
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
          {filtered.length === 1
            ? "recurso encontrado"
            : "recursos encontrados"}
          .
        </p>
      </section>

      <section className={styles.stats} aria-label="Estatísticas">
        <div>
          <strong>{resources.length}</strong>
          <span>Recursos</span>
        </div>
        <div>
          <strong>{categories.length}</strong>
          <span>Categorias</span>
        </div>
        <div>
          <strong>{platforms.length}</strong>
          <span>Plataformas</span>
        </div>
      </section>

      {!active && featured.length > 0 && (
        <ResourceSection
          title="Recursos destacados"
          eyebrow="Seleção inicial"
          items={featured}
          isSaved={checkSaved}
        />
      )}

      <section className={styles.section} aria-labelledby="all-resources">
        <div className={styles.heading}>
          <div>
            <p className="eyebrow">Catálogo</p>
            <h2 id="all-resources">
              {active ? "Resultados" : "Todos os recursos"}
            </h2>
          </div>
          {active && (
            <button className={styles.textButton} type="button" onClick={clear}>
              Mostrar tudo
            </button>
          )}
        </div>
        {filtered.length ? (
          <div className={styles.grid}>
            {filtered.map((i) => (
              <ResourceCard item={i} saved={checkSaved(i.href)} key={i.href} />
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <span aria-hidden="true">?</span>
            <h3>Nenhum recurso encontrado</h3>
            <p>Experimenta outras palavras ou limpa os filtros.</p>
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

function ResourceSection({
  title,
  eyebrow,
  items,
  isSaved,
}: {
  title: string;
  eyebrow: string;
  items: SearchableResource[];
  isSaved: (href: string) => boolean;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
      </div>
      <div className={styles.grid}>
        {items.map((i) => (
          <ResourceCard item={i} saved={isSaved(i.href)} key={i.href} />
        ))}
      </div>
    </section>
  );
}

function ResourceCard({
  item,
  saved,
}: {
  item: SearchableResource;
  saved: boolean;
}) {
  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.symbol} aria-hidden="true">
          {item.title.slice(0, 1)}
        </span>
        <div>
          <div className={styles.cardMetaTop}>
            <span className={styles.category}>{item.category}</span>
            {saved ? (
              <span className={styles.savedBadge}>★ Guardado</span>
            ) : null}
          </div>
          <h3>
            <Link href={item.href}>{item.title}</Link>
          </h3>
        </div>
      </div>
      <p>{item.description}</p>
      <dl className={styles.facts}>
        <div>
          <dt>Licença</dt>
          <dd>{item.license}</dd>
        </div>
        <div>
          <dt>Plataformas</dt>
          <dd>{item.platforms.join(", ")}</dd>
        </div>
      </dl>
      <Link className={styles.cardLink} href={item.href}>
        Consultar recurso →
      </Link>
    </article>
  );
}
