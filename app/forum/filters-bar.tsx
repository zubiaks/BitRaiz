"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FORUM_ESTADOS, FORUM_SORTS } from "@/lib/forum/filters";
import styles from "@/components/forum/Forum.module.css";

type ForumFiltersBarProps = {
  filters: {
    q: string;
    author: string;
    nodeId: string;
    tag: string;
    estado: string;
    sort: string;
    limit: string;
    offset: string;
    bookmarked: string;
  };
  activeCategory: string | undefined;
  total: number;
  hasMore: boolean;
};

export function ForumFiltersBar({
  filters,
  activeCategory,
  total,
  hasMore,
}: ForumFiltersBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParam = (key: string, value: string | null) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    router.replace(`${pathname}?${sp.toString()}`);
  };

  const clearFilters = () => {
    router.replace(pathname);
  };

  const categoriaLabel = (cat: string) => {
    switch (cat) {
      case "redes":
        return "Redes & TCP/IP";
      case "linux":
        return "Linux & CLI";
      case "git":
        return "Git";
      case "laboratorios":
        return "Laboratórios";
      case "duvidas":
        return "Dúvidas de Aula";
      default:
        return cat;
    }
  };

  const estadoLabel = (estado: string) =>
    estado.charAt(0).toUpperCase() + estado.slice(1);

  const sortLabel = (sort: string) => {
    switch (sort) {
      case "recentes":
        return "Recentes";
      case "mais_respostas":
        return "Mais respostas";
      case "sem_resposta":
        return "Sem resposta";
      default:
        return sort;
    }
  };

  const hasActiveFilters =
    filters.q ||
    filters.author ||
    filters.tag ||
    filters.estado ||
    filters.sort !== "recentes" ||
    filters.bookmarked === "1";

  return (
    <div className={styles.toolbar}>
      <nav className={styles.filters} aria-label="Filtrar tópicos">
        <button
          onClick={() => setParam("q", filters.q || null)}
          className={`${styles.filterLink} ${!filters.q ? styles.filterActive : ""}`}
        >
          Pesquisar
        </button>
        <input
          value={filters.q}
          onChange={(e) => setParam("q", e.target.value)}
          placeholder="Pesquisar tópicos…"
          className={styles.input}
        />
        <button
          onClick={() => setParam("author", filters.author || null)}
          className={`${styles.filterLink} ${!filters.author ? styles.filterActive : ""}`}
        >
          Autor
        </button>
        <input
          value={filters.author}
          onChange={(e) => setParam("author", e.target.value)}
          placeholder="Filtrar por autor…"
          className={styles.input}
        />
        {["redes", "linux", "git", "laboratorios", "duvidas"].map((cat) => (
          <button
            key={cat}
            onClick={() =>
              setParam("categoria", activeCategory === cat ? null : cat)
            }
            className={`${styles.filterLink} ${activeCategory === cat ? styles.filterActive : ""}`}
          >
            {categoriaLabel(cat)}
          </button>
        ))}
        <button
          onClick={() =>
            setParam("abertos", filters.estado === "aberto" ? null : "1")
          }
          className={`${styles.filterLink} ${filters.estado === "aberto" ? styles.filterActive : ""}`}
        >
          Apenas abertos
        </button>

        <button
          onClick={() =>
            setParam("bookmarked", filters.bookmarked === "1" ? null : "1")
          }
          className={`${styles.filterLink} ${filters.bookmarked === "1" ? styles.filterActive : ""}`}
        >
          Apenas guardados
        </button>

        <label className={styles.filterLabel}>Estado</label>
        <select
          value={filters.estado || "todos"}
          onChange={(e) =>
            setParam(
              "estado",
              e.target.value === "todos" ? null : e.target.value,
            )
          }
          className={styles.input}
        >
          <option value="todos">Todos</option>
          {FORUM_ESTADOS.map((estado) => (
            <option key={estado} value={estado}>
              {estadoLabel(estado)}
            </option>
          ))}
        </select>

        <label className={styles.filterLabel}>Ordenar por</label>
        <select
          value={filters.sort}
          onChange={(e) => setParam("sort", e.target.value)}
          className={styles.input}
        >
          {FORUM_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {sortLabel(sort)}
            </option>
          ))}
        </select>

        <div className={styles.resultsInfo}>
          {total} tópico{total !== 1 ? "s" : ""}{" "}
          {hasMore ? "(mais resultados disponíveis)" : ""}
        </div>

        {hasActiveFilters ? (
          <button onClick={clearFilters} className={styles.btn}>
            Limpar filtros
          </button>
        ) : null}
      </nav>
    </div>
  );
}
