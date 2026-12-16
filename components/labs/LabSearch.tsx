"use client";

/**
 * BitRaiz — Pesquisa e descoberta de laboratórios.
 *
 * Responsabilidade:
 * - Pesquisar por texto;
 * - Filtrar por categoria, dificuldade e duração;
 * - Apresentar percursos, destaques e resultados;
 * - Manter toda a interação no navegador, sem alterar os conteúdos.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { normalise } from "@/lib/search";
import { formatDate } from "@/lib/date";
import { usePersonal } from "@/components/personal/PersonalProvider";
import styles from "./LabSearch.module.css";

export type SearchableLab = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: "Iniciação" | "Intermédio" | "Avançado";
  estimatedTime: number;
  status: string;
  featured: boolean;
  tags: string[];
  prerequisitesCount: number;
  href: string;
  updatedAt: string;
};

type DurationFilter = "Todos" | "Até 30 min" | "31–60 min" | "Mais de 60 min";

const durationOptions: DurationFilter[] = [
  "Todos",
  "Até 30 min",
  "31–60 min",
  "Mais de 60 min",
];

const categoryTone: Record<string, string> = {
  Git: styles.git,
  "Git e GitHub": styles.git,
  Linux: styles.linux,
  Redes: styles.network,
};

function matchesDuration(lab: SearchableLab, duration: DurationFilter) {
  if (duration === "Até 30 min") return lab.estimatedTime <= 30;
  if (duration === "31–60 min")
    return lab.estimatedTime > 30 && lab.estimatedTime <= 60;
  if (duration === "Mais de 60 min") return lab.estimatedTime > 60;
  return true;
}

export default function LabSearch({ labs }: { labs: SearchableLab[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [difficulty, setDifficulty] = useState("Todas");
  const [duration, setDuration] = useState<DurationFilter>("Todos");
  const [difficultySource, setDifficultySource] = useState<"auto" | "manual">(
    "auto",
  );
  const { ready, state } = usePersonal();
  const effectiveDifficulty =
    difficultySource === "manual"
      ? difficulty
      : ready && state.preferences.level !== "todos"
        ? state.preferences.level
        : "Todas";

  const categories = useMemo(
    () =>
      [...new Set(labs.map((lab) => lab.category))].sort((a, b) =>
        a.localeCompare(b, "pt-PT"),
      ),
    [labs],
  );

  const filteredLabs = useMemo(() => {
    const term = normalise(query.trim());

    return labs.filter((lab) => {
      const haystack = normalise(
        [
          lab.title,
          lab.description,
          lab.category,
          lab.difficulty,
          ...lab.tags,
        ].join(" "),
      );

      return (
        (!term || haystack.includes(term)) &&
        (category === "Todas" || lab.category === category) &&
        (effectiveDifficulty === "Todas" ||
          lab.difficulty === effectiveDifficulty) &&
        matchesDuration(lab, duration)
      );
    });
  }, [labs, query, category, effectiveDifficulty, duration]);

  const featuredLab = useMemo(
    () => labs.find((lab) => lab.featured) ?? labs[0] ?? null,
    [labs],
  );

  const paths = useMemo(
    () =>
      categories.map((item) => ({
        category: item,
        labs: labs
          .filter((lab) => lab.category === item)
          .sort((a, b) => a.id.localeCompare(b.id, "pt-PT")),
      })),
    [categories, labs],
  );

  const hasFilters = Boolean(
    query ||
    category !== "Todas" ||
    effectiveDifficulty !== "Todas" ||
    duration !== "Todos",
  );

  function clearFilters() {
    setQuery("");
    setCategory("Todas");
    setDifficulty("Todas");
    setDifficultySource("manual");
    setDuration("Todos");
  }
  return (
    <>
      {featuredLab && !hasFilters && (
        <section
          className={`${styles.featured} ${categoryTone[featuredLab.category] ?? styles.defaultTone}`}
        >
          <div>
            <p className={styles.kicker}>Laboratório recomendado</p>
            <span className={styles.featuredMeta}>
              {featuredLab.category} · {featuredLab.difficulty} ·{" "}
              {featuredLab.estimatedTime} min
            </span>
            <h2>{featuredLab.title}</h2>
            <p>{featuredLab.description}</p>
            <Link href={featuredLab.href}>Começar laboratório →</Link>
          </div>
          <div className={styles.featuredTerminal} aria-hidden="true">
            <span>$ lab --start</span>
            <strong>{featuredLab.id}</strong>
            <small>ambiente guiado · validação incluída</small>
          </div>
        </section>
      )}

      <section
        className={styles.searchPanel}
        aria-labelledby="lab-search-title"
      >
        <div className={styles.searchIntro}>
          <div>
            <p className={styles.kicker}>Explorar os laboratórios</p>
            <h2 id="lab-search-title">Encontra a próxima experiência</h2>
          </div>
          <p>Pesquisa por tema, ferramenta, categoria ou competência.</p>
        </div>

        <label className={styles.searchField}>
          <span>Pesquisar laboratórios</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ex.: Git, permissões, DNS..."
          />
        </label>

        <div className={styles.filters}>
          <label>
            <span>Categoria</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option>Todas</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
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

          <label>
            <span>Duração</span>
            <select
              value={duration}
              onChange={(event) =>
                setDuration(event.target.value as DurationFilter)
              }
            >
              {durationOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <button type="button" onClick={clearFilters} disabled={!hasFilters}>
            Limpar filtros
          </button>
        </div>

        <p className={styles.resultStatus} role="status" aria-live="polite">
          {filteredLabs.length}{" "}
          {filteredLabs.length === 1
            ? "laboratório encontrado"
            : "laboratórios encontrados"}
          .
        </p>
      </section>

      {!hasFilters && paths.length > 0 && (
        <section className={styles.paths} aria-labelledby="paths-title">
          <header className={styles.sectionHeading}>
            <div>
              <p className={styles.kicker}>Percursos disponíveis</p>
              <h2 id="paths-title">Aprende por sequência</h2>
            </div>
            <p>Cada percurso começa pela base e avança gradualmente.</p>
          </header>

          <div className={styles.pathGrid}>
            {paths.map((path) => {
              const shortPath = path.labs.slice(0, 3);
              const totalSteps = shortPath.length * 3;
              const completedSteps = ready
                ? shortPath.reduce((total, lab) => {
                    const progress = state.labs.find(
                      (item) => item.slug === lab.slug,
                    );
                    return total + (progress?.steps.length ?? 0);
                  }, 0)
                : 0;
              const percent =
                totalSteps === 0
                  ? 0
                  : Math.round((completedSteps / totalSteps) * 100);

              return (
                <button
                  className={`${styles.pathCard} ${categoryTone[path.category] ?? styles.defaultTone}`}
                  type="button"
                  key={path.category}
                  onClick={() => setCategory(path.category)}
                >
                  <span>{path.category.slice(0, 1)}</span>
                  <div>
                    <small>Percurso curto</small>
                    <strong>{path.category}</strong>
                    <ol className={styles.pathSteps}>
                      {shortPath.map((lab, index) => (
                        <li key={lab.id}>
                          <span aria-hidden="true">{index + 1}</span>
                          {lab.title}
                        </li>
                      ))}
                    </ol>
                    <div
                      className={styles.pathProgress}
                      role="progressbar"
                      aria-label={`Progresso do percurso ${path.category}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percent}
                    >
                      <span style={{ width: `${percent}%` }} />
                    </div>
                    <p>{percent}% concluído</p>
                  </div>
                  <span className={styles.pathArrow} aria-hidden="true">
                    →
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className={styles.catalogue} aria-labelledby="catalogue-title">
        <header className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>
              {hasFilters ? "Pesquisa ativa" : "Catálogo prático"}
            </p>
            <h2 id="catalogue-title">
              {hasFilters ? "Resultados" : "Todos os laboratórios"}
            </h2>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters}>
              Mostrar tudo
            </button>
          )}
        </header>

        {filteredLabs.length > 0 ? (
          <div className={styles.grid}>
            {filteredLabs.map((lab, index) => {
              const progress = ready
                ? state.labs.find((item) => item.slug === lab.slug)
                : undefined;

              return (
                <article
                  className={`${styles.card} ${categoryTone[lab.category] ?? styles.defaultTone}`}
                  key={lab.id}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.cardNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className={styles.category}>{lab.category}</span>
                  </div>

                  <div className={styles.cardMeta}>
                    <span>{lab.difficulty}</span>
                    <span>{lab.estimatedTime} min</span>
                    {lab.prerequisitesCount > 0 && (
                      <span>
                        {lab.prerequisitesCount} pré-requisito
                        {lab.prerequisitesCount === 1 ? "" : "s"}
                      </span>
                    )}
                    {progress && progress.steps.length > 0 ? (
                      <span className={styles.progressPill}>
                        {progress.completedAt
                          ? "Concluído ✓"
                          : `${progress.steps.length}/3 passos`}
                      </span>
                    ) : null}
                  </div>

                  <h3>
                    <Link href={lab.href}>{lab.title}</Link>
                  </h3>
                  <p>{lab.description}</p>

                  <div className={styles.tags} aria-label="Etiquetas">
                    {lab.tags.slice(0, 3).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>

                  <footer className={styles.cardFooter}>
                    <time dateTime={lab.updatedAt}>
                      Atualizado {formatDate(lab.updatedAt)}
                    </time>
                    <Link href={lab.href}>Abrir →</Link>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <span aria-hidden="true">0</span>
            <h3>Nenhum laboratório corresponde aos filtros</h3>
            <p>
              Altera a pesquisa ou limpa os filtros para voltar ao catálogo
              completo.
            </p>
            <button type="button" onClick={clearFilters}>
              Limpar filtros
            </button>
          </div>
        )}
      </section>
    </>
  );
}
