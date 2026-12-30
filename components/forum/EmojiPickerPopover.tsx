"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./EmojiPickerPopover.module.css";

const EXPRESSIONS = [
  "😀",
  "😅",
  "😂",
  "😉",
  "😊",
  "🤔",
  "🤯",
  "😎",
  "😭",
  "😡",
  "👍",
  "👎",
  "👏",
  "🙌",
  "🤝",
  "🙏",
  "🎉",
  "🔥",
  "💡",
];

const TECHNICAL = [
  "💻",
  "🖥️",
  "🌐",
  "🔒",
  "🔑",
  "🐛",
  "🛠️",
  "⚙️",
  "📦",
  "🚀",
  "📡",
  "🔌",
  "💾",
  "📁",
  "📊",
  "✅",
  "❌",
  "⚠️",
  "ℹ️",
];

const STUDY = ["📚", "📝", "🎓", "🧠", "🏆", "⭐", "💬", "📌", "❓", "❗"];

const CATEGORIES = [
  { title: "Expressões", emojis: EXPRESSIONS },
  { title: "Técnico", emojis: TECHNICAL },
  { title: "Estudo", emojis: STUDY },
];

export default function EmojiPickerPopover({
  onInsert,
  unlockedSmiles = [],
}: {
  onInsert: (emoji: string) => void;
  /** Smiles adicionais desbloqueados pelo utilizador (via loja). */
  unlockedSmiles?: string[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function closeOnOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={styles.wrap}>
      <button
        type="button"
        className={styles.button}
        aria-label="Inserir emoji"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        😊
      </button>

      {open ? (
        <div className={styles.popover} role="dialog" aria-label="Emojis">
          {CATEGORIES.map((category) => (
            <section key={category.title}>
              <h2 className={styles.title}>{category.title}</h2>
              <div className={styles.grid}>
                {category.emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={styles.emoji}
                    aria-label={`Inserir ${emoji}`}
                    onClick={() => {
                      onInsert(emoji);
                      setOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </section>
          ))}
          {unlockedSmiles.length > 0 && (
            <section key="loja">
              <h2 className={styles.title}>Loja (desbloqueado)</h2>
              <div className={styles.grid}>
                {unlockedSmiles.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={styles.emoji}
                    aria-label={`Inserir ${emoji}`}
                    onClick={() => {
                      onInsert(emoji);
                      setOpen(false);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}
