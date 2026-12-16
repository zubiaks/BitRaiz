"use client";

import { usePersonal } from "@/components/personal/PersonalProvider";
import styles from "./LabProgress.module.css";

type Props = {
  slug: string;
};

const STEPS = [
  { step: 0, title: "Preparar", text: "Requisitos, ferramentas e ambiente." },
  { step: 1, title: "Executar", text: "Comandos, observações e alterações." },
  {
    step: 2,
    title: "Validar",
    text: "Resultado esperado e resolução de erros.",
  },
] as const;

export default function LabProgress({ slug }: Props) {
  const { ready, state, setLabStep } = usePersonal();
  const progress = state.labs.find((lab) => lab.slug === slug);
  const done = progress?.steps ?? [];
  const complete = STEPS.every(({ step }) => done.includes(step));

  function handleToggleAll() {
    const targetDone = !complete;
    for (const item of STEPS) {
      if (done.includes(item.step) !== targetDone) {
        setLabStep(slug, item.step, targetDone);
      }
    }
  }

  return (
    <section className={styles.progress} aria-labelledby="lab-progress-title">
      <header className={styles.header}>
        <div>
          <p className="eyebrow">
            O teu progresso · {done.length}/{STEPS.length} passos
          </p>
          <h2 id="lab-progress-title">
            {complete ? "Laboratório concluído" : "Marca o que já fizeste"}
          </h2>
        </div>

        <button
          type="button"
          className={styles.toggleAllBtn}
          onClick={handleToggleAll}
          disabled={!ready}
        >
          {complete ? "Reiniciar progresso" : "Concluir laboratório"}
        </button>
      </header>
      <ol>
        {STEPS.map((item) => {
          const checked = done.includes(item.step);
          return (
            <li key={item.step}>
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!ready}
                  onChange={(event) =>
                    setLabStep(slug, item.step, event.target.checked)
                  }
                />
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.text}</small>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
