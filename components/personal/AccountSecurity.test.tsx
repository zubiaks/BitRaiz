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
});
