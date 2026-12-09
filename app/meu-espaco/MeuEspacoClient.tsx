"use client";

/**
 * Camada Zero
 *
 * Responsabilidade:
 * Página «O meu espaço»: o que este leitor guardou, viu e prefere.
 *
 * Não há contas. Tudo vive no browser. A página diz isso de forma clara e dá
 * ao leitor o controlo dos seus dados: exportar e apagar.
 */

import Link from "next/link";
import { usePersonal } from "@/components/personal/PersonalProvider";
import { clearState, exportState } from "@/lib/personal/store";
import type { PersonalKind, SavedItem } from "@/lib/personal/types";
import styles from "./MeuEspaco.module.css";

const KIND_LABEL: Record<PersonalKind, string> = {
  recurso: "Recurso",
  artigo: "Artigo",
  laboratorio: "Laboratório",
  projeto: "Projeto",
};

const KIND_HREF: Record<PersonalKind, string> = {
  recurso: "/recursos",
  artigo: "/wiki",
  laboratorio: "/laboratorios",
  projeto: "/projetos",
};

function hrefFor(item: SavedItem): string {
  return `${KIND_HREF[item.kind]}/${item.slug}`;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function MeuEspacoClient() {
  const { state, ready, toggleFavourite, setPreferences } = usePersonal();

  if (!ready) {
    return (
      <p className={styles.loading} role="status">
        A carregar o teu espaço…
      </p>
    );
  }

  const { favourites, history, labs, preferences } = state;
  const empty = favourites.length === 0 && history.length === 0;

  function handleExport() {
    const blob = new Blob([exportState(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "camada-zero-meu-espaco.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleClear() {
    const confirmed = window.confirm(
      "Apagar tudo o que está guardado neste browser? Esta ação não pode ser desfeita.",
    );
    if (!confirmed) return;
    clearState();
    window.location.reload();
  }

  return (
    <div className={styles.page}>
      <section aria-labelledby="favoritos-title" className={styles.section}>
        <h2 id="favoritos-title">Favoritos</h2>

        {favourites.length === 0 ? (
          <p className={styles.empty}>
            Ainda não guardaste nada. Em cada recurso, artigo ou laboratório há
            um botão <strong>Guardar</strong> — o que guardares aparece aqui.
          </p>
        ) : (
          <ul className={styles.list}>
            {favourites.map((item) => (
              <li key={`${item.kind}:${item.slug}`}>
                <span className={styles.kind}>{KIND_LABEL[item.kind]}</span>
                <Link href={hrefFor(item)}>{item.slug}</Link>
                <time dateTime={item.savedAt}>{formatDate(item.savedAt)}</time>
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => toggleFavourite(item.kind, item.slug)}
                >
                  Remover
                  <span className="sr-only"> {item.slug} dos favoritos</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="historico-title" className={styles.section}>
        <h2 id="historico-title">Visto recentemente</h2>

        {history.length === 0 ? (
          <p className={styles.empty}>
            O histórico começa quando visitares um artigo, recurso ou
            laboratório. Guardamos os últimos 50, só neste browser.
          </p>
        ) : (
          <ul className={styles.list}>
            {history.map((item) => (
              <li key={`${item.kind}:${item.slug}`}>
                <span className={styles.kind}>{KIND_LABEL[item.kind]}</span>
                <Link href={hrefFor(item)}>{item.slug}</Link>
                <time dateTime={item.savedAt}>{formatDate(item.savedAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="progresso-title" className={styles.section}>
        <h2 id="progresso-title">Laboratórios</h2>

        {labs.length === 0 ? (
          <p className={styles.empty}>
            Quando marcares passos num laboratório, o progresso fica aqui.
          </p>
        ) : (
          <ul className={styles.list}>
            {labs.map((lab) => (
              <li key={lab.slug}>
                <span className={styles.kind}>Laboratório</span>
                <Link href={`/laboratorios/${lab.slug}`}>{lab.slug}</Link>
                <span>{lab.steps.length} passo(s)</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="preferencias-title" className={styles.section}>
        <h2 id="preferencias-title">Preferências</h2>

        <div className={styles.prefs}>
          <label className={styles.field}>
            <span>Tema</span>
            <select
              value={preferences.theme}
              onChange={(event) =>
                setPreferences({
                  theme: event.target.value as typeof preferences.theme,
                })
              }
            >
              <option value="auto">Seguir o sistema</option>
              <option value="dark">Escuro</option>
              <option value="light">Claro</option>
            </select>
          </label>

          <label className={styles.field}>
            <span>Dificuldade preferida</span>
            <select
              value={preferences.level}
              onChange={(event) =>
                setPreferences({
                  level: event.target.value as typeof preferences.level,
                })
              }
            >
              <option value="todos">Todas</option>
              <option value="Iniciação">Iniciação</option>
              <option value="Intermédio">Intermédio</option>
              <option value="Avançado">Avançado</option>
            </select>
          </label>
        </div>
      </section>

      <section aria-labelledby="dados-title" className={styles.section}>
        <h2 id="dados-title">Os teus dados</h2>
        <p className={styles.note}>
          Tudo isto está guardado <strong>apenas neste browser</strong>. Não há
          conta, não há servidor, não há cópia em lado nenhum. Se limpares os
          dados do browser, isto desaparece — por isso há uma exportação.
        </p>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primary}
            onClick={handleExport}
            disabled={empty}
          >
            Exportar para JSON
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={handleClear}
            disabled={empty}
          >
            Apagar tudo
          </button>
        </div>
      </section>
    </div>
  );
}
