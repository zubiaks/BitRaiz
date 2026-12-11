import type { MetadataRoute } from "next";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Ficheiros de `content/` que não são conteúdo publicável: os mesmos
 * que os loaders ignoram (README, templates, `_templates`). Sem isto o
 * sitemap anuncia URLs que respondem 404.
 */
function isPublishable(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower !== "readme.md" &&
    !lower.startsWith("template-") &&
    !lower.startsWith("_")
  );
}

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
        if (name.startsWith(".") || !isPublishable(name)) continue;
        recurse(full);
        continue;
      }
      if (!name.endsWith(ext) || !isPublishable(name)) continue;

      const text = readFileSync(full, "utf8");
      const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      const dateMatch = fmMatch?.[1].match(/updatedAt:\s*([\d-]+)/);
      const statusMatch = fmMatch?.[1].match(/status:\s*(.+)/);

      // ··· Tanto `laboratorios` como `projetos` só entram no sitemap em
      // estado `Publicado`. A regra uniforme evita o silêncio anterior:
      // um projeto `Em desenvolvimento` (como `plataforma/bitraiz.md`) ia
      // para o sitemap e o Google indexava uma página que ainda muda.
      // A página continua acessível pelo slug — só não é convidada a indexar.
      const dirName = dir.split(sep).pop() ?? "";
      if (
        (dirName === "laboratorios" || dirName === "projetos") &&
        statusMatch &&
        statusMatch[1].trim() !== "Publicado"
      ) {
        continue;
      }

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
    { url: "/projetos", priority: 0.7, changeFrequency: "weekly" },
    { url: "/contribuir", priority: 0.8, changeFrequency: "weekly" },
    { url: "/contribuir/mural", priority: 0.6, changeFrequency: "weekly" },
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
    ...walkContent(join(process.cwd(), "content/projetos")).map((e) => ({
      url: `${baseUrl}/projetos/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  return [...staticPages, ...dynamicPages];
}
