/**
 * BitRaiz
 *
 * Responsabilidade:
 * Espaços, pertença, convites e materiais em Postgres, sobre a migração 0003.
 *
 * A regra que dá forma a esta classe: **todos os métodos recebem `userId`.**
 * Não há `listMaterials(spaceId)` — se houvesse, alguém chamava-o de uma rota
 * que se esqueceu de verificar a pertença. Recebendo `userId`, a verificação
 * não é uma escolha do chamador.
 *
 * Dependências:
 * - lib/db/dialect
 * - lib/spaces/store, lib/spaces/types
 *
 * Utilizado por:
 * - lib/spaces/index.ts
 */

import "server-only";

import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type { SpaceStore, SpaceView } from "@/lib/spaces/store";
import type {
  Space,
  SpaceInvite,
  SpaceMaterial,
  SpaceMember,
  SpaceRole,
} from "@/lib/spaces/types";

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

function toSpace(row: Record<string, unknown>): Space {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ""),
    createdAt: iso(row.created_at),
  };
}

function toMaterial(row: Record<string, unknown>): SpaceMaterial {
  return {
    id: String(row.id),
    spaceId: String(row.space_id),
    slug: String(row.slug),
    title: String(row.title),
    body: String(row.body),
    published: Boolean(row.published),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toInvite(row: Record<string, unknown>): SpaceInvite {
  return {
    code: String(row.code),
    spaceId: String(row.space_id),
    role: row.role as SpaceRole,
    maxUses: Number(row.max_uses),
    uses: Number(row.uses),
    expiresAt: row.expires_at == null ? null : iso(row.expires_at),
    createdAt: iso(row.created_at),
    createdBy: row.created_by == null ? null : String(row.created_by),
  };
}

export class PostgresSpaceStore implements SpaceStore {
  readonly kind = "postgres:spaces";

  constructor(private readonly db: Dialect) {}

  /** A pertença, lida uma vez por pedido. `null` = não é membro. */
  private async membership(
    userId: string,
    spaceId: string,
    db: Dialect = this.db,
  ): Promise<SpaceMember | null> {
    const { rows } = await db.query(
      `select space_id, user_id, role, joined_at
         from space_members
        where space_id = $1 and user_id = $2`,
      [spaceId, userId],
    );

    if (rows.length === 0) return null;
    const row = rows[0];

    return {
      spaceId: String(row.space_id),
      userId: String(row.user_id),
      role: row.role as SpaceRole,
      joinedAt: iso(row.joined_at),
    };
  }

  async findSpaceFor(userId: string, slug: string): Promise<SpaceView | null> {
    const { rows } = await this.db.query(
      `select id, slug, name, description, created_at from spaces where slug = $1`,
      [slug],
    );
    if (rows.length === 0) return null;

    const space = toSpace(rows[0]);
    const member = await this.membership(userId, space.id);

    // Não é membro: o espaço não existe para ele. Um 404 e não um 403 —
    // um 403 confirmaria que o nome está certo.
    if (!member) return null;

    const materials = (await this.listMaterials(userId, space.id)) ?? [];

    return { space, role: member.role, materials };
  }

  async listSpacesFor(
    userId: string,
  ): Promise<Array<Space & { role: SpaceRole }>> {
    // Duas leituras em vez de um `join`: o motor de teste recusa `join` de
    // propósito (ADR-014), e um `join` aqui não traria nada que duas
    // leituras por chave não tragam. Um utilizador tem poucos espaços.
    const { rows: memberships } = await this.db.query(
      `select space_id, role from space_members where user_id = $1`,
      [userId],
    );

    const entries = await Promise.all(
      memberships.map(async (membership) => {
        const { rows } = await this.db.query(
          `select id, slug, name, description, created_at from spaces where id = $1`,
          [String(membership.space_id)],
        );
        if (rows.length === 0) return null;
        return {
          ...toSpace(rows[0]),
          role: membership.role as SpaceRole,
        };
      }),
    );

    return entries
      .filter((entry): entry is Space & { role: SpaceRole } => entry !== null)
      .sort((a, b) => a.name.localeCompare(b.name, "pt"));
  }

  async listMaterials(
    userId: string,
    spaceId: string,
  ): Promise<SpaceMaterial[] | null> {
    const member = await this.membership(userId, spaceId);
    if (!member) return null;

    // Um membro vê os publicados. Um gestor vê também os rascunhos — é o que
    // lhe permite publicar sem ir à base de dados.
    //
    // Duas instruções e não SQL montado com um `and published = true`: uma
    // consulta que muda de forma conforme o papel é uma consulta que se lê mal
    // e se revê pior.
    const sql =
      member.role === "gestor"
        ? `select id, space_id, slug, title, body, published, created_at, updated_at
             from space_materials
            where space_id = $1
            order by created_at desc`
        : `select id, space_id, slug, title, body, published, created_at, updated_at
             from space_materials
            where space_id = $1 and published = $2
            order by created_at desc`;

    const params: SqlValue[] =
      member.role === "gestor" ? [spaceId] : [spaceId, true];
    const { rows } = await this.db.query(sql, params);

    return rows.map(toMaterial);
  }

  async createMaterial(
    userId: string,
    spaceId: string,
    material: Omit<SpaceMaterial, "id" | "spaceId" | "createdAt" | "updatedAt">,
  ): Promise<SpaceMaterial | null> {
    const member = await this.membership(userId, spaceId);
    if (!member || member.role !== "gestor") return null;

    const id = crypto.randomUUID();
    const now = new Date();

    await this.db.query(
      `insert into space_materials
         (id, space_id, slug, title, body, published, created_by, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        spaceId,
        material.slug,
        material.title,
        material.body,
        material.published,
        userId,
        now,
        now,
      ] satisfies SqlValue[],
    );

    return {
      id,
      spaceId,
      slug: material.slug,
      title: material.title,
      body: material.body,
      published: material.published,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
  }

  async updateMaterial(
    userId: string,
    spaceId: string,
    materialId: string,
    patch: { title?: string; body?: string; published?: boolean },
  ): Promise<SpaceMaterial | null> {
    const member = await this.membership(userId, spaceId);
    if (!member || member.role !== "gestor") return null;

    // Uma leitura primeiro: o `memory.ts` não suporta `coalesce`, e um
    // `update` com só os campos que mudaram obrigaria a montar SQL dinâmico
    // — que se lê mal e se revê pior. Duas queries simples ganham.
    const { rows } = await this.db.query(
      `select id, space_id, slug, title, body, published, created_at, updated_at
         from space_materials
        where id = $1 and space_id = $2`,
      [materialId, spaceId],
    );

    if (rows.length === 0) return null;

    const current = toMaterial(rows[0]);
    const title = patch.title ?? current.title;
    const body = patch.body ?? current.body;
    const published = patch.published ?? current.published;
    const now = new Date();

    await this.db.query(
      `update space_materials
         set title = $1, body = $2, published = $3, updated_at = $4
       where id = $5 and space_id = $6`,
      [title, body, published, now, materialId, spaceId],
    );

    return {
      ...current,
      title,
      body,
      published,
      updatedAt: now.toISOString(),
    };
  }

  async deleteMaterial(
    userId: string,
    spaceId: string,
    materialId: string,
  ): Promise<boolean> {
    const member = await this.membership(userId, spaceId);
    if (!member || member.role !== "gestor") return false;

    const result = await this.db.query(
      `delete from space_materials where id = $1 and space_id = $2`,
      [materialId, spaceId],
    );

    return result.rowCount > 0;
  }

  async redeemInvite(
    userId: string,
    code: string,
  ): Promise<{ space: Space; role: SpaceRole } | null> {
    return this.db.transaction(async (tx) => {
      const { rows } = await tx.query(
        `select code, space_id, role, max_uses, uses, expires_at
           from space_invites
          where code = $1`,
        [code],
      );

      if (rows.length === 0) return null;
      const invite = rows[0];

      const expiresAt =
        invite.expires_at == null ? null : iso(invite.expires_at);
      if (expiresAt && new Date(expiresAt).getTime() < Date.now()) return null;
      if (Number(invite.uses) >= Number(invite.max_uses)) return null;

      const spaceId = String(invite.space_id);
      const role = invite.role as SpaceRole;

      // Já é membro: o convite não é consumido outra vez. Um convite gasto por
      // quem já lá estava seria um convite perdido para outra pessoa.
      const existing = await this.membership(userId, spaceId, tx);
      if (existing) {
        const { rows: spaceRows } = await tx.query(
          `select id, slug, name, description, created_at from spaces where id = $1`,
          [spaceId],
        );
        if (spaceRows.length === 0) return null;
        return { space: toSpace(spaceRows[0]), role: existing.role };
      }

      const now = new Date();
      await tx.query(
        `insert into space_members (space_id, user_id, role, joined_at)
         values ($1, $2, $3, $4)`,
        [spaceId, userId, role, now],
      );

      await tx.query(
        `update space_invites set uses = uses + 1 where code = $1`,
        [code],
      );

      const { rows: spaceRows } = await tx.query(
        `select id, slug, name, description, created_at from spaces where id = $1`,
        [spaceId],
      );
      if (spaceRows.length === 0) return null;

      return { space: toSpace(spaceRows[0]), role };
    });
  }

  private async isAdmin(userId: string): Promise<boolean> {
    const { rows } = await this.db.query(
      `select role from users where id = $1`,
      [userId],
    );
    return rows.length > 0 && String(rows[0].role) === "admin";
  }

  async createSpace(
    userId: string,
    input: { slug: string; name: string; description?: string },
  ): Promise<Space | null> {
    if (!(await this.isAdmin(userId))) return null;

    const id = crypto.randomUUID();
    const now = new Date();

    await this.db.query(
      `insert into spaces (id, slug, name, description, created_at)
       values ($1, $2, $3, $4, $5)`,
      [id, input.slug, input.name, input.description ?? null, now],
    );

    await this.db.query(
      `insert into space_members (space_id, user_id, role, joined_at)
       values ($1, $2, $3, $4)`,
      [id, userId, "gestor", now],
    );

    return {
      id,
      slug: input.slug,
      name: input.name,
      description: input.description ?? "",
      createdAt: now.toISOString(),
    };
  }

  async spaceIdBySlug(slug: string): Promise<string | null> {
    const { rows } = await this.db.query(
      `select id from spaces where slug = $1`,
      [slug],
    );
    if (rows.length === 0) return null;
    return String(rows[0].id);
  }

  async listAllSpaces(
    userId: string,
  ): Promise<Array<Space & { role: SpaceRole }>> {
    if (!(await this.isAdmin(userId))) return [];
    const { rows } = await this.db.query(
      `select id, slug, name, description, created_at from spaces order by name`,
    );

    return rows.map((row) => ({
      ...toSpace(row),
      role: "admin" as SpaceRole,
    }));
  }

  async updateSpace(
    userId: string,
    slug: string,
    patch: { name?: string; description?: string },
  ): Promise<Space | null> {
    if (!(await this.isAdmin(userId))) return null;

    const { rows: spaceRows } = await this.db.query(
      `select id from spaces where slug = $1`,
      [slug],
    );
    if (spaceRows.length === 0) return null;
    const spaceId = String(spaceRows[0].id);

    const { name, description } = patch;
    const now = new Date();

    if (name !== undefined) {
      await this.db.query(
        `update spaces set name = $1, updated_at = $2 where id = $3`,
        [name, now, spaceId],
      );
    }
    if (description !== undefined) {
      await this.db.query(
        `update spaces set description = $1, updated_at = $2 where id = $3`,
        [description ?? null, now, spaceId],
      );
    }

    const { rows } = await this.db.query(
      `select id, slug, name, description, created_at from spaces where id = $1`,
      [spaceId],
    );
    return rows.length > 0 ? toSpace(rows[0]) : null;
  }

  async deleteSpace(userId: string, slug: string): Promise<boolean> {
    if (!(await this.isAdmin(userId))) return false;

    const { rows } = await this.db.query(
      `select id from spaces where slug = $1`,
      [slug],
    );
    if (rows.length === 0) return false;
    const spaceId = String(rows[0].id);

    // Apagar convites e membros em cascata: a base de dados não tem ON DELETE
    // CASCADE nestas tabelas (migração 0003), por isso fazemos à mão.
    await this.db.query(`delete from space_invites where space_id = $1`, [
      spaceId,
    ]);
    await this.db.query(`delete from space_members where space_id = $1`, [
      spaceId,
    ]);
    await this.db.query(`delete from space_materials where space_id = $1`, [
      spaceId,
    ]);

    const result = await this.db.query(`delete from spaces where id = $1`, [
      spaceId,
    ]);

    return result.rowCount > 0;
  }

  async createInvite(
    userId: string,
    spaceId: string,
    input: {
      role?: SpaceRole;
      maxUses?: number;
      expiresAt?: string | null;
    },
  ): Promise<SpaceInvite | null> {
    const member = await this.membership(userId, spaceId);
    if (!member || (member.role !== "gestor" && !(await this.isAdmin(userId))))
      return null;

    const id = crypto.randomUUID();
    const now = new Date();
    const role = input.role ?? "membro";
    const maxUses = input.maxUses ?? 1;

    await this.db.query(
      `insert into space_invites
       (code, space_id, role, max_uses, uses, expires_at, created_by, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, spaceId, role, maxUses, 0, input.expiresAt ?? null, userId, now],
    );

    return {
      code: id,
      spaceId,
      role,
      maxUses,
      uses: 0,
      expiresAt: input.expiresAt ?? null,
      createdAt: now.toISOString(),
      createdBy: userId,
    };
  }

  async listInvites(
    userId: string,
    spaceId: string,
  ): Promise<SpaceInvite[] | null> {
    const member = await this.membership(userId, spaceId);
    if (!member || (member.role !== "gestor" && !(await this.isAdmin(userId))))
      return null;

    const { rows } = await this.db.query(
      `select code, space_id, role, max_uses, uses, expires_at, created_at, created_by
         from space_invites
        where space_id = $1
        order by created_at desc`,
      [spaceId],
    );

    return rows.map(toInvite);
  }

  async revokeInvite(
    userId: string,
    spaceId: string,
    code: string,
  ): Promise<boolean> {
    const member = await this.membership(userId, spaceId);
    if (!member || (member.role !== "gestor" && !(await this.isAdmin(userId))))
      return false;

    const result = await this.db.query(
      `delete from space_invites where code = $1 and space_id = $2`,
      [code, spaceId],
    );

    return result.rowCount > 0;
  }
}
