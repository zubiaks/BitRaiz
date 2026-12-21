export function authEnabled(): boolean {
  return Boolean(process.env.COMMUNITY_DATABASE_URL?.trim());
}
