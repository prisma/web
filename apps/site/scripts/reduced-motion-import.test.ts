import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const src = new URL("../src", import.meta.url).pathname;

const usesLibraryHook = (code: string) =>
  [
    ...code.matchAll(
      /(?:import|export)\s*\{([^}]*)\}\s*from\s*["'](?:framer-motion|motion)(?:\/[^"']*)?["']/g,
    ),
  ].some(([, names]) => /\buseReducedMotion(?:Config)?\b/.test(names));

test("no component takes useReducedMotion from framer-motion", () => {
  const found = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path))
    .filter((path) => usesLibraryHook(readFileSync(join(src, path), "utf8")));
  assert.deepEqual(
    found,
    [],
    'Import useReducedMotion from "@/lib/use-reduced-motion". The one in framer-motion makes the first browser render differ from the server\'s, which leaves content hidden for visitors with reduced motion.',
  );
});

test("what counts as taking it from framer-motion", () => {
  assert.ok(usesLibraryHook('import { useReducedMotion } from "framer-motion";'));
  assert.ok(
    usesLibraryHook('import {\n  motion,\n  useReducedMotion as reduced,\n} from "motion/react";'),
  );
  assert.ok(usesLibraryHook('import { useReducedMotionConfig } from "framer-motion";'));
  assert.ok(!usesLibraryHook('import { motion } from "framer-motion";'));
  assert.ok(
    !usesLibraryHook(
      'import { motion } from "framer-motion";\nimport { useReducedMotion } from "@/lib/use-reduced-motion";',
    ),
  );
});
