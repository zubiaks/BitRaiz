import { NextRequest, NextResponse } from "next/server";
import type { Dialect } from "@/lib/db/dialect";
import { getPostgresDialect } from "@/lib/db/postgres";

export const dynamic = "force-dynamic";

type ReadingProgressInput = {
  articleSlug: string;
  firstReadAt?: string | null;
  lastReadAt?: string | null;
  readCount?: number;
  updatedAt: string;
  deletedAt?: string | null;
};

type LabStatus = "in_progress" | "completed";

type LabProgressInput = {
  labSlug: string;
  status: LabStatus;
  completedSteps?: string[];
  startedAt?: string | null;
  completedAt?: string | null;
  updatedAt: string;
  deletedAt?: string | null;
};

type CollectionInput = {
  id: string;
  title: string;
  description?: string;
  sortOrder?: number;
  createdAt?: string | null;
  updatedAt: string;
  deletedAt?: string | null;
};

type CollectionItemInput = {
  collectionId: string;
  itemSlug: string;
  addedAt?: string | null;
  updatedAt: string;
  deletedAt?: string | null;
};

type SyncPayload = {
  since?: string | null;
  reading?: ReadingProgressInput[];
  labs?: LabProgressInput[];
  collections?: CollectionInput[];
  collectionItems?: CollectionItemInput[];
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function minDate(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() <= b.getTime() ? a : b;
}

function maxDate(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() >= b.getTime() ? a : b;
}

function normaliseSteps(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .map((step) => String(step ?? "").trim())
          .filter((step) => step.length > 0),
      ),
    );
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const parsed = JSON.parse(raw);
      return normaliseSteps(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Resolve o `user_id` autenticado a partir do pedido.
 * Usa parâmetro explícito em vez de `now()` no `where` para ser compatível
 * com `MemoryDialect` e Postgres.
 */
async function resolveSessionUserId(
  request: NextRequest,
): Promise<string | null> {
  const headerUserId = request.headers.get("x-user-id")?.trim();
  if (headerUserId && UUID_RE.test(headerUserId)) {
    return headerUserId;
  }

  const cookieToken =
    request.cookies.get("bitraiz_session")?.value ??
    request.cookies.get("session")?.value ??
    null;

  if (!cookieToken) return null;

  const db = await getPostgresDialect();
  const { rows } = await db.query(
    `select user_id, expires_at from sessions where token = $1 limit 1`,
    [cookieToken],
  );
  const row = rows[0];
  if (!row?.user_id) return null;

  const expiresAt = parseDate(row.expires_at as string | Date | null);
  if (!expiresAt || expiresAt.getTime() <= Date.now()) {
    return null;
  }

  const userId = String(row.user_id);
  return UUID_RE.test(userId) ? userId : null;
}

async function mergeReadingItem(
  tx: Dialect,
  userId: string,
  item: ReadingProgressInput,
): Promise<void> {
  const slug = String(item.articleSlug ?? "").trim();
  if (!slug) return;

  const incomingUpdatedAt = parseDate(item.updatedAt) ?? new Date();
  const incomingDeletedAt = parseDate(item.deletedAt);
  const incomingFirstRead = parseDate(item.firstReadAt) ?? incomingUpdatedAt;
  const incomingLastRead = parseDate(item.lastReadAt) ?? incomingUpdatedAt;
  const incomingCount = Math.max(1, Number(item.readCount ?? 1) || 1);

  const { rows } = await tx.query(
    `select * from user_reading_progress where user_id = $1 and article_slug = $2 limit 1`,
    [userId, slug],
  );

  if (rows.length === 0) {
    await tx.query(
      `insert into user_reading_progress
        (user_id, article_slug, first_read_at, last_read_at, read_count, updated_at, deleted_at)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userId,
        slug,
        incomingFirstRead,
        incomingLastRead,
        incomingCount,
        incomingUpdatedAt,
        incomingDeletedAt,
      ],
    );
    return;
  }

  const existing = rows[0];
  const existingFirst = parseDate(
    existing.first_read_at as string | Date | null,
  );
  const existingLast = parseDate(existing.last_read_at as string | Date | null);
  const existingUpdated =
    parseDate(existing.updated_at as string | Date | null) ?? new Date(0);
  const existingDeleted = parseDate(
    existing.deleted_at as string | Date | null,
  );
  const existingCount = Math.max(1, Number(existing.read_count ?? 1) || 1);

  const mergedFirst =
    minDate(existingFirst, incomingFirstRead) ?? incomingFirstRead;
  const mergedLast =
    maxDate(existingLast, incomingLastRead) ?? incomingLastRead;
  const mergedUpdated =
    maxDate(existingUpdated, incomingUpdatedAt) ?? incomingUpdatedAt;

  const mergedCount =
    incomingUpdatedAt.getTime() > existingUpdated.getTime()
      ? Math.max(existingCount, incomingCount)
      : existingCount;

  const mergedDeleted =
    incomingUpdatedAt.getTime() >= existingUpdated.getTime()
      ? incomingDeletedAt
      : existingDeleted;

  await tx.query(
    `update user_reading_progress
        set first_read_at = $1,
            last_read_at = $2,
            read_count = $3,
            updated_at = $4,
            deleted_at = $5
      where user_id = $6 and article_slug = $7`,
    [
      mergedFirst,
      mergedLast,
      mergedCount,
      mergedUpdated,
      mergedDeleted,
      userId,
      slug,
    ],
  );
}

async function mergeLabItem(
  tx: Dialect,
  userId: string,
  lab: LabProgressInput,
): Promise<void> {
  const slug = String(lab.labSlug ?? "").trim();
  if (!slug) return;

  const incomingUpdatedAt = parseDate(lab.updatedAt) ?? new Date();
  const incomingDeletedAt = parseDate(lab.deletedAt);
  const incomingStartedAt = parseDate(lab.startedAt) ?? incomingUpdatedAt;
  const incomingSteps = normaliseSteps(lab.completedSteps);
  const incomingStatus: LabStatus =
    lab.status === "completed" ? "completed" : "in_progress";
  const incomingCompletedAt =
    incomingStatus === "completed"
      ? (parseDate(lab.completedAt) ?? incomingUpdatedAt)
      : null;

  const { rows } = await tx.query(
    `select * from user_lab_progress where user_id = $1 and lab_slug = $2 limit 1`,
    [userId, slug],
  );

  if (rows.length === 0) {
    await tx.query(
      `insert into user_lab_progress
        (user_id, lab_slug, status, completed_steps, started_at, completed_at, updated_at, deleted_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId,
        slug,
        incomingStatus,
        JSON.stringify(incomingSteps),
        incomingStartedAt,
        incomingCompletedAt,
        incomingUpdatedAt,
        incomingDeletedAt,
      ],
    );
    return;
  }

  const existing = rows[0];
  const existingStatus: LabStatus =
    existing.status === "completed" ? "completed" : "in_progress";
  const existingSteps = normaliseSteps(existing.completed_steps);
  const existingStarted = parseDate(
    existing.started_at as string | Date | null,
  );
  const existingCompleted = parseDate(
    existing.completed_at as string | Date | null,
  );
  const existingUpdated =
    parseDate(existing.updated_at as string | Date | null) ?? new Date(0);
  const existingDeleted = parseDate(
    existing.deleted_at as string | Date | null,
  );

  const mergedStatus: LabStatus =
    existingStatus === "completed" || incomingStatus === "completed"
      ? "completed"
      : "in_progress";

  const mergedSteps = Array.from(new Set([...existingSteps, ...incomingSteps]));
  const mergedStarted =
    minDate(existingStarted, incomingStartedAt) ?? incomingStartedAt;
  const mergedCompleted =
    mergedStatus === "completed"
      ? minDate(existingCompleted, incomingCompletedAt)
      : null;
  const mergedUpdated =
    maxDate(existingUpdated, incomingUpdatedAt) ?? incomingUpdatedAt;
  const mergedDeleted =
    incomingUpdatedAt.getTime() >= existingUpdated.getTime()
      ? incomingDeletedAt
      : existingDeleted;

  await tx.query(
    `update user_lab_progress
        set status = $1,
            completed_steps = $2,
            started_at = $3,
            completed_at = $4,
            updated_at = $5,
            deleted_at = $6
      where user_id = $7 and lab_slug = $8`,
    [
      mergedStatus,
      JSON.stringify(mergedSteps),
      mergedStarted,
      mergedCompleted,
      mergedUpdated,
      mergedDeleted,
      userId,
      slug,
    ],
  );
}

async function mergeCollectionItem(
  tx: Dialect,
  userId: string,
  collection: CollectionInput,
): Promise<void> {
  const id = String(collection.id ?? "").trim();
  const title = String(collection.title ?? "").trim();
  if (!id || !title) return;

  const incomingUpdatedAt = parseDate(collection.updatedAt) ?? new Date();
  const incomingDeletedAt = parseDate(collection.deletedAt);
  const incomingCreatedAt =
    parseDate(collection.createdAt) ?? incomingUpdatedAt;
  const incomingDescription = String(collection.description ?? "");
  const incomingOrder = Number(collection.sortOrder ?? 0) || 0;

  const { rows } = await tx.query(
    `select * from user_collections where user_id = $1 and id = $2 limit 1`,
    [userId, id],
  );

  if (rows.length === 0) {
    await tx.query(
      `insert into user_collections
        (id, user_id, title, description, sort_order, created_at, updated_at, deleted_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        userId,
        title,
        incomingDescription,
        incomingOrder,
        incomingCreatedAt,
        incomingUpdatedAt,
        incomingDeletedAt,
      ],
    );
    return;
  }

  const existing = rows[0];
  const existingUpdated =
    parseDate(existing.updated_at as string | Date | null) ?? new Date(0);
  const existingCreated = parseDate(
    existing.created_at as string | Date | null,
  );

  if (incomingUpdatedAt.getTime() > existingUpdated.getTime()) {
    await tx.query(
      `update user_collections
          set title = $1,
              description = $2,
              sort_order = $3,
              created_at = $4,
              updated_at = $5,
              deleted_at = $6
        where user_id = $7 and id = $8`,
      [
        title,
        incomingDescription,
        incomingOrder,
        minDate(existingCreated, incomingCreatedAt) ?? incomingCreatedAt,
        incomingUpdatedAt,
        incomingDeletedAt,
        userId,
        id,
      ],
    );
  }
}

async function mergeCollectionEntry(
  tx: Dialect,
  userId: string,
  entry: CollectionItemInput,
): Promise<void> {
  const collectionId = String(entry.collectionId ?? "").trim();
  const itemSlug = String(entry.itemSlug ?? "").trim();
  if (!collectionId || !itemSlug) return;

  const { rows: parentRows } = await tx.query(
    `select id from user_collections where user_id = $1 and id = $2 limit 1`,
    [userId, collectionId],
  );
  if (parentRows.length === 0) return;

  const incomingUpdatedAt = parseDate(entry.updatedAt) ?? new Date();
  const incomingDeletedAt = parseDate(entry.deletedAt);
  const incomingAddedAt = parseDate(entry.addedAt) ?? incomingUpdatedAt;

  const { rows } = await tx.query(
    `select * from user_collection_items
      where user_id = $1 and collection_id = $2 and item_slug = $3 limit 1`,
    [userId, collectionId, itemSlug],
  );

  if (rows.length === 0) {
    await tx.query(
      `insert into user_collection_items
        (user_id, collection_id, item_slug, added_at, updated_at, deleted_at)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        userId,
        collectionId,
        itemSlug,
        incomingAddedAt,
        incomingUpdatedAt,
        incomingDeletedAt,
      ],
    );
    return;
  }

  const existing = rows[0];
  const existingUpdated =
    parseDate(existing.updated_at as string | Date | null) ?? new Date(0);
  const existingAdded = parseDate(existing.added_at as string | Date | null);

  if (incomingUpdatedAt.getTime() > existingUpdated.getTime()) {
    await tx.query(
      `update user_collection_items
          set added_at = $1,
              updated_at = $2,
              deleted_at = $3
        where user_id = $4 and collection_id = $5 and item_slug = $6`,
      [
        minDate(existingAdded, incomingAddedAt) ?? incomingAddedAt,
        incomingUpdatedAt,
        incomingDeletedAt,
        userId,
        collectionId,
        itemSlug,
      ],
    );
  }
}

