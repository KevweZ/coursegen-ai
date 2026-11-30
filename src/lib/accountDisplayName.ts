/** Chip / page heading for the signed-in account. Master admin is labeled Admin so a real name is not on camera. */

export function envAdminEmail(): string {
  // Vite only inlines the exact `import.meta.env.VITE_*` form. Optional chaining
  // is left as a runtime lookup and is empty on Cloudflare, so the chip kept the personal name.
  try {
    return String(import.meta.env.VITE_ADMIN_EMAIL ?? '').toLowerCase().trim();
  } catch {
    return '';
  }
}

export function isMasterAdminEmail(
  email: string | null | undefined,
  masterEmail = envAdminEmail(),
): boolean {
  const a = String(email || '').toLowerCase().trim();
  const b = String(masterEmail || '').toLowerCase().trim();
  return !!a && !!b && a === b;
}

export function accountHeaderName(
  user: { email?: string | null; user_metadata?: { full_name?: string } } | null | undefined,
  masterEmail = envAdminEmail(),
): string {
  if (isMasterAdminEmail(user?.email, masterEmail)) return 'Admin';
  const named = String(user?.user_metadata?.full_name || '').trim();
  if (named) return named;
  const local = String(user?.email || '').split('@')[0].trim();
  return local || 'Account';
}

export function accountHeaderInitial(
  user: { email?: string | null; user_metadata?: { full_name?: string } } | null | undefined,
  masterEmail = envAdminEmail(),
): string {
  return (accountHeaderName(user, masterEmail)[0] || 'U').toUpperCase();
}
