"use client";

import { useCallback, useState } from "react";
import type { ComponentProps } from "react";

export default function Pre({
  children,
  className,
  ...props
}: ComponentProps<"pre">) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback((e: React.MouseEvent) => {
    const button = e.currentTarget as HTMLElement;
    const wrapper = button.parentElement;
    if (!wrapper) return;
    const codeEl = wrapper.querySelector("code");
    const text = codeEl?.textContent ?? "";
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }, []);

  return (
    <div className={`relative group ${className ?? ""}`}>
      <pre {...props}>{children}</pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Copiado" : "Copiar código"}
        className="absolute right-2 top-2 z-10 hidden group-hover:flex items-center gap-1.5 rounded border border-current/20 bg-current/5 px-2 py-1 text-xs font-mono text-current/70 hover:bg-current/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {copied ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}
