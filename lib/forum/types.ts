/**
 * BitRaiz
 *
 * Responsabilidade: definir os tipos, categorias, limites e tópicos iniciais
 * do fórum da comunidade para o CET de Redes.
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
  body: string;
  createdAt: string;
};

export type ForumThread = {
  id: string;
  slug: string;
  category: ForumCategory;
  title: string;
  body: string;
  author: string;
  tags?: readonly string[];
  labHref?: string;
  resolved: boolean;
  createdAt: string;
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
