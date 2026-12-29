"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import ThemeToggle from "@/components/personal/ThemeToggle";
import { useAccountFavourites } from "@/components/personal/useAccountFavourites";
import { usePersonal } from "@/components/personal/PersonalProvider";
import { formatDate } from "@/lib/date";
import { SITE } from "@/lib/site";
import { clearState, exportState, importState } from "@/lib/personal/store";
import { syncPersonalStateLocalFirst } from "@/lib/personal/sync-client";
import type { PersonalKind, SavedItem } from "@/lib/personal/types";
import styles from "./MeuEspaco.module.css";

const MAX_IMPORT_BYTES = 1024 * 1024;
const MAX_COLLECTION_NAME = 80;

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

export default function MeuEspacoClient() {
  const {
    state,
    ready,
    toggleFavourite,
    setPreferences,
    replaceState,
    createCollection,
    deleteCollection,
    renameCollection,
    addToCollection,
    removeFromCollection,
  } = usePersonal();
  const conta = useAccountFavourites();
  const [favFilter, setFavFilter] = useState<PersonalKind | "all">("all");
  const [syncingProgress, setSyncingProgress] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const autoSyncedRef = useRef(false);

  useEffect(() => {
    if (!ready || conta.signedIn !== true || autoSyncedRef.current) return;
    autoSyncedRef.current = true;

    let cancelled = false;
    void (async () => {
      const outcome = await syncPersonalStateLocalFirst(state);
      if (cancelled || !outcome.synced) return;
      replaceState(outcome.state);
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, conta.signedIn, state, replaceState]);

  const { favourites, history, labs, collections, preferences } = state;

  const availableFavKinds = useMemo(() => {
    const present = new Set(favourites.map((item) => item.kind));
    return (Object.keys(KIND_LABEL) as PersonalKind[]).filter((kind) =>
      present.has(kind),
    );
  }, [favourites]);

  const activeFavFilter: PersonalKind | "all" =
    favFilter !== "all" && !availableFavKinds.includes(favFilter)
      ? "all"
      : favFilter;

  const filteredFavourites = useMemo(() => {
    if (activeFavFilter === "all") return favourites;
    return favourites.filter((item) => item.kind === activeFavFilter);
  }, [favourites, activeFavFilter]);

  if (!ready) {
    return (
      <p className={styles.loading} role="status">
        A carregar o teu espaço…
      </p>
    );
  }

  const empty =
    favourites.length === 0 &&
    history.length === 0 &&
    labs.length === 0 &&
    collections.length === 0;

  async function handleManualSync() {
    setSyncingProgress(true);
    setSyncMessage(null);
    try {
      const outcome = await syncPersonalStateLocalFirst(state);
      if (outcome.synced) {
        replaceState(outcome.state);
        setSyncMessage("Progresso sincronizado com a tua conta.");
      } else if (outcome.reason === "offline") {
        setSyncMessage("Sem ligação. Os dados continuam guardados localmente.");
      } else if (outcome.reason === "unavailable") {
        setSyncMessage(
          "Sincronização indisponível neste ambiente. Tudo continua neste browser.",
        );
      } else if (outcome.reason === "unauthorized") {
        setSyncMessage("Inicia sessão novamente para sincronizar.");
      } else {
        setSyncMessage(
          "Não foi possível sincronizar agora. Nada se perdeu neste browser.",
        );
      }
    } finally {
      setSyncingProgress(false);
    }
  }

  function handleExport() {
    const blob = new Blob([exportState(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${SITE.slug}-meu-espaco.json`;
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

  function handleClearHistory() {
    if (
      !window.confirm(
        "Limpar apenas o histórico de páginas vistas neste browser?",
      )
    ) {
      return;
    }
    replaceState({ ...state, history: [] });
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      setFeedback({
        tone: "error",
        text: "O ficheiro é demasiado grande para ser um estado pessoal. Verifica se escolheste o ficheiro certo.",
      });
      return;
    }

    const text = await file.text();
    const imported = importState(text);

    if (!imported) {
      setFeedback({
        tone: "error",
        text: "Não consegui ler este ficheiro. Tem de ser um JSON exportado daqui.",
      });
      return;
    }

    if (
      !window.confirm(
        "Importar substitui o que está guardado neste browser. Continuar?",
      )
    ) {
      return;
    }

    replaceState(imported);
    setFeedback({
      tone: "success",
      text: "Importado. Os teus favoritos e histórico estão de volta.",
    });
  }

  function handleCreateCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem(
      "collection-name",
    ) as HTMLInputElement;
    const name = input.value.trim();
    if (!name) return;
    createCollection(name);
    input.value = "";
  }

  function handleRenameCollection(id: string, currentName: string) {
    const next = window.prompt("Novo nome da coleção:", currentName);
    if (next === null) return;
    const name = next.trim();
    if (!name || name === currentName) return;
    renameCollection(id, name);
  }

  function handleDeleteCollection(id: string, name: string) {
    if (
      !window.confirm(
        `Apagar a coleção "${name}"? Os favoritos que estão dentro não são apagados — só a coleção.`,
      )
    ) {
      return;
    }
    deleteCollection(id);
  }

  return (
    <div className={styles.page}>
      {!empty ? (
        <nav aria-label="Resumo rápido" className={styles.summaryBar}>
          <a href="#favoritos-title">
            <strong>{favourites.length}</strong>{" "}
            {favourites.length === 1 ? "favorito" : "favoritos"}
          </a>
          <a href="#colecoes-title">
            <strong>{collections.length}</strong>{" "}
            {collections.length === 1 ? "coleção" : "coleções"}
          </a>
          <a href="#progresso-title">
            <strong>{labs.length}</strong>{" "}
            {labs.length === 1 ? "laboratório" : "laboratórios"}
          </a>
          <a href="#historico-title">
            <strong>{history.length}</strong>{" "}
            {history.length === 1 ? "visto" : "vistos"}
          </a>
        </nav>
      ) : null}

      <section aria-labelledby="comunidade-title" className={styles.section}>
        <h2 id="comunidade-title">Comunidade da turma</h2>
        <p className={styles.note}>
          Tira dúvidas, acompanha tópicos resolvidos e pesquisa em todo o
          catálogo e discussões.
        </p>
        <div className={styles.actions}>
          <Link className={styles.action} href="/forum">
            Abrir fórum da turma
          </Link>
          <Link className={styles.actionSecondary} href="/pesquisar">
            Pesquisar tudo
          </Link>
        </div>
      </section>

      <section aria-labelledby="conta-title" className={styles.section}>
        <h2 id="conta-title">Conta</h2>

        {conta.signedIn === false ? (
          <p className={styles.empty}>
            Sem conta, os favoritos ficam neste browser — e é assim que continua
            a ser para quem não quiser entrar.{" "}
            <Link href="/entrar?voltar=/meu-espaco">Entrar</Link>{" "}
            (GitHub, Google, e-mail ou passkey) copia-os para a conta, sem apagar
            nada daqui.
          </p>
        ) : conta.signedIn ? (
          <div className={styles.accountBox}>
            <p className={styles.accountText}>
              Tens sessão aberta. Os favoritos e o progresso da conta aparecem
              aqui quando voltares noutro computador.
            </p>

            {conta.pending.length > 0 ? (
              <ul className={styles.list}>
                {conta.pending.map((item) => (
                  <li key={`${item.kind}:${item.slug}`}>
                    <span className={styles.kind}>{KIND_LABEL[item.kind]}</span>
                    <Link href={hrefFor(item)}>{item.slug}</Link>
                    <span>na conta</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.action}
                onClick={() => void conta.importToAccount()}
                disabled={conta.importing || favourites.length === 0}
              >
                {conta.importing
                  ? "A copiar…"
                  : "Copiar os favoritos deste browser para a conta"}
              </button>
              <button
                type="button"
                className={styles.actionSecondary}
                onClick={() => void handleManualSync()}
                disabled={syncingProgress}
              >
                {syncingProgress ? "A sincronizar…" : "Sincronizar progresso"}
              </button>
              <Link className={styles.actionSecondary} href="/perfil">
                O meu perfil
              </Link>
            </div>

            {conta.message ? (
              <p className={styles.feedback} role="status">
                {conta.message}
              </p>
            ) : null}

            {syncMessage ? (
              <p className={styles.feedback} role="status" aria-live="polite">
                {syncMessage}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section aria-labelledby="favoritos-title" className={styles.section}>
        <h2 id="favoritos-title">Favoritos</h2>

        {availableFavKinds.length > 1 ? (
          <div
            className={styles.filterGroup}
            role="group"
            aria-label="Filtrar favoritos por tipo"
          >
            <button
              type="button"
              className={styles.filterPill}
              aria-pressed={activeFavFilter === "all"}
              onClick={() => setFavFilter("all")}
            >
              Todos ({favourites.length})
            </button>
            {availableFavKinds.map((kind) => {
              const count = favourites.filter(
                (item) => item.kind === kind,
              ).length;
              return (
                <button
                  key={kind}
                  type="button"
                  className={styles.filterPill}
                  aria-pressed={activeFavFilter === kind}
                  onClick={() => setFavFilter(kind)}
                >
                  {KIND_LABEL[kind]} ({count})
                </button>
              );
            })}
          </div>
        ) : null}

        {favourites.length === 0 ? (
          <p className={styles.empty}>
            Ainda não guardaste nada. Em cada recurso, artigo ou laboratório há
            um botão <strong>Guardar</strong> — o que guardares aparece aqui.
          </p>
        ) : (
          <ul className={styles.list}>
            {filteredFavourites.map((item) => {
              const eligibleCollections = collections.filter(
                (col) =>
                  !col.items.some(
                    (existing) =>
                      existing.kind === item.kind &&
                      existing.slug === item.slug,
                  ),
              );

              return (
                <li key={`${item.kind}:${item.slug}`}>
                  <span className={styles.kind}>{KIND_LABEL[item.kind]}</span>
                  <Link href={hrefFor(item)}>{item.slug}</Link>
                  <time dateTime={item.savedAt}>
                    {formatDate(item.savedAt)}
                  </time>
                  {eligibleCollections.length > 0 && (
                    <select
                      className={styles.collectionSelect}
                      aria-label={`Adicionar ${item.slug} a uma coleção`}
                      value=""
                      onChange={(event) => {
                        const id = event.currentTarget.value;
                        if (id) addToCollection(id, item.kind, item.slug);
                        event.currentTarget.value = "";
                      }}
                    >
                      <option value="">Adicionar a…</option>
                      {eligibleCollections.map((collection) => (
                        <option key={collection.id} value={collection.id}>
                          {collection.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => toggleFavourite(item.kind, item.slug)}
                  >
                    Remover
                    <span className="sr-only"> {item.slug} dos favoritos</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="colecoes-title" className={styles.section}>
        <h2 id="colecoes-title">Coleções</h2>
        <p className={styles.note}>
          Agrupa favoritos por tema — «A minha stack de redes», «Para o exame de
          Linux», «Primeiro projeto». Tudo fica neste browser, como os
          favoritos.
        </p>

        {collections.length === 0 ? (
          <p className={styles.empty}>
            Ainda não tens coleções. Cria uma abaixo para começares a agrupar.
          </p>
        ) : (
          <div className={styles.collections}>
            {collections.map((collection) => (
              <article key={collection.id} className={styles.collection}>
                <header className={styles.collectionHeader}>
                  <h3>{collection.name}</h3>
                  <div className={styles.collectionActions}>
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() =>
                        handleRenameCollection(collection.id, collection.name)
                      }
                    >
                      Renomear
                      <span className="sr-only">
                        {" "}
                        a coleção {collection.name}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() =>
                        handleDeleteCollection(collection.id, collection.name)
                      }
                    >
                      Apagar
                      <span className="sr-only">
                        {" "}
                        a coleção {collection.name}
                      </span>
                    </button>
                  </div>
                </header>
                <p className={styles.collectionCount}>
                  {collection.items.length}{" "}
                  {collection.items.length === 1 ? "item" : "itens"}
                </p>
                {collection.items.length > 0 ? (
                  <ul className={styles.list}>
                    {collection.items.map((item) => (
                      <li key={`${item.kind}:${item.slug}`}>
                        <span className={styles.kind}>
                          {KIND_LABEL[item.kind]}
                        </span>
                        <Link href={hrefFor(item)}>{item.slug}</Link>
                        <button
                          type="button"
                          className={styles.remove}
                          onClick={() =>
                            removeFromCollection(
                              collection.id,
                              item.kind,
                              item.slug,
                            )
                          }
                        >
                          Remover
                          <span className="sr-only">
                            {" "}
                            {item.slug} da coleção {collection.name}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.empty}>
                    Vazia. Vai aos favoritos acima e usa «Adicionar a…».
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        <form
          className={styles.createCollection}
          onSubmit={handleCreateCollection}
        >
          <label className={styles.field}>
            <span>Nova coleção</span>
            <input
              type="text"
              name="collection-name"
              placeholder="A minha stack de redes"
              maxLength={MAX_COLLECTION_NAME}
              required
            />
          </label>
          <button type="submit" className={styles.primary}>
            Criar coleção
          </button>
        </form>
      </section>

      <section aria-labelledby="historico-title" className={styles.section}>
        <div className={styles.sectionHeaderRow}>
          <h2 id="historico-title">Visto recentemente</h2>
          {history.length > 0 ? (
            <button
              type="button"
              className={styles.remove}
              onClick={handleClearHistory}
            >
              Limpar histórico
            </button>
          ) : null}
        </div>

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
                <div className={styles.labProgressGroup}>
                  <progress
                    className={styles.labProgressBar}
                    value={lab.steps.length}
                    max={3}
                    aria-label={`Progresso de ${lab.slug}: ${lab.steps.length} de 3 passos`}
                  />
                  <span>
                    {lab.completedAt
                      ? `Concluído · ${lab.steps.length}/3 passos`
                      : `${lab.steps.length}/3 passos concluídos`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="preferencias-title" className={styles.section}>
        <h2 id="preferencias-title">Preferências</h2>

        <div className={styles.prefs}>
          <ThemeToggle />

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

        <h3 className={styles.subheading}>Recuperar de um ficheiro</h3>
        <p className={styles.note}>
          Se limpaste o browser, mudaste de computador ou guardaste um ficheiro
          exportado antes, podes trazê-lo de volta aqui. A importação{" "}
          <strong>substitui</strong> o que está guardado neste browser.
        </p>

        <label className={styles.fileLabel}>
          <span className={styles.fileButton}>Escolher ficheiro JSON</span>
          <input
            type="file"
            accept="application/json,.json"
            className={styles.fileInput}
            onChange={handleImport}
          />
        </label>

        {feedback && (
          <p
            className={styles.feedback}
            data-tone={feedback.tone}
            role="status"
            aria-live="polite"
          >
            {feedback.text}
          </p>
        )}
      </section>
    </div>
  );
}
