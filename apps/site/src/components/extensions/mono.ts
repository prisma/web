/**
 * Monospace for package names and commands: the site's loaded mono face
 * (Geist Mono, registered in app/layout.tsx as --font-terminal), the same
 * class comparison.tsx uses. The site's `font-mono` token maps to Inter, so it
 * cannot be used here. This lives in a plain module, not in the client
 * copy-command module, so server components get the class string rather than
 * a client reference.
 */
export const MONO = "font-[family-name:var(--font-terminal)]";
