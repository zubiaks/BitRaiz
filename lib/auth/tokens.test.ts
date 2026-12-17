import { describe, expect, it } from "vitest";
import {
  codeChallenge,
  decodeDraft,
  encodeDraft,
  expiredCookieOptions,
  hashSessionToken,
  randomToken,
  safeEqual,
  safeReturnTo,
  OAUTH_COOKIE,
  SESSION_COOKIE,
} from "@/lib/auth/tokens";

/**
 * Tokens e o rascunho de OAuth.
 *
 * Estes testes cobrem o que, estando errado, abre a porta a outra pessoa:
 * previsibilidade de token, comparação de `state`, e `returnTo` a apontar para
 * fora. São poucos e valem por muitos.
 */
describe("lib/auth/tokens", () => {
  it("gera tokens diferentes e suficientemente longos", () => {
    const a = randomToken();
    const b = randomToken();
    expect(a).not.toBe(b);
    // 32 bytes em base64url: 43 caracteres sem padding.
    expect(a.length).toBeGreaterThanOrEqual(43);
  });

  it("o desafio PKCE é base64url de 32 bytes (sha256)", () => {
    const challenge = codeChallenge("verifier-de-teste");
    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/);
    // sha256 = 32 bytes -> 43 caracteres em base64url sem padding.
    expect(challenge).toHaveLength(43);
  });

  it("o mesmo verifier dá sempre o mesmo desafio, outro verifier não", () => {
    expect(codeChallenge("a")).toBe(codeChallenge("a"));
    expect(codeChallenge("a")).not.toBe(codeChallenge("b"));
  });

  it("hashSessionToken produz SHA-256 hexadecimal determinístico", () => {
    const hashA = hashSessionToken("token-secreto");
    const hashB = hashSessionToken("token-secreto");
    expect(hashA).toBe(hashB);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).not.toBe(hashSessionToken("outro-token"));
  });

  it("safeEqual compara sem sair cedo", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });

  it("o rascunho sobrevive a codificar e descodificar", () => {
    const draft = {
      state: randomToken(24),
      verifier: randomToken(48),
      returnTo: "/perfil",
    };

    expect(decodeDraft(encodeDraft(draft))).toEqual(draft);
  });

  it("um rascunho estragado devolve null em vez de lançar", () => {
    expect(decodeDraft(undefined)).toBeNull();
    expect(decodeDraft("")).toBeNull();
    expect(decodeDraft("nao-e-base64url-valido")).toBeNull();
    expect(decodeDraft(Buffer.from("{}").toString("base64url"))).toBeNull();
    expect(decodeDraft(Buffer.from("null").toString("base64url"))).toBeNull();
  });

  it("recusa um rascunho com campos curtos (state ou verifier fracos)", () => {
    const weak = Buffer.from(
      JSON.stringify({
        state: "curto",
        verifier: "tambem-curto",
        returnTo: "/",
      }),
    ).toString("base64url");

    expect(decodeDraft(weak)).toBeNull();
  });

  it("returnTo só aceita caminhos internos seguros", () => {
    expect(safeReturnTo("/perfil")).toBe("/perfil");
    expect(safeReturnTo("/meu-espaco?tab=favoritos")).toBe(
      "/meu-espaco?tab=favoritos",
    );

    // Open redirect: `//`, `/\`, URL absoluto ou caracteres de controlo.
    expect(safeReturnTo("//evil.example")).toBe("/perfil");
    expect(safeReturnTo("/\\evil.example")).toBe("/perfil");
    expect(safeReturnTo("https://evil.example")).toBe("/perfil");
    expect(safeReturnTo("/perfil\r\nSet-Cookie: x=1")).toBe("/perfil");
    expect(safeReturnTo(`/${"a".repeat(600)}`)).toBe("/perfil");
    expect(safeReturnTo(null)).toBe("/perfil");
    expect(safeReturnTo("")).toBe("/perfil");
  });

  it("o returnTo do rascunho é saneado ao descodificar", () => {
    const hostile = Buffer.from(
      JSON.stringify({
        state: randomToken(24),
        verifier: randomToken(48),
        returnTo: "//evil.example",
      }),
    ).toString("base64url");

    expect(decodeDraft(hostile)?.returnTo).toBe("/perfil");
  });

  it("expiredCookieOptions limpa a cookie com maxAge 0", () => {
    const opts = expiredCookieOptions();
    expect(opts.maxAge).toBe(0);
    expect(opts.httpOnly).toBe(true);
    expect(opts.path).toBe("/");
  });

  it("as cookies não colidem com nomes genéricos", () => {
    expect(SESSION_COOKIE).toContain("bitraiz");
    expect(OAUTH_COOKIE).toContain("bitraiz");
    expect(SESSION_COOKIE).not.toBe(OAUTH_COOKIE);
  });
});
