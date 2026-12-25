"use client";

import {
  isArticleRead,
  normaliseCollection,
  normaliseItem,
  type ArticleProgress,
  type Collection,
  type LabProgress,
  type PersonalState,
  type SavedItem,
} from "@/lib/personal/types";

type RemoteReadingRow = {
  article_slug?: unknown;
  first_read_at?: unknown;
  last_read_at?: unknown;
  updated_at?: unknown;
  deleted_at?: unknown;
};

type RemoteLabRow = {
  lab_slug?: unknown;
  status?: unknown;
  completed_steps?: unknown;
  completed_at?: unknown;
  updated_at?: unknown;
  deleted_at?: unknown;
};

type RemoteCollectionRow = {
  id?: unknown;
  title?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
  deleted_at?: unknown;
};

type RemoteCollectionItemRow = {
  collection_id?: unknown;
  item_slug?: unknown;
  added_at?: unknown;
  updated_at?: unknown;
  deleted_at?: unknown;
};

type SyncApiResponse = {
  reading?: RemoteReadingRow[];
  labs?: RemoteLabRow[];
  collections?: RemoteCollectionRow[];
  collectionItems?: RemoteCollectionItemRow[];
  syncedAt?: string;
};

export type SyncOutcome = {
  state: PersonalState;
  synced: boolean;
  reason?: "offline" | "unauthorized" | "unavailable" | "error";
  syncedAt?: string;
};

const LAST_SYNC_STORAGE_KEY = "bitraiz_progresso_last_sync_at";

function parseIsoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function minIso(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return new Date(a).getTime() <= new Date(b).getTime() ? a : b;
}

function maxIso(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return new Date(a).getTime() >= new Date(b).getTime() ? a : b;
}

export function readLastSyncAt(): string | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return parseIsoOrNull(window.localStorage.getItem(LAST_SYNC_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeLastSyncAt(iso: string): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const valid = parseIsoOrNull(iso);
    if (valid) {
      window.localStorage.setItem(LAST_SYNC_STORAGE_KEY, valid);
    }
  } catch {
    // Ignora falhas de armazenamento silenciosamente.
  }
}

function buildSyncPayload(state: PersonalState, since: string | null) {
  const nowIso = new Date().toISOString();

  const reading = state.articles
    .filter((entry) => entry.slug.trim().length > 0 && isArticleRead(entry))
    .map((entry) => {
      const updatedAt = maxIso(entry.readAt, entry.markedAt) ?? nowIso;
      return {
        articleSlug: entry.slug,
        firstReadAt: minIso(entry.readAt, entry.markedAt) ?? updatedAt,
        lastReadAt: updatedAt,
        readCount: 1,
        updatedAt,
        deletedAt: null,
      };
    });

  const labs = state.labs
    .filter((lab) => lab.slug.trim().length > 0)
    .map((lab) => {
      const isCompleted = Boolean(lab.completedAt) || lab.steps.length >= 3;
      return {
        labSlug: lab.slug,
        status: isCompleted ? ("completed" as const) : ("in_progress" as const),
        completedSteps: lab.steps.map(String),
        startedAt: nowIso,
        completedAt: lab.completedAt ?? (isCompleted ? nowIso : null),
        updatedAt: lab.completedAt ?? nowIso,
        deletedAt: null,
      };
    });

  const collections = state.collections
    .filter((col) => col.id.trim().length > 0 && col.name.trim().length > 0)
    .map((col) => ({
      id: col.id,
      title: col.name,
      description: "",
      sortOrder: 0,
      createdAt: col.createdAt || nowIso,
      updatedAt: col.createdAt || nowIso,
      deletedAt: null,
    }));

  const collectionItems = state.collections.flatMap((col) =>
    col.items.map((item) => ({
      collectionId: col.id,
      itemSlug: `${item.kind}:${item.slug}`,
      addedAt: item.savedAt || nowIso,
      updatedAt: item.savedAt || nowIso,
      deletedAt: null,
    })),
  );

  return {
    since,
    reading,
    labs,
    collections,
    collectionItems,
  };
}

function parseItemSlug(rawSlug: unknown): SavedItem | null {
  if (typeof rawSlug !== "string" || rawSlug.length === 0) return null;
  const sepIndex = rawSlug.indexOf(":");
  if (sepIndex <= 0) return null;
  const kindPart = rawSlug.slice(0, sepIndex);
  const slugPart = rawSlug.slice(sepIndex + 1);
  return normaliseItem({
    kind: kindPart,
    slug: slugPart,
    savedAt: new Date().toISOString(),
  });
}

