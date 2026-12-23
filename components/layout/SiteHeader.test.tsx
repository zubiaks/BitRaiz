// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SiteHeader from "./SiteHeader";

let mockPathname = "/";

const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
};

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => mockRouter,
}));

let mockAuthEnabledValue = false;

vi.mock("@/lib/auth/client", () => ({
  authEnabled: () => mockAuthEnabledValue,
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function isInDocument(element: HTMLElement | null): boolean {
  return element !== null && document.body.contains(element);
}

const defaultUser: {
  id: string;
  displayName: string;
  avatarUrl: string | null;
} | null = null;

describe("components/layout/SiteHeader", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    mockFetch.mockClear();
  });

  beforeEach(() => {
    mockPathname = "/";
    mockAuthEnabledValue = false;
    mockFetch.mockReset();
    mockRouter.push.mockReset();
    mockRouter.replace.mockReset();
    mockRouter.back.mockReset();
    mockRouter.forward.mockReset();
    mockRouter.refresh.mockReset();
  });

  it("renderiza a marca e a navegação principal", () => {
    render(<SiteHeader user={defaultUser} />);

    expect(isInDocument(screen.getByRole("link", { name: /BitRaiz/i }))).toBe(
      true,
    );
    expect(isInDocument(screen.getByRole("link", { name: /Início/i }))).toBe(
      true,
    );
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
    expect(isInDocument(screen.getByRole("link", { name: /Fórum/i }))).toBe(
      true,
    );
    expect(isInDocument(screen.getByRole("link", { name: /Blogs/i }))).toBe(
      true,
    );
    expect(isInDocument(screen.getByRole("link", { name: /Reviews/i }))).toBe(
      true,
    );
  });

  it("renderiza o botão de menu mobile", () => {
    render(<SiteHeader user={defaultUser} />);

    expect(
      isInDocument(screen.getByRole("button", { name: /Abrir menu/ })),
    ).toBe(true);
  });

  it("sem autenticação: mostra 'Entrar' no menu da conta", async () => {
    mockAuthEnabledValue = false;

    render(<SiteHeader user={defaultUser} />);

    const accountButton = screen.getByRole("button", { name: /Entrar/ });
    fireEvent.click(accountButton);

    await waitFor(() => {
      expect(isInDocument(screen.getByRole("link", { name: /Entrar/i }))).toBe(
        true,
      );
    });
  });

  it("com autenticação: mostra 'Sair (nome)' no menu da conta", async () => {
    mockAuthEnabledValue = true;
    const user = {
      id: "user-1",
      displayName: "Ana",
      avatarUrl: null,
    };

    render(<SiteHeader user={user} />);

    const accountButton = screen.getByRole("button", { name: /Sair \(Ana\)/i });
    fireEvent.click(accountButton);

    await waitFor(() => {
      expect(isInDocument(screen.getByRole("button", { name: /^Sair$/ }))).toBe(
        true,
      );
    });
  });

  it("clicar em Sair chama POST /api/auth/sair", async () => {
    mockAuthEnabledValue = true;
    const user = {
      id: "user-1",
      displayName: "Ana",
      avatarUrl: null,
    };

    mockFetch.mockResolvedValue(Response.json({ ok: true }));

    render(<SiteHeader user={user} />);

    const accountButton = screen.getByRole("button", { name: /Sair \(Ana\)/i });
    fireEvent.click(accountButton);

    await waitFor(() => {
      expect(isInDocument(screen.getByRole("button", { name: /^Sair$/ }))).toBe(
        true,
      );
    });

    const sairButton = screen.getByRole("button", { name: /^Sair$/ });
    fireEvent.click(sairButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/auth/sair", {
        method: "POST",
      });
      expect(mockRouter.push).toHaveBeenCalledWith("/");
      expect(mockRouter.refresh).toHaveBeenCalled();
    });
  });

  it("não navega quando o logout falha", async () => {
    mockAuthEnabledValue = true;
    const user = {
      id: "user-1",
      displayName: "Ana",
      avatarUrl: null,
    };

    mockFetch.mockResolvedValue(
      Response.json({ error: "erro" }, { status: 500 }),
    );

    render(<SiteHeader user={user} />);

    fireEvent.click(screen.getByRole("button", { name: /Sair \(Ana\)/i }));

    const sairButton = await screen.findByRole("button", { name: /^Sair$/ });
    fireEvent.click(sairButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/auth/sair", {
        method: "POST",
      });
    });
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });
});
