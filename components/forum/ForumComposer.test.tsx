// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ForumComposer from "./ForumComposer";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/forum/types", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/forum/types")>(
      "@/lib/forum/types",
    );
  return actual;
});

describe("components/forum/ForumComposer", () => {
  it("renders the composer with image hint", () => {
    render(<ForumComposer />);
    expect(screen.getByText(/Novo tópico/i)).toBeTruthy();
    expect(screen.getByPlaceholderText(/Escreve a tua mensagem/i)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Inserir imagem/i }),
    ).toBeTruthy();
  });
});
