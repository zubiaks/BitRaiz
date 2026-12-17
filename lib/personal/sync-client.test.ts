import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readLastSyncAt,
  syncPersonalStateLocalFirst,
  writeLastSyncAt,
} from "@/lib/personal/sync-client";
import type { PersonalState } from "@/lib/personal/types";

function makeLocalStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

function makeBaseState(overrides?: Partial<PersonalState>): PersonalState {
  return {
    version: 1,
    favourites: [],
    history: [],
    labs: [],
    articles: [],
    collections: [],
    preferences: {
      theme: "auto",
      level: "todos",
      platforms: [],
    },
    ...overrides,
  };
}

describe("lib/personal/sync-client", () => {
  const storage = makeLocalStorageMock();

  beforeEach(() => {
    storage.clear();
    vi.restoreAllMocks();
    vi.stubGlobal("window", { localStorage: storage });
    vi.stubGlobal("navigator", { onLine: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("persistência de lastSyncAt", () => {
    it("lê null quando não existe valor guardado ou quando a data é inválida", () => {
      expect(readLastSyncAt()).toBeNull();

      storage.setItem("bitraiz_progresso_last_sync_at", "data-invalida");
      expect(readLastSyncAt()).toBeNull();
    });

    it("grava e devolve uma data ISO válida", () => {
      const iso = "2026-12-17T18:30:00.000Z";
      writeLastSyncAt(iso);
      expect(readLastSyncAt()).toBe(iso);
    });

    it("ignora tentativas de gravar datas inválidas", () => {
      writeLastSyncAt("nao-e-uma-data");
      expect(readLastSyncAt()).toBeNull();
    });
  });

  describe("fallback silencioso", () => {
    it("devolve reason: offline sem chamar fetch quando navigator.onLine é false", async () => {
      vi.stubGlobal("navigator", { onLine: false });
      const fetchSpy = vi.fn();
      vi.stubGlobal("fetch", fetchSpy);

      const state = makeBaseState({
        articles: [
          {
            slug: "arp-explicado",
            readAt: "2026-12-10T10:00:00.000Z",
            markedAt: null,
          },
        ],
      });

      const outcome = await syncPersonalStateLocalFirst(state);

      expect(outcome).toEqual({
        state,
        synced: false,
        reason: "offline",
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("devolve reason: unauthorized em resposta 401 sem alterar lastSyncAt", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
      );
      const state = makeBaseState();

      const outcome = await syncPersonalStateLocalFirst(state);

      expect(outcome).toEqual({
        state,
        synced: false,
        reason: "unauthorized",
      });
      expect(readLastSyncAt()).toBeNull();
    });

    it("devolve reason: unavailable em resposta 503 sem alterar lastSyncAt", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
      );
      const state = makeBaseState();

      const outcome = await syncPersonalStateLocalFirst(state);

      expect(outcome).toEqual({
        state,
        synced: false,
        reason: "unavailable",
      });
      expect(readLastSyncAt()).toBeNull();
    });

    it("devolve reason: error em erro HTTP genérico (500) ou exceção de rede", async () => {
      const state = makeBaseState();

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );
      const httpOutcome = await syncPersonalStateLocalFirst(state);
      expect(httpOutcome).toEqual({
        state,
        synced: false,
        reason: "error",
      });

      vi.stubGlobal(
        "fetch",
        vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
      );
      const networkOutcome = await syncPersonalStateLocalFirst(state);
      expect(networkOutcome).toEqual({
        state,
        synced: false,
        reason: "error",
      });
      expect(readLastSyncAt()).toBeNull();
    });
  });

  describe("merge remoto-para-local e atualização de lastSyncAt", () => {
    it("envia since guardado, funde artigos, laboratórios e coleções e persiste syncedAt", async () => {
      const previousSync = "2026-12-15T10:00:00.000Z";
      const nextSync = "2026-12-17T20:00:00.000Z";
      writeLastSyncAt(previousSync);

      const localState = makeBaseState({
        articles: [
          {
            slug: "artigo-local",
            readAt: "2026-12-10T10:00:00.000Z",
            markedAt: null,
          },
          {
            slug: "artigo-apagado",
            readAt: "2026-12-09T10:00:00.000Z",
            markedAt: null,
          },
        ],
        labs: [
          {
            slug: "lab-git",
            steps: [0, 1],
            completedAt: "2026-12-12T12:00:00.000Z",
          },
        ],
        collections: [
          {
            id: "col-redes",
            name: "Redes",
            createdAt: "2026-12-01T10:00:00.000Z",
            items: [
              {
                kind: "artigo",
                slug: "arp-explicado",
                savedAt: "2026-12-01T10:05:00.000Z",
              },
              {
                kind: "artigo",
                slug: "item-removido",
                savedAt: "2026-12-01T10:06:00.000Z",
              },
            ],
          },
        ],
      });

      const fetchSpy = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            reading: [
              {
                article_slug: "artigo-local",
                last_read_at: "2026-12-08T08:00:00.000Z",
                deleted_at: null,
              },
              {
                article_slug: "artigo-remoto",
                last_read_at: "2026-12-16T09:00:00.000Z",
                deleted_at: null,
              },
              {
                article_slug: "artigo-apagado",
                deleted_at: "2026-12-16T10:00:00.000Z",
              },
            ],
            labs: [
              {
                lab_slug: "lab-git",
                status: "in_progress",
                completed_steps: ["1", "2"],
                completed_at: null,
                deleted_at: null,
              },
            ],
            collections: [
              {
                id: "col-redes",
                title: "Redes TCP/IP",
                created_at: "2026-12-01T10:00:00.000Z",
                deleted_at: null,
              },
              {
                id: "col-linux",
                title: "Linux",
                created_at: "2026-12-16T11:00:00.000Z",
                deleted_at: null,
              },
            ],
            collectionItems: [
              {
                collection_id: "col-redes",
                item_slug: "artigo:item-removido",
                deleted_at: "2026-12-16T12:00:00.000Z",
              },
              {
                collection_id: "col-linux",
                item_slug: "recurso:debian",
                added_at: "2026-12-16T12:05:00.000Z",
                deleted_at: null,
              },
            ],
            syncedAt: nextSync,
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
      vi.stubGlobal("fetch", fetchSpy);

      const outcome = await syncPersonalStateLocalFirst(localState);

      expect(outcome.synced).toBe(true);
      expect(outcome.syncedAt).toBe(nextSync);
      expect(readLastSyncAt()).toBe(nextSync);

      // Confirma que `since` foi enviado no body do POST
      const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body as string);
      expect(sentBody.since).toBe(previousSync);

      // Artigos: mantém data mais antiga, adiciona remoto e remove deleted_at
      expect(outcome.state.articles).toEqual([
        {
          slug: "artigo-local",
          readAt: "2026-12-08T08:00:00.000Z",
          markedAt: null,
        },
        {
          slug: "artigo-remoto",
          readAt: "2026-12-16T09:00:00.000Z",
          markedAt: null,
        },
      ]);

      // Laboratórios: progressão monotónica (soma passos e preserva completedAt)
      expect(outcome.state.labs).toEqual([
        {
          slug: "lab-git",
          steps: [0, 1, 2],
          completedAt: "2026-12-12T12:00:00.000Z",
        },
      ]);

      // Coleções e itens
      expect(outcome.state.collections).toHaveLength(2);
      const colRedes = outcome.state.collections.find(
        (c) => c.id === "col-redes",
      );
      const colLinux = outcome.state.collections.find(
        (c) => c.id === "col-linux",
      );

      expect(colRedes?.name).toBe("Redes TCP/IP");
      expect(colRedes?.items.map((i) => `${i.kind}:${i.slug}`)).toEqual([
        "artigo:arp-explicado",
      ]);

      expect(colLinux?.name).toBe("Linux");
      expect(colLinux?.items).toEqual([
        {
          kind: "recurso",
          slug: "debian",
          savedAt: "2026-12-16T12:05:00.000Z",
        },
      ]);
    });
  });
});
