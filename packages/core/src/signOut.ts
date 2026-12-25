/** Signs out and comes back to the page the user was on. */
export const toSignOutHref = (returnUrl: string): string =>
  `/.auth/logout?post_logout_redirect_uri=${encodeURIComponent(returnUrl)}`;

export const getSignOutHref = (): string =>
  toSignOutHref(typeof window === 'undefined' ? '/' : window.location.href);
