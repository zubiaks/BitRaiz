"use client";

import { useState } from "react";

type Challenge = {
  id: string;
  prompt: string;
  hint: string;
  validate: (input: string) => boolean;
  exampleOutput: string;
};

const CHALLENGES: Challenge[] = [
  {
    id: "ssh-perms",
    prompt: "Corrige as permissões da pasta ~/.ssh (apenas dono com rwx).",
    hint: "Usa chmod com o código octal 700 em ~/.ssh",
    validate: (cmd) => /^chmod\s+700\s+(~\/\.ssh|\$HOME\/\.ssh)\/?$/.test(cmd),
    exampleOutput: "[ok] Permissões de ~/.ssh definidas para drwx------ (700).",
  },
  {
    id: "arp-table",
    prompt: "Mostra a tabela de vizinhos/ARP em Linux moderno (iproute2).",
    hint: "Usa o comando 'ip neigh' (ou 'ip neighbor').",
    validate: (cmd) => /^ip\s+neigh(bor)?(\s+show)?$/.test(cmd),
    exampleOutput: "192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:01 REACHABLE",
  },
  {
    id: "git-branch",
    prompt: "Cria e muda para uma nova branch chamada 'lab-dns'.",
    hint: "git checkout -b lab-dns  ou  git switch -c lab-dns",
    validate: (cmd) =>
      /^git\s+(checkout\s+-b|switch\s+-c)\s+lab-dns$/.test(cmd),
    exampleOutput: "Switched to a new branch 'lab-dns'",
  },
];

export default function LabCommandSandbox() {
  const [index, setIndex] = useState(0);
  const [command, setCommand] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const current = CHALLENGES[index];

  function onRun(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = command.trim().replace(/\s+/g, " ");
    if (!cleaned) return;

    if (current.validate(cleaned)) {
      setFeedback({ ok: true, text: current.exampleOutput });
    } else {
      setFeedback({
        ok: false,
        text: `Ainda não bateu certo. Dica: ${current.hint}`,
      });
    }
  }

  function nextChallenge() {
    setIndex((prev) => (prev + 1) % CHALLENGES.length);
    setCommand("");
    setFeedback(null);
  }

  return (
    <section
      aria-label="Sandbox guiado de comandos"
      style={{
        display: "grid",
        gap: "0.85rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "1.25rem",
        background: "var(--surface)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
        }}
      >
        <h2 style={{ margin: 0 }}>Sandbox de Comandos (client-side)</h2>
        <small style={{ color: "var(--muted)" }}>
          Desafio {index + 1} de {CHALLENGES.length}
        </small>
      </div>

      <p style={{ margin: 0 }}>{current.prompt}</p>

      <form
        onSubmit={onRun}
        style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}
      >
        <label htmlFor="lab-sandbox-input" className="srOnly">
          Comando do desafio
        </label>
        <input
          id="lab-sandbox-input"
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="$ escreve o comando aqui..."
          style={{
            flex: "1 1 16rem",
            padding: "0.55rem 0.75rem",
            fontFamily: "var(--font-mono)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-raised)",
            color: "var(--text)",
          }}
        />
        <button type="submit">Validar</button>
        <button type="button" onClick={nextChallenge}>
          Próximo
        </button>
      </form>

      {feedback ? (
        <pre
          role="status"
          style={{
            margin: 0,
            padding: "0.75rem",
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-raised)",
            border: `1px solid ${feedback.ok ? "var(--labs)" : "var(--border)"}`,
            whiteSpace: "pre-wrap",
            fontFamily: "var(--font-mono)",
            fontSize: "0.85rem",
          }}
        >
          {feedback.text}
        </pre>
      ) : null}
    </section>
  );
}
