"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Falar com `/api/favoritos` a partir do browser, sem espalhar `fetch` pelas
 * páginas.
 *
 * Regra: **falhar aqui nunca impede guardar no browser.** O localStorage é a
 * via principal de quem não tem conta e a cópia local de quem tem. Se a rede
 * ou a sessão falharem, o favorito fica guardado à mesma e a conta
 * sincroniza-se mais tarde — é por isso que a importação em `/meu-espaco`
 * continua a existir.
 *
 * Dependências:
 * - lib/personal/types
 *
 * Utilizado por:
 * - components/personal/PersonalProvider.tsx
 */

import type { PersonalKind } from "@/lib/personal/types";

/** `true` se a conta aceitou, `false` se não há sessão ou a rede falhou. */
export async function pushFavourite(
  kind: PersonalKind,
  slug: string,
): Promise<boolean> {
  try {
    const response = await fetch("/api/favoritos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: [{ kind, slug, savedAt: new Date().toISOString() }],
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function removeFavourite(
  kind: PersonalKind,
  slug: string,
): Promise<boolean> {
  try {
    const response = await fetch(
      `/api/favoritos?kind=${encodeURIComponent(kind)}&slug=${encodeURIComponent(slug)}`,
      { method: "DELETE" },
    );
    return response.ok;
  } catch {
    return false;
  }
}
