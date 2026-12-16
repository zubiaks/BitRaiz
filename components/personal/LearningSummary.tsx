"use client";

import Link from "next/link";
import { usePersonal } from "@/components/personal/PersonalProvider";
import { countArticlesRead } from "@/lib/personal/store";
import styles from "./LearningSummary.module.css";

export default function LearningSummary() {
  const { ready, state } = usePersonal();
  const labCompleted = state.labs.filter((lab) => lab.completedAt).length;
  const favourites = state.favourites.length;
  const articlesRead = countArticlesRead(state).total;
  const recentLab = state.history.find((item) => item.kind === "laboratorio");
  const recentContent = state.history.find(
    (item) => item.kind === "artigo" || item.kind === "recurso",
  );

  if (!ready) {
    return (
      <p className={styles.summary} role="status">
        A carregar o teu percurso…
      </p>
    );
  }

  const resume = recentLab ?? recentContent;

  const resumeHref = resume
    ? resume.kind === "laboratorio"
      ? `/laboratorios/${resume.slug}`
      : resume.kind === "artigo"
        ? `/wiki/${resume.slug}`
        : `/recursos/${resume.slug}`
    : null;

  const resumeLabel = resume
    ? resume.kind === "laboratorio"
      ? "Continuar último laboratório"
      : resume.kind === "artigo"
        ? "Continuar última leitura"
        : "Rever último recurso"
    : null;

  return (
    <div className={styles.summary}>
      <div className={styles.counts}>
        <span>
          <strong>{labCompleted}</strong>{" "}
          {labCompleted === 1
            ? "laboratório concluído"
            : "laboratórios concluídos"}
        </span>
        <span>
          <strong>{articlesRead}</strong>{" "}
          {articlesRead === 1 ? "artigo lido" : "artigos lidos"}
        </span>
        <span>
          <strong>{favourites}</strong>{" "}
          {favourites === 1 ? "favorito guardado" : "favoritos guardados"}
        </span>
      </div>
      {resumeHref && resumeLabel ? (
        <Link href={resumeHref}>
          {resumeLabel} <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <span>O teu percurso começa no primeiro laboratório.</span>
      )}
    </div>
  );
}
