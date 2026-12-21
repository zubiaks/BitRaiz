// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SiteFooter from "./SiteFooter";

function isInDocument(element: HTMLElement | null): boolean {
  return element !== null && document.body.contains(element);
}

describe("components/layout/SiteFooter", () => {
  afterEach(() => {
    cleanup();
  });

  it("renderiza a marca e o nome do site", () => {
    render(<SiteFooter />);

    expect(isInDocument(screen.getByRole("link", { name: /BitRaiz/i }))).toBe(
      true,
    );
  });

  it("renderiza secção Explorar com links", () => {
    render(<SiteFooter />);

    expect(
      isInDocument(screen.getByRole("heading", { name: /Explorar/i })),
    ).toBe(true);
    expect(isInDocument(screen.getByRole("link", { name: /Wiki/i }))).toBe(
      true,
    );
    expect(isInDocument(screen.getByRole("link", { name: /Recursos/i }))).toBe(
      true,
    );
    expect(
      isInDocument(screen.getByRole("link", { name: /Laboratórios/i })),
    ).toBe(true);
    expect(isInDocument(screen.getByRole("link", { name: /Projetos/i }))).toBe(
      true,
    );
  });

  it("renderiza secção Comunidade e conta com links", () => {
    render(<SiteFooter />);

    expect(
      isInDocument(
        screen.getByRole("heading", { name: /Comunidade e conta/i }),
      ),
    ).toBe(true);
    expect(
      isInDocument(screen.getByRole("link", { name: /Contribuir/i })),
    ).toBe(true);
    expect(isInDocument(screen.getByRole("link", { name: /Mural/i }))).toBe(
      true,
    );
    expect(
      isInDocument(screen.getByRole("link", { name: /O meu espaço/i })),
    ).toBe(true);
    expect(isInDocument(screen.getByRole("link", { name: /Espaços/i }))).toBe(
      true,
    );
    expect(isInDocument(screen.getByRole("link", { name: /Perfil/i }))).toBe(
      true,
    );
  });

  it("renderiza secção Projeto e legal com links", () => {
    render(<SiteFooter />);

    expect(
      isInDocument(screen.getByRole("heading", { name: /Projeto e legal/i })),
    ).toBe(true);
    expect(
      isInDocument(screen.getByRole("link", { name: /Regulamento/i })),
    ).toBe(true);
    expect(
      isInDocument(screen.getByRole("link", { name: /Código de Conduta/i })),
    ).toBe(true);
    expect(
      isInDocument(screen.getByRole("link", { name: /Privacidade/i })),
    ).toBe(true);
    expect(isInDocument(screen.getByRole("link", { name: /Cookies/i }))).toBe(
      true,
    );
  });

  it("renderiza link do GitHub nas redes sociais", () => {
    render(<SiteFooter />);

    const githubLink = screen.getByRole("link", { name: /GitHub/i });
    expect(githubLink.getAttribute("href")).toContain("github.com");
  });

  it("mostra o ano atual e o autor no rodapé", () => {
    const currentYear = new Date().getFullYear();
    render(<SiteFooter />);

    expect(
      isInDocument(screen.getByText(new RegExp(String(currentYear)))),
    ).toBe(true);
    expect(isInDocument(screen.getByText(/Zubiaks/i))).toBe(true);
  });

  it("mostra as licenças MIT e CC BY-NC-SA 4.0", () => {
    render(<SiteFooter />);

    expect(isInDocument(screen.getByText(/MIT/i))).toBe(true);
    expect(isInDocument(screen.getByText(/CC BY-NC-SA 4\.0/i))).toBe(true);
  });

  it("botão Voltar ao topo não tem a classe visible por padrão", () => {
    render(<SiteFooter />);

    const backToTop = screen.getByRole("button", {
      name: /Voltar ao topo da página/i,
    });
    expect(backToTop.className).not.toContain("visible");
  });

  it("clicar no botão Voltar ao topo chama window.scrollTo", () => {
    const scrollTo = vi.spyOn(window, "scrollTo");
    render(<SiteFooter />);

    const backToTop = screen.getByRole("button", {
      name: /Voltar ao topo da página/i,
    });
    fireEvent.click(backToTop);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    scrollTo.mockRestore();
  });
});
