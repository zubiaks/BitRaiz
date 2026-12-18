"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./CookieConsentBanner.module.css";

import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_VERSION,
  notifyCookieConsent,
  parseCookieConsent,
  type CookieConsent,
} from "@/lib/cookieConsent";
import { LEGACY_STORAGE_KEYS } from "@/lib/site";

type Props = {
  policyHref?: string;
  onConsentChange?: (consent: CookieConsent) => void;
  showFloatingTrigger?: boolean;
};

function applyConsent(consent: CookieConsent) {
  document.documentElement.dataset.cookiePreferences = consent.preferences
    ? "allowed"
    : "denied";
}

function subscribeToConsent(callback: () => void) {
  const handleChange = () => callback();
  window.addEventListener("storage", handleChange);
  window.addEventListener(COOKIE_CONSENT_EVENT, handleChange);
  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(COOKIE_CONSENT_EVENT, handleChange);
  };
}

function getConsentSnapshot() {
  return (
    window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_STORAGE_KEYS.cookieConsent) ??
    ""
  );
}

function getServerConsentSnapshot() {
  return "";
}

export default function CookieConsentBanner({
  policyHref = "/politica-de-cookies",
  onConsentChange,
  showFloatingTrigger = false,
}: Props) {
  const consentRaw = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const consent = parseCookieConsent(consentRaw);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [feedback, setFeedback] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const storedConsent = parseCookieConsent(consentRaw);
    if (storedConsent) applyConsent(storedConsent);
  }, [consentRaw]);

  useEffect(() => {
    if (!dialogOpen) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDialog();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dialogOpen]);

  function saveConsent(allowPreferences: boolean, allowAnalytics: boolean) {
    const nextConsent: CookieConsent = {
      version: COOKIE_CONSENT_VERSION,
      necessary: true,
      preferences: allowPreferences,
      analytics: allowAnalytics,
      decidedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify(nextConsent),
      );
    } catch {
      // A escolha continua válida durante esta sessão, mesmo que o navegador
      // bloqueie o armazenamento local.
    }

    setFeedback("As tuas escolhas de cookies foram guardadas.");
    applyConsent(nextConsent);
    notifyCookieConsent(nextConsent);
    onConsentChange?.(nextConsent);
  }

  function openDialog() {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setPreferences(Boolean(consent?.preferences));
    setAnalytics(Boolean(consent?.analytics));
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    window.requestAnimationFrame(() => previousFocusRef.current?.focus());
  }

  function saveAndClose(allowPreferences: boolean, allowAnalytics: boolean) {
    saveConsent(allowPreferences, allowAnalytics);
    closeDialog();
  }

  return (
    <>
      {!consent && (
        <section
          className={styles.banner}
          aria-labelledby="cookie-title"
          aria-describedby="cookie-description"
        >
          <div className={styles.bannerLayout}>
            <div>
              <p className={styles.eyebrow}>Privacidade na BitRaiz</p>
              <h2 id="cookie-title">Escolhe como utilizamos cookies</h2>
              <p id="cookie-description" className={styles.description}>
                Usamos cookies necessários para a sessão, segurança e
                preferências essenciais. Os opcionais só serão ativados com a
                tua autorização.{" "}
                <Link href={policyHref}>Ler a Política de Cookies</Link>.
              </p>
            </div>

            <div
              className={styles.actions}
              aria-label="Opções de consentimento"
            >
              <button
                className={`${styles.button} ${styles.secondary}`}
                type="button"
                onClick={() => saveConsent(false, false)}
              >
                Recusar opcionais
              </button>
              <button
                className={`${styles.button} ${styles.quiet}`}
                type="button"
                onClick={openDialog}
              >
                Personalizar
              </button>
              <button
                className={`${styles.button} ${styles.primary}`}
                type="button"
                onClick={() => saveConsent(true, true)}
              >
                Aceitar opcionais
              </button>
            </div>
          </div>
          {feedback ? (
            <p className={styles.feedback} role="status" aria-live="polite">
              {feedback}
            </p>
          ) : null}
        </section>
      )}

      {consent && showFloatingTrigger && (
        <button
          className={`${styles.button} ${styles.settingsButton}`}
          type="button"
          onClick={openDialog}
        >
          Definições de cookies
        </button>
      )}

      {dialogOpen && (
        <div
          className={styles.dialogBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-dialog-title"
          aria-describedby="cookie-dialog-description"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div className={styles.dialogPanel} ref={dialogRef} tabIndex={-1}>
            <h2 id="cookie-dialog-title">Definições de cookies</h2>
            <p id="cookie-dialog-description" className={styles.dialogIntro}>
              Podes alterar esta escolha a qualquer momento. Recusar cookies
              opcionais não limita as funções essenciais.
            </p>

            <section
              className={styles.category}
              aria-labelledby="necessary-title"
            >
              <div className={styles.categoryHead}>
                <div>
                  <h3 id="necessary-title">Estritamente necessários</h3>
                  <p>
                    Mantêm a sessão, protegem formulários e guardam a tua
                    escolha. Não podem ser desligados na Plataforma.
                  </p>
                </div>
                <span className={styles.status}>Sempre ativos</span>
              </div>
            </section>

            <section
              className={styles.category}
              aria-labelledby="preferences-title"
            >
              <div className={styles.categoryHead}>
                <div>
                  <h3 id="preferences-title">Preferências</h3>
                  <p>
                    Podem recordar opções como tema, contraste, idioma ou
                    redução de movimento.
                  </p>
                </div>
                <label className={styles.switchLabel}>
                  <input
                    type="checkbox"
                    checked={preferences}
                    onChange={(event) => setPreferences(event.target.checked)}
                  />
                  <span>Permitir</span>
                </label>
              </div>
            </section>

            <section
              className={styles.category}
              aria-labelledby="analytics-title"
            >
              <div className={styles.categoryHead}>
                <div>
                  <h3 id="analytics-title">Medição e análise</h3>
                  <p>
                    Permitem medir visitas e utilização através do Google
                    Analytics. Só são ativados com a tua autorização.
                  </p>
                </div>
                <label className={styles.switchLabel}>
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(event) => setAnalytics(event.target.checked)}
                  />
                  <span>Permitir</span>
                </label>
              </div>
            </section>

            <div className={styles.dialogActions}>
              <button
                className={`${styles.button} ${styles.primary}`}
                type="button"
                onClick={() => saveAndClose(preferences, analytics)}
              >
                Guardar escolhas
              </button>
              <button
                className={`${styles.button} ${styles.secondary}`}
                type="button"
                onClick={() => saveAndClose(false, false)}
              >
                Recusar opcionais
              </button>
              <button
                className={`${styles.button} ${styles.quiet}`}
                type="button"
                onClick={closeDialog}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
