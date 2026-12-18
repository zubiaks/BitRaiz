// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("BbCodeRenderer", () => {
  it("renderiza formatação inline clássica e cores hex válidas", () => {
    render(
      <BbCodeRenderer source="[b]negrito[/b] [i]itálico[/i] [u]sublinhado[/u] [s]riscado[/s] [color=#2563eb]azul[/color]" />,
    );

    expect(screen.getByText("negrito").tagName).toBe("STRONG");
    expect(screen.getByText("itálico").tagName).toBe("EM");
    expect(screen.getByText("sublinhado").className).toContain("underline");
    expect(screen.getByText("riscado").tagName).toBe("DEL");

    const colored = screen.getByText("azul");
    expect(colored.tagName).toBe("SPAN");
    expect(colored.style.color).toBe("rgb(37, 99, 235)");
  });

  it("renderiza citações aninhadas, spoilers nativos e listas ordenadas/não ordenadas", () => {
    render(
      <BbCodeRenderer
        source={
          '[quote="Ana"]ver [spoiler=Solução]chmod 600[/spoiler][/quote]' +
          "[list=1][*]Passo 1[*]Passo 2[/list]" +
          "[list][*]Item A[/list]"
        }
      />,
    );

    expect(screen.getByText("Citação de Ana")).toBeTruthy();
    expect(screen.getByText("Solução").closest("details")).toBeTruthy();
    expect(screen.getByText("chmod 600")).toBeTruthy();

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(2);
    expect(lists[0]?.tagName).toBe("OL");
    expect(lists[1]?.tagName).toBe("UL");
  });

  it("renderiza bloco de código com linguagem e copia para a área de transferência", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      clipboard: { writeText },
    });

    render(
      <BbCodeRenderer source="[code=bash]dig @1.1.1.1 example.com[/code]" />,
    );

    expect(screen.getByText("bash")).toBeTruthy();
    expect(screen.getByText("dig @1.1.1.1 example.com")).toBeTruthy();

    const button = screen.getByRole("button", { name: "Copiar" });
    fireEvent.click(button);

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("dig @1.1.1.1 example.com");
      expect(screen.getByRole("button", { name: "Copiado" })).toBeTruthy();
    });
  });

  it("bloqueia esquemas perigosos em url e img, mantendo rotas internas e https", () => {
    const { container } = render(
      <BbCodeRenderer
        source={
          "[url=javascript:alert(1)]xss[/url] " +
          "[url=https://exemplo.org/docs]docs[/url] " +
          "[url=/laboratorios/redes/laboratorio-002-dns]lab[/url] " +
          "[img=javascript:alert(1)]bad[/img] " +
          "[img=https://exemplo.org/diag.png]Diagrama[/img]"
        }
      />,
    );

    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryByRole("link", { name: "xss" })).toBeNull();

    const externalLink = screen.getByRole("link", { name: "docs" });
    expect(externalLink.getAttribute("href")).toBe("https://exemplo.org/docs");
    expect(externalLink.getAttribute("rel")).toContain("noopener");
    expect(externalLink.getAttribute("rel")).toContain("nofollow");

    const internalLink = screen.getByRole("link", { name: "lab" });
    expect(internalLink.getAttribute("href")).toBe(
      "/laboratorios/redes/laboratorio-002-dns",
    );

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(1);
    expect(images[0]?.getAttribute("src")).toBe("https://exemplo.org/diag.png");
    expect(images[0]?.getAttribute("alt")).toBe("Diagrama");
  });

  it("devolve null para entrada vazia ou só espaços", () => {
    expect(
      render(<BbCodeRenderer source="" />).container.firstChild,
    ).toBeNull();
    const { container } = render(<BbCodeRenderer source={"   \n\t  "} />);
    expect(container.firstChild).toBeNull();
  });
});
