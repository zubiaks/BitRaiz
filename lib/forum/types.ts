/**
 * BitRaiz
 *
 * Responsabilidade: definir os tipos, categorias, limites, árvore dinâmica
 * e tópicos iniciais do fórum da comunidade.
 */

export const FORUM_CATEGORIES = [
  "redes",
  "linux",
  "git",
  "laboratorios",
  "duvidas",
] as const;

export type ForumCategory = (typeof FORUM_CATEGORIES)[number];

export const FORUM_CATEGORY_LABELS: Record<ForumCategory, string> = {
  redes: "Redes & TCP/IP",
  linux: "Linux & CLI",
  git: "Git",
  laboratorios: "Laboratórios",
  duvidas: "Dúvidas de Aula",
};

export const FORUM_LIMITS = {
  titleMin: 5,
  titleMax: 140,
  bodyMin: 10,
  bodyMax: 4000,
  authorMax: 80,
  tagsMax: 6,
  tagMaxLength: 28,
} as const;

export type ForumReply = {
  id: string;
  author: string;
  authorId?: string | null;
  body: string;
  createdAt: string;
  hidden?: boolean;
  editedAt?: string | null;
  deletedByAuthorAt?: string | null;
};

export type ForumThread = {
  id: string;
  slug: string;
  category: ForumCategory;
  title: string;
  body: string;
  author: string;
  authorId?: string | null;
  tags?: readonly string[];
  labHref?: string;
  resolved: boolean;
  locked?: boolean;
  createdAt: string;
  editedAt?: string | null;
  deletedByAuthorAt?: string | null;
  replies: ForumReply[];
};

export function isForumCategory(value: unknown): value is ForumCategory {
  return (
    typeof value === "string" &&
    (FORUM_CATEGORIES as readonly string[]).includes(value)
  );
}

export function slugifyForumTitle(title: string): string {
  const normalized = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);

  return normalized || "topico";
}

export const SEED_FORUM_THREADS: readonly ForumThread[] = [
  {
    id: "seed-arp",
    slug: "arp-gratuito-e-conflitos-vlan",
    category: "redes",
    title:
      "Como diagnosticar conflitos ARP entre VLANs no Packet Tracer / Lab DNS?",
    body: "Notas rápidas da aula prática: quando verificar a tabela ARP, limpar entradas estáticas e confirmar o gateway antes de culpar o DNS.",
    author: "Turma CET",
    tags: ["arp", "vlan", "dns"],
    labHref: "/laboratorios/redes/laboratorio-002-dns",
    resolved: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    replies: [],
  },
  {
    id: "seed-linux-ssh",
    slug: "ssh-chaves-e-permissoes-vm-linux",
    category: "linux",
    title: "Permissões ~/.ssh e primeiro acesso na VM Linux",
    body: "Checklist de 60 segundos: chmod 700 ~/.ssh, chmod 600 authorized_keys e validação de serviço antes do teste prático.",
    author: "Turma CET",
    tags: ["ssh", "vm", "linux"],
    labHref: "/laboratorios/linux/laboratorio-001-vm-linux",
    resolved: true,
    createdAt: "2026-12-12T18:30:00.000Z",
    replies: [],
  },
];

export const FORUM_NODE_KINDS = ["area", "folder", "subfolder"] as const;
export type ForumNodeKind = (typeof FORUM_NODE_KINDS)[number];

export const FORUM_VISIBILITIES = [
  "public",
  "members",
  "cohort",
  "admin",
] as const;
export type ForumVisibility = (typeof FORUM_VISIBILITIES)[number];

export type ForumCohortStatus = "active" | "archived" | "hidden";

export type ForumCohortConfig = {
  rulesSummary: string;
  requireRulesAck: boolean;
  status: ForumCohortStatus;
  inviteCodeEnabled?: boolean;
};

export type ForumNode = {
  id: string;
  slug: string;
  name: string;
  description: string;
  parentId: string | null;
  kind: ForumNodeKind;
  position: number;
  visibility: ForumVisibility;
  /** Quando true, apenas staff com permissão de moderação/gestão cria tópicos. */
  isLocked: boolean;
  /** ID opcional de categoria legada para compatibilidade com 0.18.1. */
  legacyCategory?: ForumCategory;
  /** Configuração opcional quando visibility === "cohort". */
  cohort?: ForumCohortConfig;
};

export const SEED_FORUM_NODES: readonly ForumNode[] = [
  {
    id: "area-noc",
    slug: "noc-broadcast",
    name: "NOC & Broadcast",
    description: "Comunicações centrais, regras e estado da plataforma.",
    parentId: null,
    kind: "area",
    position: 10,
    visibility: "public",
    isLocked: false,
  },
  {
    id: "folder-avisos",
    slug: "avisos-do-kernel",
    name: "Avisos do Kernel",
    description: "Novidades, regras e janelas de manutenção.",
    parentId: "area-noc",
    kind: "folder",
    position: 10,
    visibility: "public",
    isLocked: true,
  },
  {
    id: "folder-handshake",
    slug: "handshake-inicial",
    name: "Handshake Inicial",
    description: "Apresentações e primeiros passos na comunidade.",
    parentId: "area-noc",
    kind: "folder",
    position: 20,
    visibility: "public",
    isLocked: false,
  },
  {
    id: "area-redes",
    slug: "redes-conectividade",
    name: "Redes & Conectividade",
    description: "Diagnóstico, switching, roteamento e serviços.",
    parentId: null,
    kind: "area",
    position: 20,
    visibility: "public",
    isLocked: false,
    legacyCategory: "redes",
  },
  {
    id: "area-sistemas",
    slug: "sistemas-shell",
    name: "Sistemas & Shell",
    description: "Linux, Windows, máquinas virtuais e contentores.",
    parentId: null,
    kind: "area",
    position: 30,
    visibility: "public",
    isLocked: false,
    legacyCategory: "linux",
  },
  {
    id: "area-codigo",
    slug: "codigo-automacao",
    name: "Código & Automação",
    description: "Git, scripts e ferramentas de engenharia.",
    parentId: null,
    kind: "area",
    position: 40,
    visibility: "public",
    isLocked: false,
    legacyCategory: "git",
  },
  {
    id: "area-labs",
    slug: "bancada-de-labs",
    name: "Bancada de Labs",
    description: "Dúvidas e runbooks ligados aos laboratórios do site.",
    parentId: null,
    kind: "area",
    position: 50,
    visibility: "public",
    isLocked: false,
    legacyCategory: "laboratorios",
  },
  {
    id: "area-hardware",
    slug: "hardware-oficina",
    name: "Hardware & Oficina",
    description: "PCs, upgrades, periféricos e resolução de avarias.",
    parentId: null,
    kind: "area",
    position: 60,
    visibility: "public",
    isLocked: false,
  },
  {
    id: "area-fora-terminal",
    slug: "fora-da-terminal",
    name: "Fora da Terminal",
    description: "Espaço livre para conversa geral fora da informática.",
    parentId: null,
    kind: "area",
    position: 90,
    visibility: "public",
    isLocked: false,
    legacyCategory: "duvidas",
  },
];
