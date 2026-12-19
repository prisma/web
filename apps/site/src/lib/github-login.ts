// GitHub usernames are 1–39 characters, alphanumeric or hyphens, and cannot
// start or end with a hyphen. The avatar URL is the profile plus `.png`,
// which redirects to avatars.githubusercontent.com.
const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

/** The account login in a github.com profile or repository URL, or null. */
export function githubLogin(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  const segments = url.pathname.split("/").filter(Boolean);
  // /orgs/{login}/… is an organization page. The first segment is the route,
  // not the account, so the avatar login is the one after it.
  const login = segments[0]?.toLowerCase() === "orgs" ? segments[1] : segments[0];
  if (!login || !GITHUB_LOGIN.test(login)) return null;
  return login;
}

/** `https://github.com/{login}.png` for a GitHub URL, or null. */
export function githubAvatarUrl(href: string): string | null {
  const login = githubLogin(href);
  return login ? `https://github.com/${login}.png` : null;
}
