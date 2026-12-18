"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

type StudyItem = {
  id: string;
  label: string;
  category: "Redes" | "Linux" | "Git" | "Labs";
  href: string;
  done: boolean;
  note: string;
};

const STORAGE_KEY = "bitraiz:cet-study-checklist:v1";
const CHECKLIST_EVENT = "bitraiz:checklist-updated";

const DEFAULT_ITEMS: StudyItem[] = [
  {
    id: "arp",
    label: "ARP explicado e conflitos em VLAN",
    category: "Redes",
    href: "/wiki/redes/arp-explicado",
    done: false,
    note: "",
  },
  {
    id: "dns-lab",
    label: "Laboratório 002 — DNS",
    category: "Labs",
    href: "/laboratorios/redes/laboratorio-002-dns",
    done: false,
    note: "",
  },
  {
    id: "vm-linux",
    label: "Laboratório 001 — VM Linux e SSH",
    category: "Linux",
    href: "/laboratorios/linux/laboratorio-001-vm-linux",
    done: false,
    note: "",
  },
  {
    id: "git-branches",
    label: "Branches e boas mensagens de commit",
    category: "Git",
    href: "/wiki/git/branches-git",
    done: false,
    note: "",
  },
];

let cachedRaw: string | null | undefined;
let cachedItems: StudyItem[] = DEFAULT_ITEMS;

function readChecklistFromStorage(): StudyItem[] {
  if (typeof window === "undefined") return DEFAULT_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = DEFAULT_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedItems = parsed as StudyItem[];
      return cachedItems;
    }
  } catch {
    // Mantém o último snapshot válido se o JSON ou storage falhar.
  }
  cachedItems = DEFAULT_ITEMS;
  return cachedItems;
}

function subscribeChecklist(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      onStoreChange();
    }
  };
  const handleLocalUpdate = () => {
    cachedRaw = undefined;
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CHECKLIST_EVENT, handleLocalUpdate);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CHECKLIST_EVENT, handleLocalUpdate);
  };
}

function writeChecklist(nextItems: StudyItem[]) {
  try {
    const serialized = JSON.stringify(nextItems);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = nextItems;
    window.dispatchEvent(new Event(CHECKLIST_EVENT));
  } catch {
    // Ignora erros de quota/escrita.
  }
}

export default function StudyChecklist() {
  const items = useSyncExternalStore(
    subscribeChecklist,
    readChecklistFromStorage,
    () => DEFAULT_ITEMS,
  );

  const doneCount = items.filter((item) => item.done).length;
  const percent = Math.round((doneCount / items.length) * 100);

  function toggleItem(id: string) {
    const next = items.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item,
    );
    writeChecklist(next);
  }

  function updateNote(id: string, note: string) {
    const next = items.map((item) =>
      item.id === id ? { ...item, note } : item,
    );
    writeChecklist(next);
  }

  return (
    <section
      aria-label="Checklist de estudo da turma"
      style={{
        display: "grid",
        gap: "1rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "1.25rem",
        background: "var(--surface)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.5rem",
          alignItems: "center",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Plano de Estudo — CET de Redes</h2>
          <small style={{ color: "var(--muted)" }}>
            Guardado localmente neste browser
          </small>
        </div>
        <strong>
          {doneCount}/{items.length} concluídos ({percent}%)
        </strong>
      </header>

      <div style={{ display: "grid", gap: "0.75rem" }}>
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              display: "grid",
              gap: "0.45rem",
              padding: "0.85rem",
              border: "1px solid var(--border-soft)",
              borderRadius: "var(--radius-sm)",
              background: "var(--surface-raised)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "0.6rem",
              }}
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggleItem(item.id)}
                id={`study-${item.id}`}
              />
              <label
                htmlFor={`study-${item.id}`}
                style={{
                  textDecoration: item.done ? "line-through" : "none",
                  fontWeight: 600,
                }}
              >
                {item.label}
              </label>
              <small style={{ color: "var(--muted)" }}>· {item.category}</small>
              <Link
                href={item.href}
                style={{ marginLeft: "auto", fontSize: "0.85rem" }}
              >
                Abrir material →
              </Link>
            </div>
            <label htmlFor={`study-note-${item.id}`} className="srOnly">
              Nota rápida para {item.label}
            </label>
            <input
              id={`study-note-${item.id}`}
              type="text"
              value={item.note}
              onChange={(e) => updateNote(item.id, e.target.value)}
              placeholder="Nota rápida (ex.: dúvidas para a próxima aula, comando útil...)"
              style={{
                width: "100%",
                padding: "0.4rem 0.6rem",
                border: "1px solid var(--border-soft)",
                borderRadius: "var(--radius-sm)",
                background: "transparent",
                color: "var(--text)",
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
