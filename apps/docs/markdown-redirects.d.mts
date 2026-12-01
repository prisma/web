export interface MarkdownRedirectRule {
  source: string;
  destination: string;
  permanent?: boolean;
  statusCode?: number;
  has?: unknown[];
  missing?: unknown[];
  basePath?: false;
}

export const MARKDOWN_SUFFIX: string;
export const MARKDOWN_ONLY_SUFFIX: string;

export function withMarkdownSuffix<R extends MarkdownRedirectRule>(
  rule: R,
  options?: { basePath?: string },
): R[];

export function withMarkdownSuffixes<R extends MarkdownRedirectRule>(
  rules: R[],
  options?: { basePath?: string },
): R[];

export function stripMarkdownSuffixes<R extends MarkdownRedirectRule>(rules: R[]): R[];
