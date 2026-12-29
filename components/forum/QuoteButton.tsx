"use client";

import { useRouter } from "next/navigation";

type QuoteButtonProps = {
  author: string;
  content: string;
  isLoggedIn: boolean;
};

export default function QuoteButton({
  author,
  content,
  isLoggedIn,
}: QuoteButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    if (!isLoggedIn) {
      router.push(
        `/entrar?voltar=${encodeURIComponent(window.location.pathname)}`,
      );
      return;
    }
    const quoted = content
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    const text = `> **@${author}** escreveu:\n${quoted}\n\n`;
    window.dispatchEvent(new CustomEvent("forum:quote", { detail: { text } }));
    const editor = document.getElementById("forum-reply-editor");
    if (editor) editor.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <button type="button" onClick={handleClick} className="btn">
      Citar
    </button>
  );
}