function mergeRemoteIntoLocalState(
  local: PersonalState,
  remote: SyncApiResponse,
): PersonalState {
  // 1. Leitura de artigos (união aditiva respeitando deleted_at mais recente)
  const articleMap = new Map<string, ArticleProgress>();
  for (const entry of local.articles) {
    articleMap.set(entry.slug, { ...entry });
  }

  for (const row of remote.reading ?? []) {
    const slug = typeof row.article_slug === "string" ? row.article_slug : "";
    if (!slug) continue;

    const deletedAt = parseIsoOrNull(row.deleted_at);
    if (deletedAt) {
      articleMap.delete(slug);
      continue;
    }

    const remoteReadAt =
      parseIsoOrNull(row.last_read_at) ??
      parseIsoOrNull(row.first_read_at) ??
      parseIsoOrNull(row.updated_at);
    const prev = articleMap.get(slug);

    articleMap.set(slug, {
      slug,
      readAt: minIso(prev?.readAt ?? null, remoteReadAt),
      markedAt: prev?.markedAt ?? null,
    });
  }

  // 2. Laboratórios (progressão monotónica: passos somados e conclusão preservada)
  const labMap = new Map<string, LabProgress>();
  for (const lab of local.labs) {
    labMap.set(lab.slug, {
      slug: lab.slug,
      steps: [...lab.steps],
      completedAt: lab.completedAt,
    });
  }

  for (const row of remote.labs ?? []) {
    const slug = typeof row.lab_slug === "string" ? row.lab_slug : "";
    if (!slug) continue;

    const deletedAt = parseIsoOrNull(row.deleted_at);
    if (deletedAt) {
      labMap.delete(slug);
      continue;
    }

    const prev = labMap.get(slug);
    const stepSet = new Set<number>(prev?.steps ?? []);

    if (Array.isArray(row.completed_steps)) {
      for (const s of row.completed_steps) {
        const num = Number(s);
        if (Number.isInteger(num) && num >= 0) stepSet.add(num);
      }
    }

    const sortedSteps = [...stepSet].sort((a, b) => a - b);
    const remoteCompletedAt = parseIsoOrNull(row.completed_at);
    const isCompleted =
      Boolean(prev?.completedAt) ||
      Boolean(remoteCompletedAt) ||
      row.status === "completed";

    labMap.set(slug, {
      slug,
      steps: sortedSteps,
      completedAt: isCompleted
        ? (minIso(prev?.completedAt ?? null, remoteCompletedAt) ??
          prev?.completedAt ??
          remoteCompletedAt ??
          new Date().toISOString())
        : null,
    });
  }

  // 3. Coleções e respetivos itens
  const collectionMap = new Map<string, Collection>();
  for (const col of local.collections) {
    collectionMap.set(col.id, {
      ...col,
      items: [...col.items],
    });
  }

  for (const row of remote.collections ?? []) {
    const id = typeof row.id === "string" ? row.id : "";
    if (!id) continue;

    const deletedAt = parseIsoOrNull(row.deleted_at);
    if (deletedAt) {
      collectionMap.delete(id);
      continue;
    }

    const existing = collectionMap.get(id);
    const title =
      typeof row.title === "string" && row.title.trim().length > 0
        ? row.title.trim()
        : (existing?.name ?? "");

    const normalised = normaliseCollection({
      id,
      name: title,
      items: existing?.items ?? [],
      createdAt:
        existing?.createdAt ??
        parseIsoOrNull(row.created_at) ??
        new Date().toISOString(),
    });

    if (normalised) {
      collectionMap.set(id, normalised);
    }
  }

  for (const entry of remote.collectionItems ?? []) {
    const colId =
      typeof entry.collection_id === "string" ? entry.collection_id : "";
    if (!colId) continue;
    const col = collectionMap.get(colId);
    if (!col) continue;

    const parsedItem = parseItemSlug(entry.item_slug);
    if (!parsedItem) continue;

    const deletedAt = parseIsoOrNull(entry.deleted_at);
    const withoutItem = col.items.filter(
      (i) => !(i.kind === parsedItem.kind && i.slug === parsedItem.slug),
    );

    if (deletedAt) {
      col.items = withoutItem;
    } else {
      const addedAt = parseIsoOrNull(entry.added_at) ?? parsedItem.savedAt;
      col.items = [...withoutItem, { ...parsedItem, savedAt: addedAt }];
    }
  }

  return {
    ...local,
    articles: Array.from(articleMap.values()),
    labs: Array.from(labMap.values()),
    collections: Array.from(collectionMap.values()),
  };
}

/**
 * Sincroniza o estado local com `/api/progresso/sync` de forma *local-first*:
 * nunca lança exceções e devolve sempre um `PersonalState` válido.
 */
export async function syncPersonalStateLocalFirst(
  localState: PersonalState,
): Promise<SyncOutcome> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { state: localState, synced: false, reason: "offline" };
  }

  const since = readLastSyncAt();
  const payload = buildSyncPayload(localState, since);

  // Se não há cookie de sessão, não há sentido em tentar sincronizar:
  // evitar o pedido 401 (e o respetivo aviso na consola do browser) para
  // visitantes que nunca iniciaram sessão. O estado local continua válido.
  if (
    typeof document !== "undefined" &&
    !document.cookie
      .split(";")
      .some(
        (c) =>
          c.trim().startsWith("bitraiz_session=") ||
          c.trim().startsWith("session="),
      )
  ) {
    return { state: localState, synced: false, reason: "unauthorized" };
  }

  try {
    const response = await fetch("/api/progresso/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      return { state: localState, synced: false, reason: "unauthorized" };
    }

    if (response.status === 503) {
      return { state: localState, synced: false, reason: "unavailable" };
    }

    if (!response.ok) {
      return { state: localState, synced: false, reason: "error" };
    }

    const remote = (await response.json()) as SyncApiResponse;
    const mergedState = mergeRemoteIntoLocalState(localState, remote);

    if (remote.syncedAt) {
      writeLastSyncAt(remote.syncedAt);
    } else {
      writeLastSyncAt(new Date().toISOString());
    }

    return {
      state: mergedState,
      synced: true,
      syncedAt: remote.syncedAt,
    };
  } catch {
    return { state: localState, synced: false, reason: "error" };
  }
}
