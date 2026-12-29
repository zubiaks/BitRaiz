/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato do armazenamento dos espaços do Anel 3.
 *
 * Porque é um contrato e não uma classe: a verificação de pertença tem de
 * acontecer **aqui**, não na rota. Uma rota que lê a pertença e depois chama
 * `listMaterials` pode esquecer-se de a verificar; um método que recebe
 * `userId` e devolve `null` quando não é membro não pode.
 *
 * Dependências:
 * - lib/spaces/types
 *
 * Utilizado por:
 * - lib/spaces/index.ts
 * - lib/spaces/stores/postgres-spaces.ts
 */

import type {
  Space,
  SpaceInvite,
  SpaceMaterial,
  SpaceRole,
} from "@/lib/spaces/types";

export type SpaceStore = {
  /** O espaço, se `userId` for membro. `null` em qualquer outro caso. */
  findSpaceFor: (userId: string, slug: string) => Promise<SpaceView | null>;

  /** Todos os espaços de que `userId` é membro. */
  listSpacesFor: (
    userId: string,
  ) => Promise<Array<Space & { role: SpaceRole }>>;

  /** `null` se não for membro. Nunca lança por falta de pertença. */
  listMaterials: (
    userId: string,
    spaceId: string,
  ) => Promise<SpaceMaterial[] | null>;

  /**
   * Publicar exige `gestor`. Devolve `null` se não o for — a autorização é
   * uma condição do armazenamento, não uma checagem que se pode saltar.
   */
  createMaterial: (
    userId: string,
    spaceId: string,
    material: Omit<SpaceMaterial, "id" | "spaceId" | "createdAt" | "updatedAt">,
  ) => Promise<SpaceMaterial | null>;

  /**
   * Editar exige `gestor`. `null` se não for gestor ou o material não existir
   * no espaço. O `slug` **não** é editável — muda-lo quebraria links para o
   * material. Só `title`, `body` e `published` são atualizáveis.
   */
  updateMaterial: (
    userId: string,
    spaceId: string,
    materialId: string,
    patch: { title?: string; body?: string; published?: boolean },
  ) => Promise<SpaceMaterial | null>;

  /**
   * Apagar exige `gestor`. `true` se apagou, `false` se não é gestor ou o
   * material não existia no espaço.
   */
  deleteMaterial: (
    userId: string,
    spaceId: string,
    materialId: string,
  ) => Promise<boolean>;

  /** Junta `userId` ao espaço do convite. `null` se o convite não servir. */
  redeemInvite: (
    userId: string,
    code: string,
  ) => Promise<{ space: Space; role: SpaceRole } | null>;

  // ── Gestão de espaços (apenas admin) ──────────────────────────────────────

  /** Criar um espaço. O utilizador que cria fica automaticamente como gestor. */
  createSpace: (
    userId: string,
    input: { slug: string; name: string; description?: string },
  ) => Promise<Space | null>;

  /** Resolve um slug para o `id` do espaço, independentemente de pertença. */
  spaceIdBySlug: (slug: string) => Promise<string | null>;

  /** Listar todos os espaços, independentemente de pertença. Apenas admin. */
  listAllSpaces: (
    userId: string,
  ) => Promise<Array<Space & { role: SpaceRole }>>;

  /** Atualizar nome/descrição de um espaço. Apenas admin. */
  updateSpace: (
    userId: string,
    slug: string,
    patch: { name?: string; description?: string },
  ) => Promise<Space | null>;

  /** Apagar um espaço e tudo o que lhe pertence. Apenas admin. */
  deleteSpace: (userId: string, slug: string) => Promise<boolean>;

  // ── Gestão de convites (apenas admin) ─────────────────────────────────────

  /** Criar um convite para um espaço. Apenas admin ou gestor do espaço. */
  createInvite: (
    userId: string,
    spaceId: string,
    input: {
      role?: SpaceRole;
      maxUses?: number;
      expiresAt?: string | null;
    },
  ) => Promise<SpaceInvite | null>;

  /** Listar convites de um espaço. Apenas admin ou gestor do espaço. */
  listInvites: (
    userId: string,
    spaceId: string,
  ) => Promise<SpaceInvite[] | null>;

  /** Revogar um convite (apagar para não ser usado). Apenas admin ou gestor. */
  revokeInvite: (
    userId: string,
    spaceId: string,
    code: string,
  ) => Promise<boolean>;
};

/** O que a rota devolve: o espaço, o teu papel, e os materiais publicados. */
export type SpaceView = {
  space: Space;
  role: SpaceRole;
  materials: SpaceMaterial[];
};
