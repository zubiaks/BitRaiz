/**
 * BitRaiz
 *
 * Responsabilidade:
 * Gestão do tema (escuro / claro / sistema) com persistência e respeito
 * pela preferência do sistema operativo.
 *
 * Porquê um script inline no <head>: o tema tem de estar aplicado **antes do
 * primeiro pintar**, senão quem escolheu o tema claro vê um flash escuro em
 * cada navegação. Um efeito React chega tarde demais.
 *
 * O script é pequeno, sem dados de utilizador e sem chamadas de rede — não
 * abre exceções de CSP para mais nada.
 *
 * Dependências:
 * - lib/site (chaves de armazenamento)
 */

import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@/lib/site";

export const THEME_KEY = STORAGE_KEYS.theme;

export type ThemeChoice = "auto" | "dark" | "light" | "night";

/** Valor aplicado ao atributo `data-theme` do <html>. Nunca é "auto". */
export type ResolvedTheme = "dark" | "light" | "night";

export function resolveTheme(
  choice: ThemeChoice,
  prefersLight: boolean,
): ResolvedTheme {
  if (choice === "light") return "light";
  if (choice === "dark") return "dark";
  if (choice === "night") return "night";
  return prefersLight ? "light" : "dark";
}

/**
 * Script a injetar no <head>. Mantido como string para não passar pelo
 * bundler — é minúsculo e tem de correr o mais cedo possível.
 *
 * Lê a escolha guardada, cai na preferência do sistema, e marca o <html>
 * com `data-theme`. Se o armazenamento estiver bloqueado, não faz nada e
 * fica o tema escuro por omissão do CSS.
 */
export const THEME_SCRIPT = `(function(){try{
var raw=localStorage.getItem('${THEME_KEY}')||localStorage.getItem('${LEGACY_STORAGE_KEYS.theme}');
var choice=raw==='light'||raw==='dark'||raw==='auto'||raw==='night'?raw:'auto';
var light=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches;
var theme=choice==='auto'?(light?'light':'dark'):choice;
document.documentElement.setAttribute('data-theme',theme);
document.documentElement.style.colorScheme=theme;
}catch(e){}})();`;
