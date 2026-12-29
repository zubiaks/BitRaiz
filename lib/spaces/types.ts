/**
 * BitRaiz
 *
 * Responsabilidade:
 * O que é um espaço (Anel 3) e quem pode fazer o quê dentro dele.
 *
 * Um espaço é um grupo fechado: uma turma, um curso, um clube. Não é «o Anel 2
 * com mais conteúdo» — é um sítio separado, com pertença verificada em cada
 * pedido. A regra vem do Regulamento (artigo 14.9): os controlos de acesso
 * aplicam-se no servidor e na base de dados, nunca só na interface.
 *
 * Dependências:
 * - nenhuma (só tipos)
 *
 * Utilizado por:
 * - lib/spaces/store.ts, lib/spaces/index.ts
 * - app/api/espacos/*, app/espacos/*
 */

/** Dois papéis, não cinco: quem lê e quem publica. Mais é decidir por quem usa. */
export const SPACE_ROLES = ["membro", "gestor"] as const;
export type SpaceRole = (typeof SPACE_ROLES)[number];

export type Space = {
  id: string;
  slug: string;
  name: string;
  description: string;
  createdAt: string;
};

export type SpaceMember = {
  spaceId: string;
  userId: string;
  role: SpaceRole;
  joinedAt: string;
};

export type SpaceMaterial = {
  id: string;
  spaceId: string;
  slug: string;
  title: string;
  body: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SpaceInvite = {
  code: string;
  spaceId: string;
  role: SpaceRole;
  maxUses: number;
  uses: number;
  expiresAt: string | null;
  createdAt: string;
  createdBy: string | null;
};

export function isSpaceRole(value: unknown): value is SpaceRole {
  return SPACE_ROLES.includes(value as SpaceRole);
}

/** Quem pode publicar e convidar. Um sítio só, para não haver duas verdades. */
export function canManage(role: SpaceRole | null): boolean {
  return role === "gestor";
}

/**
 * Um espaço só existe para quem é membro.
 *
 * Devolver `null` em vez de lançar é deliberado: quem não é membro tem de ver
 * o mesmo que veria se o espaço não existisse. Um 403 diferente de um 404 diz
 * a quem tenta adivinhar que acertou no nome.
 */
export function visibleTo(member: SpaceMember | null): boolean {
  return member !== null;
}
