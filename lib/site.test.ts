import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SITE,
  STORAGE_KEYS,
  LEGACY_STORAGE_KEYS,
  getSiteUrl,
} from "@/lib/site";

/**
 * Identidade.
 *
 * O nome mudou uma vez e mudou em 84 ficheiros. Estes testes existem para a
 * próxima mudança ser uma edição de `lib/site.ts` — e para que um resto da
 * identidade antiga não fique esquecido na interface.
 */

const ROOT = process.cwd();

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("lib/site", () => {
  it("a identidade está num só sítio", () => {
    expect(SITE.name).toBe("BitRaiz");
    expect(SITE.slug).toBe("bitraiz");
    expect(SITE.description.length).toBeGreaterThan(20);
    expect(SITE.locale).toBe("pt_PT");
    expect(SITE.repoUrl).toMatch(/^https:\/\/github\.com\//);
  });

  it("as chaves de armazenamento derivam do nome atual", () => {
    for (const key of Object.values(STORAGE_KEYS)) {
      expect(key).toContain("bitraiz");
    }
  });

  it("as chaves antigas são guardadas só para migrar", () => {
    for (const key of Object.values(LEGACY_STORAGE_KEYS)) {
      expect(key).toContain("camada-zero");
    }
  });

  it("nenhuma chave nova colide com uma antiga", () => {
    const current = new Set(Object.values(STORAGE_KEYS));
    for (const legacy of Object.values(LEGACY_STORAGE_KEYS)) {
      expect(current.has(legacy as never)).toBe(false);
    }
  });
});

describe("getSiteUrl", () => {
  it("usa localhost por omissão fora de produção", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "");

    expect(getSiteUrl()).toBe("http://localhost:3000");
  });

  it("remove barras finais de NEXT_PUBLIC_SITE_URL", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://bitraiz.pt");

    expect(getSiteUrl()).toBe("https://bitraiz.pt");
  });

  it("usa VERCEL_URL como fallback quando NEXT_PUBLIC_SITE_URL não está definida", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "bitraiz-git-preview.vercel.app");

    expect(getSiteUrl()).toBe("https://bitraiz-git-preview.vercel.app");
  });

  it("rejeita protocolos não http(s) em produção", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "ftp://bitraiz.pt");

    expect(() => getSiteUrl()).toThrow(/not a valid URL/);
  });
});

describe("identidade na interface", () => {
  it("o manifest usa o nome atual", () => {
    const manifest = readFileSync(
      join(ROOT, "public/manifest.webmanifest"),
      "utf8",
    );
    expect(manifest).toContain(`"name": "${SITE.name}"`);
    expect(manifest).not.toContain("Camada Zero");
  });

  it("o cartão de partilha existe com o nome atual", () => {
    const og = readFileSync(join(ROOT, `public/og/${SITE.slug}.svg`), "utf8");
    expect(og).toContain(SITE.name);
    expect(og).not.toContain("Camada Zero");
  });

  it("o layout, cabeçalho e rodapé não guardam o nome antigo", () => {
    for (const file of [
      "app/layout.tsx",
      "components/layout/SiteHeader.tsx",
      "components/layout/SiteFooter.tsx",
    ]) {
      const text = readFileSync(join(ROOT, file), "utf8");
      expect(text, file).not.toContain("Camada Zero");
      expect(text, file).not.toContain("camada-zero");
    }
  });

  it("a marca no menu e no rodapé vem de lib/site.ts, não de strings à mão", () => {
    for (const file of [
      "components/layout/SiteHeader.tsx",
      "components/layout/SiteFooter.tsx",
    ]) {
      const text = readFileSync(join(ROOT, file), "utf8");
      expect(text, `${file} não importa SITE`).toContain("@/lib/site");
      // O nome escrito à mão na interface é o que deixou a marca antiga
      // meio trocada durante uma versão inteira. O comentário do topo não
      // conta: o que interessa é o JSX.
      const jsx = text.slice(text.indexOf("export default"));
      expect(jsx, `${file} tem o nome escrito no JSX`).not.toContain(SITE.name);
      expect(jsx, `${file} tem as iniciais escritas no JSX`).not.toMatch(
        /<span>[A-Z]<\/span>/,
      );
    }
  });

  it("o package.json acompanha o nome", () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    expect(pkg.name).toBe(SITE.slug);
  });
});
