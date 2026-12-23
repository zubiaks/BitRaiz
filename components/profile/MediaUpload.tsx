"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/media/Avatar";
import { Signature } from "@/components/media/Signature";

type Kind = "avatar" | "signature";

interface MediaUploadProps {
  kind: Kind;
  currentUrl: string | null;
  displayName: string;
}

export function MediaUpload({
  kind,
  currentUrl,
  displayName,
}: MediaUploadProps) {
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const label = kind === "avatar" ? "Avatar" : "Assinatura";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!file && !url.trim()) {
      setError("Escolhe um ficheiro ou cola um URL.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("kind", kind);
      if (file) form.set("file", file);
      else form.set("url", url.trim());

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: form,
        credentials: "same-origin",
      });
      const data = (await res.json()) as {
        url?: string;
        key?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setError(data.error ?? "falha");
        return;
      }
      setPreviewUrl(data.url);
      setFile(null);
      setUrl("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccess("Atualizado.");
    } catch {
      setError("erro-de-rede");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: "0.75rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {kind === "avatar" ? (
          <Avatar src={previewUrl} displayName={displayName} size={120} />
        ) : (
          <Signature src={previewUrl} />
        )}
      </div>
      <form onSubmit={submit} className="stack" style={{ gap: "0.5rem" }}>
        <label style={{ fontSize: "0.875rem" }}>
          Ficheiro
          <input
            ref={fileInputRef}
            type="file"
            accept="image/webp,image/png,image/jpeg,image/avif"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={busy}
            style={{ display: "block", marginTop: "0.25rem" }}
          />
        </label>
        <label style={{ fontSize: "0.875rem" }}>
          ou URL
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            disabled={busy}
            style={{ display: "block", width: "100%", marginTop: "0.25rem" }}
          />
        </label>
        <div className="cluster">
          <button type="submit" className="actionPrimary" disabled={busy}>
            {busy ? "A guardar..." : `Guardar ${label.toLowerCase()}`}
          </button>
        </div>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        {success ? <p className="note">{success}</p> : null}
      </form>
    </div>
  );
}
