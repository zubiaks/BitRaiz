"use client";

import { useEffect, useId, useRef, useState } from "react";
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
}: {
  onInsert: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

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
        aria-controls={titleId}
        onClick={() => setOpen((value) => !value)}
      >
        😊
      </button>

      {open ? (
        <div
          id={titleId}
          className={styles.popover}
          role="dialog"
          aria-label="Emojis"
        >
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
        </div>
      ) : null}
    </div>
  );
}
