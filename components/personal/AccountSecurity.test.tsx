// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AccountSecurity from "./AccountSecurity";

type Identity = { id: string; provider: string; label: string };
type Session = {
  id: string;
  authMethod: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

function response(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

const identity: Identity = {
  id: "id1",
  provider: "github",
  label: "GitHub",
};
const identity2: Identity = {
  id: "id2",
  provider: "magic_link",
  label: "Link mágico",
};
const session: Session = {
  id: "s1",
  authMethod: "github",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastSeenAt: "2026-01-01T01:00:00.000Z",
  expiresAt: "2026-02-01T00:00:00.000Z",
  isCurrent: true,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AccountSecurity", () => {
  it("desassocia uma identidade e atualiza a lista", async () => {
    let identities = [identity, identity2];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (
          init?.method === "DELETE" &&
          url.includes("/api/auth/identities/")
        ) {
          identities = identities.filter((item) => item.id !== "id1");
          return response(200, { unlinked: true, identityId: "id1" });
        }
        if (url.includes("/api/auth/identities")) {
          return response(200, { identities });
        }
        return response(200, { sessions: [session] });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    const buttons = await screen.findAllByRole("button", {
      name: /^Desassociar/,
    });
    fireEvent.click(buttons[0]);

    await waitFor(() => {
      expect(screen.getByText(/És o único método de entrada/)).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/identities/id1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("mostra sinal de reautenticação quando a API pede login novo", async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (
          init?.method === "DELETE" &&
          url.includes("/api/auth/identities/")
        ) {
          return response(403, { error: "reauth_required" });
        }
        if (url.includes("/api/auth/identities")) {
          return response(200, { identities: [identity, identity2] });
        }
        return response(200, { sessions: [session] });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    const buttons = await screen.findAllByRole("button", {
      name: /^Desassociar/,
    });
    fireEvent.click(buttons[0]);

    expect(await screen.findByText(/autenticação recente/)).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: /^Desassociar/ }),
    ).toHaveLength(2);
  });

  it("desabilita desassociar quando só há um método", async () => {
    const fetchMock = vi.fn(async () =>
      response(200, { identities: [identity], sessions: [session] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    await screen.findByRole("button", { name: /^Desassociar/ });
    expect(
      (
        screen.getByRole("button", {
          name: /^Desassociar/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(screen.getByText(/És o único método de entrada/)).toBeTruthy();
  });

  it("mostra ligação de entrada quando não há sessão", async () => {
    const fetchMock = vi.fn(async () => response(401, {}));
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    const link = await screen.findByRole("link", {
      name: /Entrar com o GitHub/,
    });
    expect(link.getAttribute("href")).toBe("/entrar?voltar=/definicoes");
  });

  it("não repete o método já associado na lista de associação", async () => {
    const fetchMock = vi.fn(async () =>
      response(200, { identities: [identity], sessions: [session] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    // O método continua visível uma vez na lista de métodos, com ação de
    // desassociar.
    expect(
      await screen.findByRole("button", { name: /^Desassociar GitHub/ }),
    ).toBeTruthy();
    expect(
      screen
        .getAllByText("GitHub")
        .filter((element) => !element.classList.contains("sr-only")),
    ).toHaveLength(1);

    // Não deve haver uma segunda linha "GitHub / Associado / Já associado".
    expect(
      screen.queryByRole("button", { name: /GitHub: já associado/i }),
    ).toBeNull();

    // Os métodos ainda não associados continuam disponíveis.
    expect(
      screen.getByRole("button", { name: /Link mágico: associar/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Passkey: associar/i }),
    ).toBeTruthy();
  });

  it("volta ao início com erro quando o link já pertence a outra conta (409)", async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/api/auth/link/challenge") && method === "POST") {
          return response(409, { error: "identity_in_use" });
        }
        if (url.includes("/api/auth/identities")) {
          return response(200, { identities: [identity] });
        }
        return response(200, { sessions: [session] });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    const magicButton = await screen.findByRole("button", {
      name: /link mágico: associar/i,
    });
    fireEvent.click(magicButton);

    const emailInput = await screen.findByLabelText(/E-mail para associar/);
    fireEvent.change(emailInput, { target: { value: "outro@exemplo.pt" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar código/ }));

    expect(
      await screen.findByText(/já está associado a outra conta/i),
    ).toBeTruthy();
    expect(screen.queryByLabelText(/E-mail para associar/)).toBeNull();
    expect(
      screen.getByRole("button", { name: /link mágico: associar/i }),
    ).toBeTruthy();
  });

  it("mantém o código quando a ligação já pertence a outra conta (409)", async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/api/auth/link/challenge") && method === "POST") {
          return response(200, { challengeId: "ch1", requiresOtp: true });
        }
        if (url.includes("/api/auth/link/complete") && method === "POST") {
          return response(409, { error: "identity_in_use" });
        }
        if (url.includes("/api/auth/identities")) {
          return response(200, { identities: [identity] });
        }
        return response(200, { sessions: [session] });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountSecurity />);

    const magicButton = await screen.findByRole("button", {
      name: /link mágico: associar/i,
    });
    fireEvent.click(magicButton);

    const emailInput = await screen.findByLabelText(/E-mail para associar/);
    fireEvent.change(emailInput, { target: { value: "outro@exemplo.pt" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar código/ }));

    const otpInput = await screen.findByLabelText(/Código de 6 dígitos/);
    fireEvent.change(otpInput, { target: { value: "123456" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Associar com código/ }),
    );

    expect(await screen.findByText(/já pertence a outra conta/i)).toBeTruthy();
    expect(screen.getByLabelText(/Código de 6 dígitos/)).toBeTruthy();
    expect(screen.queryByText(/Método associado com sucesso/i)).toBeNull();
  });
});
