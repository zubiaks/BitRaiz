export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_SITE_URL is required in production.");
    }
    return "http://localhost:3000";
  }
  try {
    new URL(raw);
    return raw.replace(/\/$/, ""); // trim trailing slash
  } catch {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${raw}".`);
    }
    return "http://localhost:3000";
  }
}
