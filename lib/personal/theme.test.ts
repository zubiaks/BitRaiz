import { describe, expect, it } from "vitest";
import { THEME_KEY, THEME_SCRIPT, resolveTheme } from "@/lib/personal/theme";

describe("lib/personal/theme", () => {
  it("uma escolha explícita ganha à preferência do sistema", () => {
    expect(resolveTheme("light", false)).toBe("light");
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("ambar", true)).toBe("ambar");
    expect(resolveTheme("ambar", false)).toBe("ambar");
  });

  it("«auto» segue o sistema", () => {
    expect(resolveTheme("auto", true)).toBe("light");
    expect(resolveTheme("auto", false)).toBe("dark");
  });

  it("o script corre antes do primeiro pintar e não rebenta sem storage", () => {
    // Tem de ser síncrono e auto-contido: nada de import, nada de await.
    expect(THEME_SCRIPT).toContain("try{");
    expect(THEME_SCRIPT).toContain("catch(e)");
    expect(THEME_SCRIPT).not.toContain("import ");
    expect(THEME_SCRIPT).not.toContain("await ");
  });

  it("o script usa a mesma chave que o seletor", () => {
    expect(THEME_SCRIPT).toContain(THEME_KEY);
    expect(THEME_KEY).toBe("bitraiz:theme");
  });

  it("o script define data-theme e color-scheme", () => {
    expect(THEME_SCRIPT).toContain("setAttribute('data-theme'");
    expect(THEME_SCRIPT).toContain("colorScheme");
  });

  it("o script só aceita valores conhecidos — nada de injetar lixo", () => {
    expect(THEME_SCRIPT).toContain("'light'");
    expect(THEME_SCRIPT).toContain("'dark'");
    expect(THEME_SCRIPT).toContain("'auto'");
    expect(THEME_SCRIPT).toContain("'ambar'");
  });
});
