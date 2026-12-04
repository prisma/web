import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { FrameworkProvider } from "fumadocs-core/framework";
import type * as PageTree from "fumadocs-core/page-tree";
import {
  OwnedTreeProvider,
  orderTree,
  pickSection,
  rootSections,
  shownSectionUrl,
  useShownSectionUrl,
} from "./owned-tree-provider";

function page(url: string): PageTree.Item {
  return { $id: url, type: "page", name: url, url };
}

function section(id: string, url: string, children: PageTree.Node[]): PageTree.Folder {
  return { $id: id, type: "folder", name: id, root: true, index: page(url), children };
}

// Getting Started lists ORM's release status and a page under no section's
// path; ORM lists the Guides upgrade guide; Guides owns it by path.
const gettingStarted = section("getting-started", "/getting-started", [
  page("/orm/release-status"),
  page("/prisma-compute/deploy"),
]);
const orm = section("orm", "/orm", [page("/orm/models"), page("/guides/upgrade-prisma-orm")]);
const guides = section("guides", "/guides", [page("/guides/upgrade-prisma-orm")]);
const ormV7 = section("orm-v7", "/orm/v7", [page("/orm/v7/models")]);

const tree: PageTree.Root = {
  $id: "root",
  name: "Docs",
  children: [gettingStarted, orm, guides, ormV7],
};
const sections = rootSections(tree);

test("rootSections keeps only root folders, in sidebar order", () => {
  const withPage: PageTree.Root = { ...tree, children: [page("/loose"), ...tree.children] };
  assert.deepEqual(
    rootSections(withPage).map((s) => s.$id),
    ["getting-started", "orm", "guides", "orm-v7"],
  );
});

test("rule 1: a page stays in the section the reader came from when its menu lists it", () => {
  const { chosen, shown } = pickSection(sections, "/guides/upgrade-prisma-orm", orm);
  assert.equal(chosen, orm);
  assert.equal(shown, orm);
});

test("rule 1 does not hold a section whose menu does not list the page", () => {
  const { chosen } = pickSection(sections, "/guides/upgrade-prisma-orm", gettingStarted);
  assert.equal(chosen, guides, "falls through to the section that owns the URL");
});

test("rule 1 ignores a previous section that is no longer in the tree", () => {
  const stale = section("orm", "/orm", [page("/guides/upgrade-prisma-orm")]);
  const { chosen } = pickSection(sections, "/guides/upgrade-prisma-orm", stale);
  assert.equal(chosen, guides);
});

test("rule 2: with no previous section, the section that owns the URL by path", () => {
  assert.equal(pickSection(sections, "/guides/upgrade-prisma-orm", undefined).chosen, guides);
  assert.equal(pickSection(sections, "/orm/release-status", undefined).chosen, orm);
});

test("rule 2 picks the longest matching section URL", () => {
  assert.equal(pickSection(sections, "/orm/v7/models", undefined).chosen, ormV7);
  assert.equal(pickSection(sections, "/orm/models", undefined).chosen, orm);
});

test("rule 2 matches whole path segments, not string prefixes", () => {
  const { chosen } = pickSection(sections, "/ormx/page", undefined);
  assert.equal(chosen, undefined);
});

test("rule 3: a page under no section's path falls back to the first menu that lists it", () => {
  const { chosen, shown } = pickSection(sections, "/prisma-compute/deploy", undefined);
  assert.equal(chosen, undefined, "nothing is reordered");
  assert.equal(shown, gettingStarted);
});

test("orderTree moves the chosen section first with its own $id", () => {
  const ordered = orderTree(tree, guides);
  assert.deepEqual(
    ordered.children.map((node) => node.$id),
    ["guides", "getting-started", "orm", "orm-v7"],
  );
  assert.equal(ordered.$id, "root:guides");
  assert.notEqual(ordered.$id, tree.$id, "the provider memoises on $id");
});

test("orderTree returns the same tree when nothing moves", () => {
  assert.equal(orderTree(tree, undefined), tree);
  assert.equal(orderTree(tree, gettingStarted), tree);
});

test("shownSectionUrl names no section on the docs home or outside every section", () => {
  assert.equal(shownSectionUrl("/", gettingStarted), null);
  assert.equal(shownSectionUrl("/somewhere", undefined), null);
  assert.equal(shownSectionUrl("/orm/models", orm), "/orm");
});

function renderShownUrl(pathname: string) {
  function Probe() {
    return <output>{useShownSectionUrl() ?? "none"}</output>;
  }
  return renderToStaticMarkup(
    <FrameworkProvider
      usePathname={() => pathname}
      useParams={() => ({})}
      useRouter={() => ({ push() {}, refresh() {} })}
    >
      <OwnedTreeProvider tree={tree}>
        <Probe />
      </OwnedTreeProvider>
    </FrameworkProvider>,
  );
}

test("OwnedTreeProvider exposes the shown section to the header crumb and sidebar", () => {
  assert.equal(renderShownUrl("/guides/upgrade-prisma-orm"), "<output>/guides</output>");
  assert.equal(renderShownUrl("/orm/v7/models"), "<output>/orm/v7</output>");
  assert.equal(renderShownUrl("/prisma-compute/deploy"), "<output>/getting-started</output>");
  assert.equal(renderShownUrl("/"), "<output>none</output>");
});
