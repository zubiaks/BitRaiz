"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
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

type ContributionTypeValue = (typeof TYPES)[number]["value"];

type Result =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "ok"; message: string; id: string }
  | { kind: "error"; message: string };

const MIN_TITLE = 5;
const MAX_TITLE = 120;
const MIN_BODY = 20;
const MAX_BODY = 4000;

function subscribeNoop(): () => void {
  return () => {};
}

function getInitialSearchSnapshot(): string {
  return window.location.search;
}

function getServerSearchSnapshot(): string {
  return "";
}

export default function ContributionForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const initialSearch = useSyncExternalStore(
    subscribeNoop,
    getInitialSearchSnapshot,
    getServerSearchSnapshot,
  );

  const initialParams = new URLSearchParams(initialSearch);
  const paramTipo = initialParams.get("tipo");
  const initialType: ContributionTypeValue =
    paramTipo && TYPES.some((item) => item.value === paramTipo)
      ? (paramTipo as ContributionTypeValue)
      : "erro";
  const initialAlvo = (initialParams.get("alvo") ?? "").slice(0, 200);

  const [selectedType, setSelectedType] =
    useState<ContributionTypeValue | null>(null);
  const [bodyLength, setBodyLength] = useState(0);
  const [result, setResult] = useState<Result>({ kind: "idle" });

  const type = selectedType ?? initialType;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const title = String(data.get("title") ?? "").trim();
    const body = String(data.get("body") ?? "").trim();

    if (title.length < MIN_TITLE) {
      setResult({
        kind: "error",
        message: `O título precisa de pelo menos ${MIN_TITLE} caracteres.`,
      });
      (form.elements.namedItem("title") as HTMLElement | null)?.focus();
      return;
    }

    if (body.length < MIN_BODY) {
      setResult({
        kind: "error",
        message: `A descrição precisa de pelo menos ${MIN_BODY} caracteres para dar contexto suficiente.`,
      });
      (form.elements.namedItem("body") as HTMLElement | null)?.focus();
      return;
    }

    setResult({ kind: "sending" });

    try {
      const response = await fetch("/api/contribuicoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          body,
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
      setSelectedType("erro");
      setBodyLength(0);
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
    <form
      ref={formRef}
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
    >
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
                onChange={() => setSelectedType(option.value)}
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
            minLength={MIN_TITLE}
            maxLength={MAX_TITLE}
            placeholder="Ex.: O comando chmod falha em WSL"
          />
          <small>
            Entre {MIN_TITLE} e {MAX_TITLE} caracteres.
          </small>
        </label>

        <label className={styles.field}>
          <span>Onde aconteceu (opcional)</span>
          <input
            key={initialAlvo}
            type="text"
            name="target"
            defaultValue={initialAlvo}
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
          minLength={MIN_BODY}
          maxLength={MAX_BODY}
          rows={7}
          onChange={(event) => setBodyLength(event.currentTarget.value.length)}
          placeholder="Descreve o que aconteceu, o que esperavas e os passos para reproduzir. Remove dados pessoais antes de enviar."
        />
        <span className={styles.fieldFooter}>
          <small>
            Entre {MIN_BODY} e {MAX_BODY} caracteres. Não incluas dados
            pessoais, palavras-passe nem chaves.
          </small>
          <small className={styles.charCount}>
            {bodyLength} / {MAX_BODY}
          </small>
        </span>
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
