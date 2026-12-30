/**
 * BitRaiz — Temas por área.
 *
 * Cada área da plataforma tem a sua própria identidade visual: cor de marca,
 * fundo de cabeçalho e tom de destaque. Isto faz com que quem navega sinta
 * que entrou numa zona diferente, não numa cópia da mesma página.
 *
 * Usado por SiteHeader (deteta a área pelo pathname) e pelas páginas de área
 * (aplicam a cor da marca no cabeçalho local e nos elementos de destaque).
 */

export type AreaId =
  | "home"
  | "wiki"
  | "resources"
  | "labs"
  | "projects"
  | "forum"
  | "spaces"
  | "personal"
  | "account"
  | "loja"
  | "blogs"
  | "reviews"
  | "pm";

export type AreaTheme = {
  id: AreaId;
  label: string;
  /** Cor de marca da área (usada em badges, links ativos, destaques). */
  brand: string;
  /** Cor de tinta sobre a marca cheia (texto dentro de botões da marca). */
  ink: string;
  /** Cor do fundo do cabeçalho local da área. */
  headerBg: string;
  /** Cor secundária da área (usada em elementos de apoio). */
  accent: string;
};

export const AREA_THEMES: Record<AreaId, AreaTheme> = {
  home: {
    id: "home",
    label: "Início",
    brand: "#6366f1",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #6366f1 20%, var(--surface))",
    accent: "#818cf8",
  },
  wiki: {
    id: "wiki",
    label: "Wiki",
    brand: "#27d3ff",
    ink: "#03101d",
    headerBg: "color-mix(in srgb, #27d3ff 20%, var(--surface))",
    accent: "#8edfff",
  },
  resources: {
    id: "resources",
    label: "Recursos",
    brand: "#22c55e",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #22c55e 20%, var(--surface))",
    accent: "#4ade80",
  },
  labs: {
    id: "labs",
    label: "Laboratórios",
    brand: "#f59e0b",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #f59e0b 20%, var(--surface))",
    accent: "#fbbf24",
  },
  projects: {
    id: "projects",
    label: "Projetos",
    brand: "#a855f7",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #a855f7 20%, var(--surface))",
    accent: "#c084fc",
  },
  forum: {
    id: "forum",
    label: "Fórum",
    brand: "#f43f8c",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #f43f8c 20%, var(--surface))",
    accent: "#fb7185",
  },
  spaces: {
    id: "spaces",
    label: "Espaços",
    brand: "#14b8a6",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #14b8a6 20%, var(--surface))",
    accent: "#2dd4bf",
  },
  personal: {
    id: "personal",
    label: "Pessoal",
    brand: "#4c8cff",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #4c8cff 20%, var(--surface))",
    accent: "#60a5fa",
  },
  account: {
    id: "account",
    label: "Conta",
    brand: "#a855f7",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #a855f7 20%, var(--surface))",
    accent: "#c084fc",
  },
  loja: {
    id: "loja",
    label: "Loja",
    brand: "#d97706",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #d97706 20%, var(--surface))",
    accent: "#fcd34d",
  },
  blogs: {
    id: "blogs",
    label: "Blogs",
    brand: "#dc2626",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #dc2626 20%, var(--surface))",
    accent: "#fca5a5",
  },
  reviews: {
    id: "reviews",
    label: "Reviews",
    brand: "#d97706",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #d97706 20%, var(--surface))",
    accent: "#fcd34d",
  },
  pm: {
    id: "pm",
    label: "Mensagens",
    brand: "#0ea5e9",
    ink: "#ffffff",
    headerBg: "color-mix(in srgb, #0ea5e9 20%, var(--surface))",
    accent: "#38bdf8",
  },
} as const;

/** Deteta a área atual a partir do pathname. */
export function areaFromPathname(pathname: string): AreaId {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/wiki")) return "wiki";
  if (pathname.startsWith("/recursos")) return "resources";
  if (pathname.startsWith("/laboratorios")) return "labs";
  if (pathname.startsWith("/projetos")) return "projects";
  if (pathname.startsWith("/forum")) return "forum";
  if (pathname.startsWith("/espacos")) return "spaces";
  if (pathname.startsWith("/perfil") || pathname.startsWith("/definicoes"))
    return "personal";
  if (pathname.startsWith("/loja")) return "loja";
  if (pathname.startsWith("/meu-espaco")) return "spaces";
  if (pathname.startsWith("/blogs")) return "blogs";
  if (pathname.startsWith("/reviews")) return "reviews";
  if (pathname.startsWith("/mensagens") || pathname.startsWith("/pm"))
    return "pm";
  return "home";
}

export function areaTheme(pathname: string): AreaTheme {
  return AREA_THEMES[areaFromPathname(pathname)];
}
