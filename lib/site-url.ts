export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!raw) {
    const vercelUrl = process.env.VERCEL_URL?.trim();
    if (vercelUrl) {
      return `https://${vercelUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_SITE_URL is required in production.");
    }

    return "http://localhost:3000";
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Protocolo inválido");
    }
    return raw.replace(/\/+$/, "");
  } catch {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${raw}".`);
    }
    return "http://localhost:3000";
  }
}
