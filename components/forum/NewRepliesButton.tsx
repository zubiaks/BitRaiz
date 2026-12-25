"use client";

import { useCallback, useEffect, useState } from "react";

async function fetchReplyCount(slug: string): Promise<number> {
  const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (!res.ok) return 0;
  const data = await res.json();
  const thread = data?.thread;
  return thread?.replies?.length ?? 0;
}

export default function NewRepliesButton({
  slug,
  page,
  pageSize,
  total,
}: {
  slug: string;
  page: number;
  pageSize: number;
  total: number;
}) {
  const [remoteCount, setRemoteCount] = useState<number | null>(null);
  const [newReplies, setNewReplies] = useState(0);
  const baseCount = (page - 1) * pageSize;

  const load = useCallback(async () => {
    try {
      setRemoteCount(await fetchReplyCount(slug));
    } catch {
      setRemoteCount(null);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;

    const apply = (count: number) => {
      if (active) setRemoteCount(count);
    };

    void fetchReplyCount(slug)
      .then(apply)
      .catch(() => {
        if (active) setRemoteCount(null);
      });

    const timer = window.setInterval(() => {
      void fetchReplyCount(slug)
        .then(apply)
        .catch(() => {});
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [slug]);

  useEffect(() => {
    function onFocus() {
      void load();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const handleLoad = useCallback(() => {
    setNewReplies(0);
    void load();
  }, [load]);

  const pending =
    remoteCount != null && remoteCount > baseCount + total
      ? remoteCount - (baseCount + total)
      : 0;

  if (pending === 0 && newReplies === 0) return null;

  return (
    <button
      type="button"
      onClick={handleLoad}
      className="ml-2 inline-flex items-center gap-1.5 rounded border border-current/20 bg-current/5 px-2.5 py-1 text-xs font-mono text-current/70 hover:bg-current/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      Existem {pending > 0 ? pending : newReplies} novas respostas — carregar
    </button>
  );
}
