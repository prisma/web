import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const BRUNO_CLI = "@usebruno/cli@4.3.0";
const COLLECTION_NAME = "Prisma REST API";
const EXPERIMENTAL_TAG = "[Experimental]";
const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

type Schema = {
  properties?: Record<string, Schema>;
  required?: string[];
  type?: string;
  oneOf?: Schema[];
  anyOf?: Schema[];
  description?: string;
  pattern?: string;
  format?: string;
  default?: unknown;
  example?: unknown;
};
type Operation = {
  tags?: string[];
  description?: string;
  requestBody?: { content?: Record<string, { schema?: Schema }> };
};
type PathItem = Record<string, unknown>;
type OpenApiSpec = {
  paths?: Record<string, PathItem>;
  tags?: { name?: string }[];
};

// Drop experimental operations so the collection matches the documented API,
// the same way the Postman collection omits the "[Experimental]" folder.
function removeExperimentalOperations(spec: OpenApiSpec): OpenApiSpec {
  const paths: Record<string, PathItem> = {};

  for (const [path, pathItem] of Object.entries(spec.paths ?? {})) {
    const kept: PathItem = {};
    for (const [key, value] of Object.entries(pathItem)) {
      const isExperimental =
        HTTP_METHODS.includes(key) && ((value as Operation).tags ?? []).includes(EXPERIMENTAL_TAG);
      if (!isExperimental) kept[key] = value;
    }

    if (HTTP_METHODS.some((method) => method in kept)) {
      paths[path] = kept;
    }
  }

  return {
    ...spec,
    paths,
    tags: spec.tags?.filter((tag) => tag.name !== EXPERIMENTAL_TAG),
  };
}

// The importer fills a request body with every property and an empty value
// (`false` for a boolean). Adjust the body schemas so the requests are valid:
// a property with a default is sent with that default, and optional properties
// are left out when they cannot be combined with another one, or when an
// empty value is invalid: objects, dates, and ids that must match a pattern.
function prepareRequestBodies(spec: OpenApiSpec): OpenApiSpec {
  const prepared = structuredClone(spec);

  for (const pathItem of Object.values(prepared.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method] as Operation | undefined;
      for (const { schema } of Object.values(operation?.requestBody?.content ?? {})) {
        for (const [name, property] of Object.entries(schema?.properties ?? {})) {
          const isExclusive =
            property.description?.includes("Mutually exclusive with") ||
            operation?.description?.includes(`\`${name}\` cannot be combined with`);
          const variants = [property, ...(property.oneOf ?? []), ...(property.anyOf ?? [])];
          const isObject = variants.some((variant) => variant.type === "object");
          const rejectsEmpty = variants.some(
            ({ format, pattern }) =>
              format !== undefined || (pattern !== undefined && !new RegExp(pattern).test("")),
          );
          if ((isExclusive || isObject || rejectsEmpty) && !schema?.required?.includes(name)) {
            delete schema!.properties![name];
          } else if (property.default !== undefined) {
            property.example ??= property.default;
          }
        }
      }
    }
  }

  return prepared;
}

async function main() {
  const cwd = process.cwd();

  const cachePath = join(cwd, "cache/openapi.json");
  let spec: OpenApiSpec;
  try {
    spec = JSON.parse(await readFile(cachePath, "utf-8"));
  } catch {
    console.error("Failed to read cache/openapi.json — run `pnpm fetch-openapi` first");
    process.exit(1);
  }

  const outputPath = join(cwd, "public/bruno/prisma-rest-api");
  const tempDir = await mkdtemp(join(tmpdir(), "prisma-bruno-"));

  try {
    const specPath = join(tempDir, "openapi.json");
    await writeFile(
      specPath,
      JSON.stringify(prepareRequestBodies(removeExperimentalOperations(spec))),
      "utf-8",
    );

    console.log("Converting OpenAPI spec to a Bruno collection...");

    // `bru import` writes the OpenCollection YAML layout by default and picks up
    // the OAuth2 security scheme from the spec. The Bruno CLI is only needed when
    // the collection is regenerated, so run a pinned version instead of installing it.
    // It runs in the temp directory with relative paths, so only the
    // collection name needs quoting for the shell that `npx.cmd` requires on Windows.
    await execFileAsync(
      "npx",
      [
        "--yes",
        BRUNO_CLI,
        "import",
        "openapi",
        "--source",
        "openapi.json",
        "--output",
        "collection",
        "--collection-name",
        process.platform === "win32" ? `"${COLLECTION_NAME}"` : COLLECTION_NAME,
      ],
      { cwd: tempDir, shell: process.platform === "win32" },
    );

    // The collection is one file per request. Replace the old one as a whole, so
    // requests removed from the spec don't linger, and only once the import worked.
    await rm(outputPath, { recursive: true, force: true });
    await cp(join(tempDir, "collection"), outputPath, { recursive: true });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  console.log(`Generated Bruno collection: ${outputPath}`);
}

main().catch((err) => {
  console.error("Failed to generate Bruno collection:", err);
  process.exit(1);
});
