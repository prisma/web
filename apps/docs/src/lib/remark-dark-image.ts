import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import type { Image, Root } from "mdast";
import { visit } from "unist-util-visit";

/**
 * Gives a Markdown image a dark-mode twin when one sits next to it in
 * `public/`: `/img/studio/view.png` pairs with `/img/studio/view-dark.png`.
 *
 * The page source stays a plain Markdown image, so agents and the `.md`
 * renditions read one image with its alt text. The site's `img` component
 * (`src/mdx-components.tsx`) shows the dark file when the dark theme is on.
 */
export default function remarkDarkImage({
  publicDir = join(process.cwd(), "public"),
}: { publicDir?: string } = {}) {
  return (tree: Root) => {
    visit(tree, "image", (node: Image) => {
      if (!node.url.startsWith("/")) return;
      const ext = extname(node.url);
      if (!ext) return;
      const darkUrl = `${node.url.slice(0, -ext.length)}-dark${ext}`;
      let darkPath: string;
      try {
        darkPath = decodeURI(darkUrl);
      } catch {
        // A stray `%` in an image URL: leave the image as it is.
        return;
      }
      if (!existsSync(join(publicDir, darkPath))) return;
      node.data ??= {};
      node.data.hProperties ??= {};
      node.data.hProperties.dataDarkSrc = darkUrl;
    });
  };
}
