"use client";

import { useState } from "react";

import { EmailLoginForm } from "@/components/auth/EmailLoginForm";
import { OtpLoginForm } from "@/components/auth/OtpLoginForm";

type Props = {
  returnTo?: string;
};

export function EmailLoginMethods({ returnTo }: Props) {
  const [mode, setMode] = useState<"link" | "code">("link");

  return (
    <>
      <div
        className="cluster"
        role="group"
        aria-label="Método de início de sessão"
      >
        <button
          type="button"
          className={mode === "link" ? "actionPrimary" : "actionGhost"}
          onClick={() => setMode("link")}
        >
          Por link
        </button>
        <button
          type="button"
          className={mode === "code" ? "actionPrimary" : "actionGhost"}
          onClick={() => setMode("code")}
        >
          Por código
        </button>
      </div>

      {mode === "link" ? (
        <EmailLoginForm />
      ) : (
        <OtpLoginForm returnTo={returnTo} />
      )}
    </>
  );
}
