"use client";

import { useCallback, useState } from "react";

export default function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignora
    }
  }, [code]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copiado" : "Copiar código"}
      className="absolute right-2 top-2 z-10 hidden group-hover:flex items-center gap-1.5 rounded border border-current/20 bg-current/5 px-2 py-1 text-xs font-mono text-current/70 hover:bg-current/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {copied ? "Copiado" : "Copiar"}
    </button>
  );
}
