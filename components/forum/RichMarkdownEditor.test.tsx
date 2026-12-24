// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import RichMarkdownEditor from "./RichMarkdownEditor";

function renderEditor(value = "") {
  const onChange = vi.fn();
  render(
    <RichMarkdownEditor
      value={value}
      onChange={onChange}
      uploadFile={vi.fn()}
      placeholder="Escreve aqui…"
    />,
  );
  return onChange;
}

describe("components/forum/RichMarkdownEditor", () => {
  afterEach(cleanup);

  it("insere negrito em volta do texto de preenchimento", () => {
    const onChange = renderEditor();

    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));

    expect(onChange).toHaveBeenCalledWith("**texto**");
  });

  it("insere um spoiler com details/summary", () => {
    const onChange = renderEditor();

    fireEvent.click(
      screen.getByRole("button", { name: "Spoiler ou detalhes" }),
    );

    expect(onChange).toHaveBeenCalledWith(expect.stringContaining("<details>"));
    expect(onChange).toHaveBeenCalledWith(
      expect.stringContaining("<summary>Ver spoiler</summary>"),
    );
  });

  it("renderiza Markdown e HTML de spoiler no preview", async () => {
    renderEditor(
      "**texto**\n\n<details>\n<summary>Ver spoiler</summary>\n\nsegredo\n\n</details>",
    );

    fireEvent.click(screen.getByRole("button", { name: "Pré-visualizar" }));

    expect(await screen.findByText("texto")).toBeTruthy();
    expect(screen.getByText("Ver spoiler")).toBeTruthy();
    expect(screen.getByText("segredo")).toBeTruthy();
  });
});
