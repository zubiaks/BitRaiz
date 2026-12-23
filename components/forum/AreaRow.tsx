"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "@/components/forum/Forum.module.css";

type AreaRowProps = {
  area: {
    id: string;
    name: string;
    description: string;
    visibility: string;
    isLocked: boolean;
    children: Array<{ name: string; slug: string }>;
  };
};

export function AreaRow({ area }: AreaRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section key={area.id} className={styles.areaSection}>
      <button
        className={styles.areaHeader}
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        aria-controls={`area-${area.id}`}
      >
        <span className={styles.areaToggle}>{expanded ? "▾" : "▸"}</span>
        {area.isLocked && <span className={styles.badge}>Bloqueada</span>}
        <span className={styles.areaName}>{area.name}</span>
        <span className={styles.areaCount}>
          {area.children.length} subárea
          {area.children.length !== 1 ? "s" : ""}
        </span>
      </button>
      <div
        id={`area-${area.id}`}
        className={`${styles.areaBody} ${expanded ? styles.areaOpen : ""}`}
      >
        {area.description && (
          <p className={styles.areaDescription}>{area.description}</p>
        )}
        <div className={styles.childrenList}>
          {area.children.map((child) => (
            <div key={child.slug} className={styles.childRow}>
              <Link href={`/forum/node/${encodeURIComponent(child.slug)}`}>
                {child.name}
              </Link>
            </div>
          ))}
          {area.children.length === 0 && (
            <p className={styles.emptyNote}>Sem subáreas nesta secção ainda.</p>
          )}
        </div>
      </div>
    </section>
  );
}
