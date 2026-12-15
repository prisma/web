/** Text alternative for the point-in-time restore diagram, also used for the guide's Markdown rendition. */
export const PITR_RESTORE_DIAGRAM_TEXT =
  "How a point-in-time restore works: you choose a time in the database's restore window, and Prisma Postgres restores the database as it was then into a new database in the same project, branch and region. The original database is not changed. The most recent 10 minutes can't be chosen.";
