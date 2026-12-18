"use client";

import { useState } from "react";

const CHECKLIST_KEY = "bitraiz:cet-study-checklist:v1";

export default function StudySettingsCard() {
  const [status, setStatus] = useState<string | null>(null);
  const [importJson, setImportJson] = useState("");

  function exportChecklist() {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_KEY) ?? "[]";
      const blob = new Blob([raw], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bitraiz-cet-plano-estudo.json";
      link.click();
      URL.revokeObjectURL(url);
      setStatus("Plano de estudo exportado.");
    } catch {
      setStatus("Não foi possível exportar o ficheiro.");
    }
  }

  function applyImport() {
    try {
      const parsed = JSON.parse(importJson) as unknown;
      if (!Array.isArray(parsed)) {
        setStatus("O JSON tem de ser uma lista de itens.");
        return;
      }
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(parsed));
      setImportJson("");
      setStatus(`Importados ${parsed.length} itens para /meu-espaco.`);
    } catch {
      setStatus("JSON inválido.");
    }
  }

  function resetChecklist() {
    window.localStorage.removeItem(CHECKLIST_KEY);
    setStatus("Checklist reposto para os valores iniciais.");
  }

  return (
    <section
      aria-label="Cópia de segurança do estudo"
      style={{
        display: "grid",
        gap: "0.85rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "1.25rem",
        background: "var(--surface)",
      }}
    >
      <div>
        <h2 style={{ margin: 0 }}>Plano de estudo e notas (local)</h2>
        <small style={{ color: "var(--muted)" }}>
          Portabilidade do checklist e notas guardadas no browser.
        </small>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <button type="button" onClick={exportChecklist}>
          Exportar JSON
        </button>
        <button type="button" onClick={resetChecklist}>
          Repor checklist
        </button>
      </div>

      <div style={{ display: "grid", gap: "0.35rem" }}>
        <label htmlFor="study-import-json" style={{ fontSize: "0.9rem" }}>
          Importar JSON do plano de estudo
        </label>
        <textarea
          id="study-import-json"
          rows={4}
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
          placeholder="Cola aqui um JSON exportado para restaurar o plano de estudo..."
        />
      </div>
      <div>
        <button
          type="button"
          onClick={applyImport}
          disabled={!importJson.trim()}
        >
          Importar JSON
        </button>
      </div>

      {status ? <p role="status">{status}</p> : null}
    </section>
  );
}
