"use client";

import { useState } from "react";
import styles from "@/components/forum/Forum.module.css";

type Category = {
  id: string;
  section_id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  display_order: number;
  is_staff_only: boolean;
  threads_count: number;
  replies_count: number;
};

type Prefix = {
  id: string;
  slug: string;
  label: string;
  color_token: string;
  display_order: number;
  is_staff_only: boolean;
};

type CategoriesPrefixesSectionProps = {
  initialCategories: Category[];
  initialPrefixes: Prefix[];
};

export function CategoriesPrefixesSection({
  initialCategories,
  initialPrefixes,
}: CategoriesPrefixesSectionProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [prefixes, setPrefixes] = useState<Prefix[]>(initialPrefixes);
  const [tab, setTab] = useState<"categories" | "prefixes">("categories");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Formulário de categoria ──
  const [catForm, setCatForm] = useState<{
    id: string;
    sectionId: string;
    slug: string;
    name: string;
    description: string;
    icon: string;
    displayOrder: number;
    isStaffOnly: boolean;
  }>({
    id: "",
    sectionId: "",
    slug: "",
    name: "",
    description: "",
    icon: "folder",
    displayOrder: 0,
    isStaffOnly: false,
  });

  const isBusy = (id: string) => busy === id;

  async function saveCategory() {
    setBusy(catForm.id || "new");
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: catForm.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catForm),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      setCatForm({
        id: "",
        sectionId: "",
        slug: "",
        name: "",
        description: "",
        icon: "folder",
        displayOrder: 0,
        isStaffOnly: false,
      });
      await loadCategories();
    } catch {
      setError("Erro de rede ao guardar categoria.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm("Remover esta categoria? Tópicos ficarão sem área.")) return;
    setBusy(id);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      await loadCategories();
    } catch {
      setError("Erro de rede ao remover categoria.");
    } finally {
      setBusy(null);
    }
  }

  async function loadCategories() {
    try {
      const res = await fetch("/api/admin/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories ?? []);
      }
    } catch {
      // Ignorar erros de recarga
    }
  }

  // ── Formulário de prefixo ──
  const [preForm, setPreForm] = useState<{
    id: string;
    slug: string;
    label: string;
    colorToken: string;
    displayOrder: number;
    isStaffOnly: boolean;
  }>({
    id: "",
    slug: "",
    label: "",
    colorToken: "bg-blue-500",
    displayOrder: 0,
    isStaffOnly: false,
  });

  async function savePrefix() {
    setBusy(preForm.id || "new");
    setError(null);
    try {
      const res = await fetch("/api/admin/prefixes", {
        method: preForm.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preForm),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      setPreForm({
        id: "",
        slug: "",
        label: "",
        colorToken: "bg-blue-500",
        displayOrder: 0,
        isStaffOnly: false,
      });
      await loadPrefixes();
    } catch {
      setError("Erro de rede ao guardar prefixo.");
    } finally {
      setBusy(null);
    }
  }

  async function deletePrefix(id: string) {
    if (!confirm("Remover este prefixo?")) return;
    setBusy(id);
    setError(null);
    try {
      const res = await fetch("/api/admin/prefixes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      await loadPrefixes();
    } catch {
      setError("Erro de rede ao remover prefixo.");
    } finally {
      setBusy(null);
    }
  }

  async function loadPrefixes() {
    try {
      const res = await fetch("/api/admin/prefixes");
      if (res.ok) {
        const data = await res.json();
        setPrefixes(data.prefixes ?? []);
      }
    } catch {
      // Ignorar erros de recarga
    }
  }

  return (
    <section
      className={styles.board}
      aria-label="Gestão de áreas e prefixos do fórum"
    >
      <div className={styles.boardHead}>
        <span>Gestão de taxonomia</span>
        <span>Tipo</span>
        <span>Itens</span>
        <span>Ações</span>
      </div>

      <div className={styles.row}>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button
            type="button"
            onClick={() => setTab("categories")}
            className={`${styles.btn} ${tab === "categories" ? styles.btnPrimary : ""}`}
          >
            Áreas / Categorias
          </button>
          <button
            type="button"
            onClick={() => setTab("prefixes")}
            className={`${styles.btn} ${tab === "prefixes" ? styles.btnPrimary : ""}`}
          >
            Prefixos
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.row}>
          <p
            className={styles.threadExcerpt}
            style={{ color: "var(--destructive)" }}
          >
            {error}
          </p>
        </div>
      )}

      {tab === "categories" ? (
        <>
          <div className={styles.row}>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="ID"
                value={catForm.id}
                onChange={(e) => setCatForm({ ...catForm, id: e.target.value })}
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Secção"
                value={catForm.sectionId}
                onChange={(e) =>
                  setCatForm({ ...catForm, sectionId: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Slug"
                value={catForm.slug}
                onChange={(e) =>
                  setCatForm({ ...catForm, slug: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Nome"
                value={catForm.name}
                onChange={(e) =>
                  setCatForm({ ...catForm, name: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Descrição"
                value={catForm.description}
                onChange={(e) =>
                  setCatForm({ ...catForm, description: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Ícone"
                value={catForm.icon}
                onChange={(e) =>
                  setCatForm({ ...catForm, icon: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="number"
                placeholder="Ordem"
                value={catForm.displayOrder}
                onChange={(e) =>
                  setCatForm({
                    ...catForm,
                    displayOrder: Number(e.target.value) || 0,
                  })
                }
                className={styles.input}
              />
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.25rem",
                }}
              >
                <input
                  type="checkbox"
                  checked={catForm.isStaffOnly}
                  onChange={(e) =>
                    setCatForm({ ...catForm, isStaffOnly: e.target.checked })
                  }
                />
                Staff only
              </label>
              <button
                type="button"
                disabled={busy !== null}
                onClick={saveCategory}
                className={styles.btn}
              >
                {catForm.id ? "Atualizar" : "Criar categoria"}
              </button>
            </div>
          </div>

          <div className={styles.row}>
            <div>
              <p className={styles.threadExcerpt}>
                {categories.length} área(ns) cadastrada(s).
              </p>
            </div>
          </div>

          {categories.map((c) => (
            <div key={c.id} className={styles.row}>
              <div>
                <p className={styles.threadExcerpt}>
                  <strong>{c.name}</strong> ({c.slug}) · {c.section_id}
                </p>
                <p
                  className={styles.threadExcerpt}
                  style={{ fontSize: "0.85rem", opacity: 0.7 }}
                >
                  {c.description}
                </p>
                <p
                  className={styles.threadExcerpt}
                  style={{
                    fontSize: "0.8rem",
                    opacity: 0.6,
                    marginTop: "0.25rem",
                  }}
                >
                  Ícone: {c.icon} · Ordem: {c.display_order} · Staff:{" "}
                  {c.is_staff_only ? "sim" : "não"} · Tópicos: {c.threads_count}{" "}
                  · Respostas: {c.replies_count}
                </p>
              </div>
              <div className={styles.activityCell}>
                <button
                  type="button"
                  disabled={isBusy(c.id)}
                  onClick={() => {
                    setCatForm({
                      id: c.id,
                      sectionId: c.section_id,
                      slug: c.slug,
                      name: c.name,
                      description: c.description,
                      icon: c.icon,
                      displayOrder: c.display_order,
                      isStaffOnly: c.is_staff_only,
                    });
                  }}
                  className={styles.btn}
                >
                  Editar
                </button>
                <button
                  type="button"
                  disabled={isBusy(c.id)}
                  onClick={() => deleteCategory(c.id)}
                  className={`${styles.btn} ${styles.btnModDanger}`}
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className={styles.row}>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="ID"
                value={preForm.id}
                onChange={(e) => setPreForm({ ...preForm, id: e.target.value })}
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Slug"
                value={preForm.slug}
                onChange={(e) =>
                  setPreForm({ ...preForm, slug: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Label"
                value={preForm.label}
                onChange={(e) =>
                  setPreForm({ ...preForm, label: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Cor (ex: bg-blue-500)"
                value={preForm.colorToken}
                onChange={(e) =>
                  setPreForm({ ...preForm, colorToken: e.target.value })
                }
                className={styles.input}
              />
              <input
                type="number"
                placeholder="Ordem"
                value={preForm.displayOrder}
                onChange={(e) =>
                  setPreForm({
                    ...preForm,
                    displayOrder: Number(e.target.value) || 0,
                  })
                }
                className={styles.input}
              />
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.25rem",
                }}
              >
                <input
                  type="checkbox"
                  checked={preForm.isStaffOnly}
                  onChange={(e) =>
                    setPreForm({ ...preForm, isStaffOnly: e.target.checked })
                  }
                />
                Staff only
              </label>
              <button
                type="button"
                disabled={busy !== null}
                onClick={savePrefix}
                className={styles.btn}
              >
                {preForm.id ? "Atualizar" : "Criar prefixo"}
              </button>
            </div>
          </div>

          <div className={styles.row}>
            <div>
              <p className={styles.threadExcerpt}>
                {prefixes.length} prefixo(s) cadastrado(s).
              </p>
            </div>
          </div>

          {prefixes.map((p) => (
            <div key={p.id} className={styles.row}>
              <div>
                <p className={styles.threadExcerpt}>
                  <strong>{p.label}</strong> ({p.slug})
                </p>
                <p
                  className={styles.threadExcerpt}
                  style={{
                    fontSize: "0.8rem",
                    opacity: 0.6,
                    marginTop: "0.25rem",
                  }}
                >
                  Cor: {p.color_token} · Ordem: {p.display_order} · Staff:{" "}
                  {p.is_staff_only ? "sim" : "não"}
                </p>
              </div>
              <div className={styles.activityCell}>
                <button
                  type="button"
                  disabled={isBusy(p.id)}
                  onClick={() => {
                    setPreForm({
                      id: p.id,
                      slug: p.slug,
                      label: p.label,
                      colorToken: p.color_token,
                      displayOrder: p.display_order,
                      isStaffOnly: p.is_staff_only,
                    });
                  }}
                  className={styles.btn}
                >
                  Editar
                </button>
                <button
                  type="button"
                  disabled={isBusy(p.id)}
                  onClick={() => deletePrefix(p.id)}
                  className={`${styles.btn} ${styles.btnModDanger}`}
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
