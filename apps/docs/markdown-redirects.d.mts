export interface MarkdownRedirectRule {
  source: string;
  destination: string;
  permanent?: boolean;
  statusCode?: number;
  has?: unknown[];
  missing?: unknown[];
  basePath?: false;
}

/** `R` as the helpers return it: `source` and `destination` may be rewritten. */
export type RewrittenRedirectRule<R extends MarkdownRedirectRule> = Omit<
  R,
  "source" | "destination"
> & { source: string; destination: string };

export const MARKDOWN_SUFFIX: string;
export const MARKDOWN_ONLY_SUFFIX: string;

export function withMarkdownSuffix<R extends MarkdownRedirectRule>(
  rule: R,
  options?: { basePath?: string },
): RewrittenRedirectRule<R>[];

export function withMarkdownSuffixes<R extends MarkdownRedirectRule>(
  rules: R[],
  options?: { basePath?: string },
): RewrittenRedirectRule<R>[];

export function stripMarkdownSuffixes<R extends MarkdownRedirectRule>(
  rules: R[],
): RewrittenRedirectRule<R>[];
