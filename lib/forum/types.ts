/**
 * BitRaiz
 *
 * Responsabilidade: definir os tipos, categorias, limites, árvore dinâmica
 * e tópicos iniciais do fórum da comunidade.
 */

export const FORUM_CATEGORIES = [
  "ajuda",
  "laboratorios",
  "projetos",
  "carreira",
  "meta",
] as const;

export type ForumCategory = (typeof FORUM_CATEGORIES)[number];

/** Informação legível de uma categoria: nome amigável e descrição para não-técnicos. */
export type ForumCategoryInfo = {
  /** Nome curto apresentado na interface (sem jargon). */
  label: string;
  /** Descrição em linguagem simples do que se discute aqui. */
  description: string;
  /** Cor de marca da categoria (usada em badges e links). */
  brand: string;
};

export const FORUM_CATEGORY_INFOS: Record<ForumCategory, ForumCategoryInfo> = {
  ajuda: {
    label: "Ajuda & Dúvidas",
    description:
      "Dúvidas gerais de Linux, redes, programação e resolução de problemas.",
    brand: "#6366f1",
  },
  laboratorios: {
    label: "Laboratórios Práticos",
    description:
      "Exercícios do Lab Zero, sugestões para a Wiki e dúvidas sobre as bancadas.",
    brand: "#27d3ff",
  },
  projetos: {
    label: "Projetos",
    description:
      "Partilha o que estás a construir, pede feedback ou procura colaboradores.",
    brand: "#22c55e",
  },
  carreira: {
    label: "Carreira",
    description:
      "Mercado de TI em Portugal, recomendações de software open-source e hardware.",
    brand: "#f59e0b",
  },
  meta: {
    label: "Meta",
    description:
      "Sugestões para a plataforma, reporte de bugs e anúncios oficiais da BitRaiz.",
    brand: "#a855f7",
  },
};

/** Nome amigável da categoria (compatível com o uso anterior). */
export const FORUM_CATEGORY_LABELS: Record<ForumCategory, string> =
  Object.fromEntries(
    Object.entries(FORUM_CATEGORY_INFOS).map(([key, info]) => [
      key,
      info.label,
    ]),
  ) as Record<ForumCategory, string> as Record<ForumCategory, string>;

