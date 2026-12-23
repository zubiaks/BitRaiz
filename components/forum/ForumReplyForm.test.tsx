// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ForumReplyForm from "./ForumReplyForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

describe("components/forum/ForumReplyForm", () => {
  it("renders the reply form with image button", () => {
    render(<ForumReplyForm slug="slug-de-teste" />);
    expect(screen.getByPlaceholderText(/Escreve a tua resposta/i)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Inserir imagem/i }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Responder/i })).toBeTruthy();
  });
});
