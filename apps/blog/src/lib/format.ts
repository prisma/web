export const formatDate = (iso: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
};

/**
 * A short international date for the listing pages: "26 Aug 2026". Posts still
 * use `formatDate` above.
 */
export const formatShortDate = (iso: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

/** The same date written out, as in the changelog's header: "26 August 2026". */
export const formatLongDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const TAG_ACRONYMS: Record<string, string> = {
  orm: "ORM",
  ai: "AI",
};

export const formatTag = (tag: string) => {
  if (Object.prototype.hasOwnProperty.call(TAG_ACRONYMS, tag)) return TAG_ACRONYMS[tag];
  return tag.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};