async function fetchChangesSince(
  db: Dialect,
  userId: string,
  since: Date | null,
) {
  const hasSince = since !== null;

  const [readingRes, labsRes, collectionsRes, itemsRes] = await Promise.all([
    hasSince
      ? db.query(
          `select * from user_reading_progress where user_id = $1 and updated_at > $2 order by updated_at asc`,
          [userId, since],
        )
      : db.query(
          `select * from user_reading_progress where user_id = $1 order by updated_at asc`,
          [userId],
        ),
    hasSince
      ? db.query(
          `select * from user_lab_progress where user_id = $1 and updated_at > $2 order by updated_at asc`,
          [userId, since],
        )
      : db.query(
          `select * from user_lab_progress where user_id = $1 order by updated_at asc`,
          [userId],
        ),
    hasSince
      ? db.query(
          `select * from user_collections where user_id = $1 and updated_at > $2 order by updated_at asc`,
          [userId, since],
        )
      : db.query(
          `select * from user_collections where user_id = $1 order by updated_at asc`,
          [userId],
        ),
    hasSince
      ? db.query(
          `select * from user_collection_items where user_id = $1 and updated_at > $2 order by updated_at asc`,
          [userId, since],
        )
      : db.query(
          `select * from user_collection_items where user_id = $1 order by updated_at asc`,
          [userId],
        ),
  ]);

  return {
    reading: readingRes.rows,
    labs: labsRes.rows.map((row) => ({
      ...row,
      completed_steps: normaliseSteps(row.completed_steps),
    })),
    collections: collectionsRes.rows,
    collectionItems: itemsRes.rows,
    syncedAt: new Date().toISOString(),
  };
}

