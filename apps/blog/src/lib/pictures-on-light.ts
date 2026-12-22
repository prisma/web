/**
 * Pictures in posts with a transparent ground and dark lines or labels, drawn
 * for a white page. In dark mode they sit on a white tile. Add a picture here
 * when it has no ground of its own and part of it disappears on the dark page.
 *
 * Screenshots with a transparent window shadow don't belong here: the window
 * brings its own ground, and a tile would frame it twice.
 */
const PICTURES_ON_LIGHT = new Set([
  "/announcing-prisma-2-zq1s745db8i5/imgs/gqbGz7b.png",
  "/announcing-prisma-2-zq1s745db8i5/imgs/l1Jg54Y.png",
  "/cockroach-ga-5JrD9XVWQDYL/imgs/cockroach-diagram.png",
  "/connections-edges-nodes-in-relay-758d358aa4c7/imgs/0-sPafc6eXHJvRSJhZ.png",
  "/enabling-cors-for-express-graphql-apollo-server-1ef999bfb38d/imgs/1-m6QGz5tXtLt7uVapNCpBEw.png",
  "/fullstack-nextjs-graphql-prisma-2-fwpc6ds155/imgs/cursor-pagination.png",
  "/fullstack-nextjs-graphql-prisma-2-fwpc6ds155/imgs/offset-skip-take.png",
  "/fullstack-nextjs-graphql-prisma-oklidw1rhw/imgs/database-url-breakdown.png",
  "/how-do-graphql-remote-schemas-work-7118237c89d7/imgs/1-nmcFbnUg7ooxjlZ8z-GLQA.png",
  "/prisma-2-beta-b7bcl0gd8d8e/imgs/83djlkl.png",
  "/prisma-migrate-dx-primitives/imgs/diff-execute-db.png",
  "/prisma-migrate-dx-primitives/imgs/diff-history-db.png",
  "/prisma-migrate-ga-b5eno5g08d0b/imgs/2020-12-migrate-development-workflow.png",
  "/prisma-migrate-ga-b5eno5g08d0b/imgs/2020-12-migrate-production-workflow.png",
  "/prisma-migrate-preview-b5eno5g08d0b/imgs/2020-12-migrate-development-workflow.png",
  "/prisma-migrate-preview-b5eno5g08d0b/imgs/2020-12-migrate-production-workflow.png",
  "/top-5-reasons-to-use-graphql-b60cfa683511/imgs/1-OPs5D2XrAcFI1hDay-_nEQ.png",
  "/vscode-extension-prisma-rust-webassembly/imgs/before-after.webp",
]);

export function needsLightTile(src: unknown): boolean {
  return typeof src === "string" && PICTURES_ON_LIGHT.has(src.replace(/^\/blog\//, "/"));
}

export const picturesOnLight: readonly string[] = [...PICTURES_ON_LIGHT];
