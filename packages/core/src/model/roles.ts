/** `roles` as written on a sitemap entry, view, view column or form column. */
export interface RoleRule {
  allowed?: string[];
}

/** Without a rule everyone may see it. With one, the user must have an allowed role. */
export const isAllowed = (
  rule: RoleRule | undefined,
  user: { roles: string[] } | null,
): boolean => {
  if (!rule) return true;
  return user !== null && (rule.allowed ?? []).some((role) => user.roles.includes(role));
};
