/**
 * Only accept paths of this site as the page to open after login, so that a link to the login page
 * can't send the user to another site. Browsers treat `\` like `/` and ignore tabs and newlines in URLs.
 */
export function getSafeRedirect(redirect: string | null): string {
  if (!redirect || !redirect.startsWith('/')) return '/';
  const { origin } = window.location;
  try {
    const url = new URL(redirect, origin);
    const path = url.pathname + url.search + url.hash;
    // the path itself can start with `//` after `.` and `..` are resolved
    return url.origin === origin && !path.startsWith('//') ? path : '/';
  } catch {
    return '/';
  }
}
