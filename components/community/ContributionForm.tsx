"use client";

import { useState, type FormEvent } from "react";
import styles from "./ContributionForm.module.css";

const TYPES = [
  {
    value: "erro",
    label: "Encontrei um erro",
    hint: "Um comando que não funciona, um resultado diferente do esperado.",
  },
  {
    value: "correcao",
    label: "Quero corrigir conteúdo",
    hint: "Uma explicação errada, um link quebrado, um dado desatualizado.",
  },
  {
    value: "sugestao",
    label: "Tenho uma sugestão",
    hint: "Uma funcionalidade, uma melhoria, uma ideia para a plataforma.",
  },
  {
    value: "artigo",
    label: "Quero propor um artigo",
    hint: "Um tema que falta na wiki ou um laboratório que valia a pena.",
  },
] as const;

type Result =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "ok"; message: string; id: string }
  | { kind: "error"; message: string };

export default function ContributionForm() {
  const [type, setType] = useState<string>("erro");
  const [result, setResult] = useState<Result>({ kind: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setResult({ kind: "sending" });

    try {
      const response = await fetch("/api/contribuicoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: data.get("type"),
          title: data.get("title"),
          body: data.get("body"),
          author: data.get("author"),
          email: data.get("email"),
          target: data.get("target"),
          // Campo armadilha: um humano não o vê, um bot preenche.
          website: data.get("website"),
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
        id?: string;
        persisted?: boolean;
      };

      if (!response.ok || !payload.ok) {
        setResult({
          kind: "error",
          message: payload.error ?? "Não foi possível enviar. Tenta novamente.",
        });
        return;
      }

      setResult({
        kind: "ok",
        message: payload.message ?? "Contribuição recebida.",
        id: payload.id ?? "",
      });
      form.reset();
    } catch {
      setResult({
        kind: "error",
        message: "Sem ligação ao servidor. Verifica a rede e tenta novamente.",
      });
    }
  }

  if (result.kind === "ok") {
    return (
      <div className={styles.success} role="status">
        <h2>Recebido.</h2>
        <p>{result.message}</p>
        {result.id && (
          <p className={styles.reference}>
            Referência: <code>{result.id}</code> — menciona-a se voltares a
            escrever sobre o mesmo assunto.
          </p>
        )}
        <button
          type="button"
          className={styles.secondary}
          onClick={() => setResult({ kind: "idle" })}
        >
          Enviar outra contribuição
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>O que queres contribuir?</legend>
        <div className={styles.types}>
          {TYPES.map((option) => (
            <label
              key={option.value}
              className={styles.typeCard}
              data-selected={type === option.value}
            >
              <input
                type="radio"
                name="type"
                value={option.value}
                checked={type === option.value}
                onChange={() => setType(option.value)}
              />
              <strong>{option.label}</strong>
              <span>{option.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Título</span>
          <input
            type="text"
            name="title"
            required
            minLength={5}
            maxLength={120}
            placeholder="Ex.: O comando chmod falha em WSL"
          />
          <small>Entre 5 e 120 caracteres.</small>
        </label>

        <label className={styles.field}>
          <span>Onde aconteceu (opcional)</span>
          <input
            type="text"
            name="target"
            maxLength={200}
            placeholder="Ex.: /wiki/linux/permissoes-linux"
          />
        </label>
      </div>

      <label className={styles.field}>
        <span>Descrição</span>
        <textarea
          name="body"
          required
          minLength={20}
          maxLength={4000}
          rows={7}
          placeholder="Descreve o que aconteceu, o que esperavas e os passos para reproduzir. Remove dados pessoais antes de enviar."
        />
        <small>
          Entre 20 e 4000 caracteres. Não incluas dados pessoais, palavras-passe
          nem chaves.
        </small>
      </label>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Nome ou alcunha (opcional)</span>
          <input
            type="text"
            name="author"
            maxLength={60}
            autoComplete="nickname"
            placeholder="Como queres aparecer no mural"
          />
        </label>

        <label className={styles.field}>
          <span>E-mail (opcional)</span>
          <input
            type="email"
            name="email"
            maxLength={200}
            autoComplete="email"
            placeholder="Só para resposta — nunca é publicado"
          />
        </label>
      </div>

      {/* Armadilha anti-bot — escondida a humanos e leitores de ecrã. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {result.kind === "error" && (
        <p className={styles.error} role="alert">
          {result.message}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.primary}
          disabled={result.kind === "sending"}
        >
          {result.kind === "sending" ? "A enviar…" : "Enviar contribuição"}
        </button>
        <p className={styles.privacy}>
          O que escreves é revisto antes de aparecer no mural. Não há contas nem
          registo de utilização.
        </p>
      </div>
    </form>
  );
}