export async function GET(request: NextRequest) {
  if (!process.env.COMMUNITY_DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "Sincronização na base de dados desativada (sem COMMUNITY_DATABASE_URL).",
      },
      { status: 503 },
    );
  }

  try {
    const userId = await resolveSessionUserId(request);
    if (!userId) {
      return NextResponse.json(
        { error: "Sessão não autenticada." },
        { status: 401 },
      );
    }

    const sinceParam = request.nextUrl.searchParams.get("since");
    const since = sinceParam ? parseDate(sinceParam) : null;
    if (sinceParam && !since) {
      return NextResponse.json(
        { error: "Parâmetro 'since' inválido." },
        { status: 400 },
      );
    }

    const db = await getPostgresDialect();
    const data = await fetchChangesSince(db, userId, since);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("[GET /api/progresso/sync]", error);
    return NextResponse.json(
      { error: "Erro ao obter alterações de progresso." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!process.env.COMMUNITY_DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "Sincronização na base de dados desativada (sem COMMUNITY_DATABASE_URL).",
      },
      { status: 503 },
    );
  }

  try {
    const userId = await resolveSessionUserId(request);
    if (!userId) {
      return NextResponse.json(
        { error: "Sessão não autenticada." },
        { status: 401 },
      );
    }

    const body = (await request.json().catch(() => null)) as SyncPayload | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Payload JSON inválido." },
        { status: 400 },
      );
    }

    const sinceParam = body.since ?? null;
    const since = sinceParam ? parseDate(sinceParam) : null;
    if (sinceParam && !since) {
      return NextResponse.json(
        { error: "Campo 'since' inválido." },
        { status: 400 },
      );
    }

    const db = await getPostgresDialect();

    await db.transaction(async (tx) => {
      for (const item of body.reading ?? []) {
        await mergeReadingItem(tx, userId, item);
      }

      for (const lab of body.labs ?? []) {
        await mergeLabItem(tx, userId, lab);
      }

      for (const collection of body.collections ?? []) {
        await mergeCollectionItem(tx, userId, collection);
      }

      for (const entry of body.collectionItems ?? []) {
        await mergeCollectionEntry(tx, userId, entry);
      }
    });

    const snapshot = await fetchChangesSince(db, userId, since);
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    console.error("[POST /api/progresso/sync]", error);
    return NextResponse.json(
      { error: "Erro ao sincronizar progresso." },
      { status: 500 },
    );
  }
}
