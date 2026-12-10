/**
 * Tolt affiliate tracking (the Prisma Affiliate Program).
 *
 * tolt.js reads the affiliate code from the landing URL (`?via=`, which is
 * where `tolt.link/<name>` short links send visitors), reports the click to
 * Tolt, and stores the `tolt_referral` cookie on the parent domain. Console
 * reads that cookie at sign-up and carries it to Stripe, which is how an
 * upgrade is credited to the affiliate. With no tolt.js run there is no click,
 * no cookie, and no commission.
 *
 * The script sets cookies, so it is inserted only once CookieYes holds an
 * analytics grant. It used to be a `type="text/plain"` tag left for CookieYes
 * to switch on, but CookieYes never activated it, so it never ran.
 *
 * tolt.js reads `via` from the URL only when it starts. A client-side
 * navigation drops the query, so a visitor who lands with `?via=`, browses,
 * and grants consent later would load tolt.js on a URL without it. The code
 * seen in this page session is held in memory (never in storage, before
 * consent) and put back on the current URL right before the script loads,
 * the same way as the Freebuff `bfcid` (`lib/freebuff-pixel.ts`).
 *
 * tolt.js has no consent command of its own, so a later withdrawal of
 * analytics consent is handled here: `unloadToltScript` removes the tag and
 * expires the cookies tolt.js set.
 */

export const TOLT_SCRIPT_SRC = "https://cdn.tolt.io/tolt.js";

/** Public program id; tolt.js reads it from the script tag's `data-tolt`. */
export const TOLT_PUBLIC_ID = "fda67739-7ed0-42d2-b716-6da0edbec191";

/** The query parameter Prisma affiliate links use. */
export const TOLT_REFERRAL_PARAM = "via";

/** The affiliate code seen on this page session's URLs, held in memory only. */
let sessionReferral: string | null = null;

/** Forgets the remembered code. For tests. */
export function resetSessionToltReferral() {
  sessionReferral = null;
}

/** Remembers the `via` code on `search`, if any; a URL without one keeps the earlier code. */
export function rememberToltReferral(search: string): void {
  const value = new URLSearchParams(search).get(TOLT_REFERRAL_PARAM);
  if (value) sessionReferral = value;
}

/**
 * Returns `href` with the remembered code added when it carries none, or null
 * when nothing needs to change.
 */
export function withSessionToltReferral(href: string): string | null {
  if (!sessionReferral) return null;
  const url = new URL(href);
  if (url.searchParams.has(TOLT_REFERRAL_PARAM)) return null;
  url.searchParams.set(TOLT_REFERRAL_PARAM, sessionReferral);
  return url.href;
}

/**
 * Inserts tolt.js once. Call it only with analytics consent. Restores the
 * session's `via` code on the current URL first so tolt.js records the click
 * even after client-side navigation.
 */
export function loadToltScript(): boolean {
  if (typeof document === "undefined") return false;
  if (document.querySelector("script[data-tolt]")) return false;

  rememberToltReferral(window.location.search);
  const restored = withSessionToltReferral(window.location.href);
  if (restored) window.history.replaceState(window.history.state, "", restored);

  const script = document.createElement("script");
  script.async = true;
  script.src = TOLT_SCRIPT_SRC;
  script.setAttribute("data-tolt", TOLT_PUBLIC_ID);
  document.head.appendChild(script);
  return true;
}

/** Cookies tolt.js sets on the parent domain. */
export const TOLT_COOKIES = ["tolt_referral", "tolt_data"] as const;

/**
 * Every domain a cookie for `hostname` can be scoped to, longest first:
 * tolt.js scopes its cookies to the registrable parent (`prisma.io` from
 * `www.prisma.io`), which is one of these.
 */
export function cookieDomainsFor(hostname: string): string[] {
  const labels = hostname.split(".");
  const domains: string[] = [];
  for (let i = 0; i < labels.length - 1 || i === 0; i++) domains.push(labels.slice(i).join("."));
  return domains;
}

/**
 * Removes tolt.js and expires its cookies. Call it when analytics consent is
 * withdrawn. A later grant loads the script again.
 */
export function unloadToltScript(): boolean {
  if (typeof document === "undefined") return false;
  const script = document.querySelector("script[data-tolt]");
  script?.remove();
  const expired = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  for (const name of TOLT_COOKIES) {
    document.cookie = `${name}=; ${expired}`;
    for (const domain of cookieDomainsFor(window.location.hostname)) {
      document.cookie = `${name}=; ${expired}; domain=${domain}`;
    }
  }
  const toltWindow = window as Window & { tolt_referral?: unknown; tolt_data?: unknown };
  toltWindow.tolt_referral = null;
  toltWindow.tolt_data = null;
  return Boolean(script);
}
