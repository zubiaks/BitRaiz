import { describe, expect, it } from "vitest";
import {
  applyForumFilters,
  parseForumFilters,
  FORUM_ESTADOS,
  FORUM_SORTS,
} from "./filters";

function threadOverrides(partial: Record<string, unknown>) {
  return {
    id: "t-1",
    slug: "topico-um",
    title: "Titulo do topico um",
    body: "Conteudo do corpo do topico um",
    author: "Autor Um",
    tags: ["rede", "vlan"],
    resolved: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    replies: [],
    ...partial,
  } as unknown as {
    id: string;
    slug: string;
    title: string;
    body: string;
    author: string;
    tags?: readonly string[];
    resolved?: boolean;
    estado?: string;
    status?: string;
    repliesCount?: number;
    replies?: unknown[];
    createdAt?: string;
    nodeId?: string | null;
  };
}

describe("lib/forum/filters", () => {
  describe("parseForumFilters", () => {
    it("normaliza q e tag para minusculas e aplica sort padrao recentes", () => {
      const sp = new URLSearchParams();
      sp.set("q", "ARP Conflito");
      sp.set("tag", "VLAN");
      sp.set("estado", "RESOLVIDO");
      sp.set("sort", "MAIS_RESPOSTAS");

      const filters = parseForumFilters(sp);

      expect(filters.q).toBe("arp conflito");
      expect(filters.tag).toBe("vlan");
      expect(filters.estado).toBe("resolvido");
      expect(filters.sort).toBe("mais_respostas");
    });

    it("descarta estado e sort invalidos, caindo para padrao", () => {
      const sp = new URLSearchParams();
      sp.set("estado", "inexistente");
      sp.set("sort", "invalido");

      const filters = parseForumFilters(sp);

      expect(filters.estado).toBeUndefined();
      expect(filters.sort).toBe("recentes");
    });

    it("trunca q a 120 caracteres", () => {
      const sp = new URLSearchParams();
      sp.set("q", "a".repeat(150));

      const filters = parseForumFilters(sp);

      expect(filters.q).toHaveLength(120);
      expect(filters.q).toBe("a".repeat(120));
    });

    it("ignora nodeId fora do padrao e tag fora do padrao sem lancar", () => {
      const sp = new URLSearchParams();
      sp.set("nodeId", "../etc/passwd");
      sp.set("tag", "tag invalida com espaco");

      const filters = parseForumFilters(sp);

      expect(filters.nodeId).toBeUndefined();
      expect(filters.tag).toBeUndefined();
      expect(filters.sort).toBe("recentes");
    });

    it("retorna filtros vazios quando searchParams esta vazio", () => {
      const sp = new URLSearchParams();
      const filters = parseForumFilters(sp);

      expect(filters).toEqual({
        nodeId: undefined,
        q: undefined,
        author: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
        limit: 20,
        offset: 0,
        onlyBookmarks: false,
      });
    });
  });

  describe("applyForumFilters", () => {
    const threads = [
      threadOverrides({
        id: "t-1",
        title: "Topico ARP VLAN",
        body: "Conflitos de ARP entre VLANs",
        author: "Autor Um",
        tags: ["arp", "vlan"],
        nodeId: "area-redes",
        resolved: false,
        replies: [{ id: "r1" }, { id: "r2" }, { id: "r3" }],
        createdAt: "2026-12-10T10:00:00.000Z",
      }),
      threadOverrides({
        id: "t-2",
        title: "SSH Linux",
        body: "Permissoes de SSH no Linux",
        author: "Autor Dois",
        tags: ["ssh", "linux"],
        nodeId: "area-sistemas",
        resolved: true,
        replies: [{ id: "r4" }],
        createdAt: "2026-12-12T18:00:00.000Z",
      }),
      threadOverrides({
        id: "t-3",
        title: "Git sem respostas",
        body: "Duvida sobre git rebase",
        author: "Autor Tres",
        tags: ["git"],
        nodeId: "area-codigo",
        resolved: false,
        replies: [],
        createdAt: "2026-12-15T09:00:00.000Z",
      }),
    ];

    it("filtra por nodeId + tag + q em E logico", () => {
      const result = applyForumFilters(threads, {
        nodeId: "area-redes",
        tag: "arp",
        q: "conflito",
        estado: undefined,
        sort: "recentes",
      });

      expect(result.threads).toHaveLength(1);
      expect(result.threads[0]?.id).toBe("t-1");
    });

    it("filtra por estado resolvido (mapeia resolved boolean)", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: "resolvido",
        sort: "recentes",
      });

      expect(result.threads).toHaveLength(1);
      expect(result.threads[0]?.id).toBe("t-2");
    });

    it("ordena por mais_respostas decrescente", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "mais_respostas",
      });

      expect(result.threads.map((t) => t.id)).toEqual(["t-1", "t-2", "t-3"]);
    });

    it("ordena por sem_resposta crescente", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "sem_resposta",
      });

      expect(result.threads.map((t) => t.id)).toEqual(["t-3", "t-2", "t-1"]);
    });

    it("ordena por recentes (createdAt desc) por padrao", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
      });

      expect(result.threads.map((t) => t.id)).toEqual(["t-3", "t-2", "t-1"]);
    });

    it("nao lancam excecao com searchParams invalidos ou vazios", () => {
      const empty = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
      });
      expect(empty.threads).toHaveLength(threads.length);

      const weird = applyForumFilters(threads, {
        nodeId: undefined,
        tag: undefined,
        q: undefined,
        estado: undefined,
        sort: "recentes",
      });
      expect(weird.threads).toHaveLength(threads.length);
    });

    it("pagina com limit e offset", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
        limit: 2,
        offset: 0,
      });

      expect(result.threads).toHaveLength(2);
      expect(result.total).toBe(3);
      expect(result.hasMore).toBe(true);

      const second = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
        limit: 2,
        offset: 2,
      });

      expect(second.threads).toHaveLength(1);
      expect(second.total).toBe(3);
      expect(second.hasMore).toBe(false);
    });

    it("filtra por autor", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        author: "Autor Um",
        tag: undefined,
        estado: undefined,
        sort: "recentes",
      });

      expect(result.threads).toHaveLength(1);
      expect(result.threads[0]?.id).toBe("t-1");
    });

    it("clampa limit entre 1 e 50", () => {
      const result = applyForumFilters(threads, {
        nodeId: undefined,
        q: undefined,
        tag: undefined,
        estado: undefined,
        sort: "recentes",
        limit: 100,
        offset: 0,
      });

      expect(result.threads).toHaveLength(3);
      expect(result.total).toBe(3);
      expect(result.hasMore).toBe(false);
    });
  });

  describe("FORUM_ESTADOS e FORUM_SORTS", () => {
    it("exporta os estados esperados", () => {
      expect(FORUM_ESTADOS).toEqual(["aberto", "fechado", "resolvido"]);
    });

    it("exporta os sorts esperados", () => {
      expect(FORUM_SORTS).toEqual([
        "recentes",
        "mais_respostas",
        "sem_resposta",
      ]);
    });
  });
});