export const FORUM_CATEGORY_DESCRIPTIONS: Record<ForumCategory, string> =
  Object.fromEntries(
    Object.entries(FORUM_CATEGORY_INFOS).map(([key, info]) => [
      key,
      info.description,
    ]),
  ) as Record<ForumCategory, string> as Record<ForumCategory, string>;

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
  shortId?: number;
  category: ForumCategory;
  title: string;
  body: string;
  author: string;
  authorId?: string | null;
  tags?: readonly string[];
  labHref?: string;
  linkedLabSlug?: string | null;
  resolved: boolean;
  locked?: boolean;
  pinned?: boolean;
  prefixId?: string | null;
  solutionReplyId?: string | null;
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
    id: "seed-nginx-502",
    slug: "erro-502-bad-gateway-nginx-php-fpm",
    shortId: 1,
    category: "ajuda",
    title: "Erro 502 Bad Gateway no Nginx com PHP-FPM",
    body: "Estou a configurar um servidor com Nginx + PHP-FPM e todas as páginas PHP devolvem 502 Bad Gateway. O ficheiro php-fpm.sock existe e tem permissões corretas. Alguém já passou por isto?",
    author: "Ana Silva",
    tags: ["nginx", "php-fpm", "502"],
    resolved: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    replies: [],
  },
  {
    id: "seed-linux-terminal",
    slug: "primeiros-passos-terminal-linux",
    shortId: 2,
    category: "ajuda",
    title: "Primeiros passos no terminal Linux",
    body: "Não consigo navegar por pastas no terminal. Qual a diferença entre cd, ls e pwd? Preciso de uma lista de comandos básicos para começar.",
    author: "Bruno Costa",
    tags: ["linux", "terminal", "iniciante"],
    resolved: true,
    solutionReplyId: "seed-reply-terminal-1",
    createdAt: "2026-12-11T14:30:00.000Z",
    replies: [
      {
        id: "seed-reply-terminal-1",
        author: "Turma CET",
        authorId: null,
        body: "Usa `pwd` para ver onde estás, `ls` para listar ficheiros e `cd pasta` para entrar numa pasta. Começa por `cd ~` para ir à tua pasta pessoal.",
        createdAt: "2026-12-11T15:00:00.000Z",
      },
    ],
  },
  {
    id: "seed-git-conflito",
    slug: "resolver-conflito-merge-git",
    shortId: 3,
    category: "projetos",
    title: "Como resolver conflitos de merge no Git",
    body: "Fiz merge de um branch e deu conflito em vários ficheiros. Não quero perder alterações de ninguém. Qual o fluxo seguro para resolver?",
    author: "Carla Mendes",
    tags: ["git", "merge", "conflito"],
    resolved: false,
    createdAt: "2026-12-12T09:15:00.000Z",
    replies: [],
  },
  {
    id: "seed-lab-dns",
    slug: "laboratorio-dns-configuracao-bind",
    shortId: 4,
    category: "laboratorios",
    title: "Configurar DNS com Bind no Lab Zero",
    body: "No laboratório de redes não consigo fazer a resolução de nomes funcionar com o Bind. O ficheiro named.conf.local parece correto mas as consultas falham.",
    author: "David Sousa",
    tags: ["dns", "bind", "laboratorios"],
    labHref: "/laboratorios/redes/laboratorio-002-dns",
    resolved: false,
    createdAt: "2026-12-12T16:45:00.000Z",
    replies: [],
  },
  {
    id: "seed-emprego-ti",
    slug: "primeiro-emprego-ti-portugal",
    shortId: 5,
    category: "carreira",
    title: "Primeiro emprego em TI em Portugal",
    body: "Acabei o curso e estou a procurar o primeiro emprego em TI. Alguma recomendação de certificações open-source que valorizem no mercado português?",
    author: "Eva Ribeiro",
    tags: ["carreira", "emprego", "certificacoes"],
    resolved: false,
    createdAt: "2026-12-13T11:00:00.000Z",
    replies: [],
  },
  {
    id: "seed-hardware-router",
    slug: "escolher-router-casa-gigabit",
    shortId: 6,
    category: "carreira",
    title: "Router gigabit para casa: recomendação",
    body: "Preciso de um router que aguante fibra gigabit sem sobreaquecer. Algo com openWRT seria ideal. Que modelos recomendam?",
    author: "Filipe Alves",
    tags: ["hardware", "router", "rede"],
    resolved: false,
    createdAt: "2026-12-14T10:30:00.000Z",
    replies: [],
  },
  {
    id: "seed-meta-sugestao",
    slug: "sugestao-nova-categoria-devops",
    shortId: 7,
    category: "meta",
    title: "Sugestão: nova categoria DevOps no fórum",
    body: "Acho que faltava uma categoria dedicada a CI/CD, Docker e Kubernetes. Seria útil para quem está a aprender automação de infraestrutura.",
    author: "Gabriela Lima",
    tags: ["meta", "sugestao", "devops"],
    resolved: false,
    createdAt: "2026-12-14T18:00:00.000Z",
    replies: [],
  },
  {
    id: "seed-ssh-chaves",
    slug: "chaves-ssh-permissoes-vm",
    shortId: 8,
    category: "ajuda",
    title: "Permissões ~/.ssh e primeiro acesso na VM Linux",
    body: "Checklist de 60 segundos: chmod 700 ~/.ssh, chmod 600 authorized_keys e validação de serviço antes do teste prático.",
    author: "Turma CET",
    tags: ["ssh", "vm", "linux"],
    labHref: "/laboratorios/linux/laboratorio-001-vm-linux",
    resolved: true,
    createdAt: "2026-12-12T18:30:00.000Z",
    replies: [],
  },
  {
    id: "seed-projeto-automacao",
    slug: "projeto-automacao-backup-bash",
    shortId: 9,
    category: "projetos",
    title: "Script de backup automático em Bash",
    body: "Partilho um script que faz backup incremental de pastas importantes para um disco externo. Aceito sugestões de melhoria.",
    author: "Hugo Nunes",
    tags: ["bash", "backup", "automacao"],
    resolved: false,
    createdAt: "2026-12-15T09:00:00.000Z",
    replies: [],
  },
  {
    id: "seed-certificacao-rede",
    slug: "certificacao-rede-ccna-ou-comptia",
    shortId: 10,
    category: "carreira",
    title: "CCNA ou CompTIA Network+ para começar?",
    body: "Estou a decidir entre CCNA e Network+ para a primeira certificação de redes. Qual tem mais saída em Portugal atualmente?",
    author: "Ines Duarte",
    tags: ["certificacao", "rede", "carreira"],
    resolved: false,
    createdAt: "2026-12-15T13:20:00.000Z",
    replies: [],
  },
  {
    id: "seed-editor-codigo",
    slug: "melhor-editor-codigo-python-2026",
    shortId: 11,
    category: "projetos",
    title: "Melhor editor de código para Python em 2026",
    body: "Estou a indeciso entre VS Code, PyCharm e Neovim. Alguém pode comparar prós e contras para desenvolvimento Python?",
    author: "João Pereira",
    tags: ["editor", "python", "vscode", "neovim"],
    resolved: false,
    createdAt: "2026-12-16T08:45:00.000Z",
    replies: [],
  },
  {
    id: "seed-anuncio-forum",
    slug: "anuncio-lancamento-forum-bitraiz",
    shortId: 12,
    category: "meta",
    title: "Lançamento do fórum da comunidade BitRaiz",
    body: "O fórum está aberto! Usem este espaço para tirar dúvidas, partilhar projetos e ajudar uns aos outros. Leiam as regras antes de postar.",
    author: "Equipa BitRaiz",
    tags: ["anuncio", "regras", "meta"],
    resolved: false,
    createdAt: "2026-12-10T09:00:00.000Z",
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
    legacyCategory: "ajuda",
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
    legacyCategory: "ajuda",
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
    legacyCategory: "projetos",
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
    legacyCategory: "ajuda",
  },
];
