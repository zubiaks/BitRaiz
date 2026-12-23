"use client";

type QuoteButtonProps = {
  author: string;
  content: string;
};

export default function QuoteButton({ author, content }: QuoteButtonProps) {
  const handleClick = () => {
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
