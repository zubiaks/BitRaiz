/**
 * BitRaiz
 *
 * Responsabilidade: fachada pública do módulo do fórum.
 */

import "server-only";

import { cache } from "react";
import {
  addForumReply,
  createForumThread,
  getForumThreadBySlug,
  listForumThreads,
  toggleForumThreadResolved,
} from "./store";
import { mapForumThreadToSearchItem } from "@/lib/search-index";
import type { SearchableItem } from "@/lib/search";

export const getForumThreads = cache(listForumThreads);
export const getForumThread = cache(getForumThreadBySlug);

export const getForumSearchItems = cache(
  async (): Promise<SearchableItem[]> => {
    const threads = await listForumThreads();
    return threads.map(mapForumThreadToSearchItem);
  },
);

export { addForumReply, createForumThread, toggleForumThreadResolved };
