import type { MetadataRoute } from "next";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { getSiteUrl } from "@/lib/site-url";

const baseUrl = getSiteUrl();

interface Entry {
  slug: string;
  updatedAt: Date;
}

function walkContent(dir: string, ext = ".md"): Entry[] {
  const entries: Entry[] = [];

  function recurse(current: string) {
    for (const name of readdirSync(current)) {
      const full = join(current, name);
      if (statSync(full).isDirectory()) {
        if (name.startsWith("_") || name.startsWith(".")) continue;
        recurse(full);
        continue;
      }
      if (!name.endsWith(ext)) continue;
      if (name === "README.md") continue;

      const text = readFileSync(full, "utf8");
      const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const dateMatch = fmMatch?.[1].match(/updatedAt:\s*([\d-]+)/);
      const slug = relative(dir, full).replace(/\.md$/, "").replace(/\\/g, "/");

      entries.push({
        slug,
        updatedAt: dateMatch ? new Date(dateMatch[1]) : new Date(),
      });
    }
  }

  recurse(dir);
  return entries;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: "/", priority: 1.0, changeFrequency: "weekly" },
    { url: "/wiki", priority: 0.9, changeFrequency: "weekly" },
    { url: "/recursos", priority: 0.9, changeFrequency: "weekly" },
    { url: "/laboratorios", priority: 0.9, changeFrequency: "weekly" },
    { url: "/regulamento", priority: 0.3, changeFrequency: "yearly" },
    { url: "/codigo-de-conduta", priority: 0.3, changeFrequency: "yearly" },
    { url: "/politica-de-cookies", priority: 0.2, changeFrequency: "yearly" },
    {
      url: "/politica-de-privacidade",
      priority: 0.2,
      changeFrequency: "yearly",
    },
  ].map((p) => ({
    url: `${baseUrl}${p.url}`,
    lastModified: now,
    changeFrequency: p.changeFrequency as "weekly" | "yearly",
    priority: p.priority,
  }));

  const dynamicPages: MetadataRoute.Sitemap = [
    ...walkContent(join(process.cwd(), "content/wiki")).map((e) => ({
      url: `${baseUrl}/wiki/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...walkContent(join(process.cwd(), "content/recursos")).map((e) => ({
      url: `${baseUrl}/recursos/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...walkContent(join(process.cwd(), "content/laboratorios")).map((e) => ({
      url: `${baseUrl}/laboratorios/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticPages, ...dynamicPages];
}
