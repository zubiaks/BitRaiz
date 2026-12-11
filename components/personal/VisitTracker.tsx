"use client";

import { useEffect } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";
import type { PersonalKind } from "@/lib/personal/types";

type Props = {
  kind: PersonalKind;
  slug: string;
};

export default function VisitTracker({ kind, slug }: Props) {
  const { ready, visit } = usePersonal();

  useEffect(() => {
    if (ready) visit(kind, slug);
  }, [kind, ready, slug, visit]);

  return null;
}
