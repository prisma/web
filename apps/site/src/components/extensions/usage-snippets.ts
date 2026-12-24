import {
  getImportPath,
  isDatabase,
  isIntegration,
  isMiddleware,
  type ExtensionEntry,
} from "@prisma-docs/ui/data/extensions";

export type UsageSnippet = {
  title: string;
  file: string;
  code: string;
  /** This step adds the entry to the config's `extensions`, so a migration command follows the setup. */
  registersExtension?: boolean;
};

const middlewareRegistration = (importLine: string, call: string): UsageSnippet[] => [
  {
    title: "Register it on the client",
    file: "src/prisma/db.ts",
    code: `${importLine}
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
  middleware: [${call}],
});`,
  },
];

const HAND_WRITTEN: Record<string, UsageSnippet[]> = {
  postgresql: [
    {
      title: "Configure the database",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Create the client",
      file: "src/prisma/db.ts",
      code: `import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
});`,
    },
  ],
  mongodb: [
    {
      title: "Configure the database",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-mongo/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env['MONGODB_URL']!,
    },
  }),
});`,
    },
    {
      title: "Create the client",
      file: "src/prisma/db.ts",
      code: `import mongo from '@prisma/orm-mongo/runtime';
import { contractFromJson } from '@prisma/orm-mongo/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = mongo({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['MONGODB_URL']!,
  dbName: 'app',
});`,
    },
  ],
  sqlite: [
    {
      title: "Configure the database",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-sqlite/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: './app.db',
    },
  }),
});`,
    },
    {
      title: "Create the client",
      file: "src/prisma/db.ts",
      code: `import sqlite from '@prisma/orm-sqlite/runtime';
import { contractFromJson } from '@prisma/orm-sqlite/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = sqlite({
  contract: contractFromJson<Contract>(contractJson),
  path: './app.db',
});`,
    },
  ],
  mysql: [
    {
      title: "Configure the database",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-mysql/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Create the client",
      file: "src/prisma/db.ts",
      code: `import mysql from '@prisma/orm-mysql/runtime';
import { contractFromJson } from '@prisma/orm-mysql/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = mysql({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
});`,
    },
  ],
  mariadb: [
    {
      title: "Configure the database",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-mariadb/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Create the client",
      file: "src/prisma/db.ts",
      code: `import mariadb from '@prisma/orm-mariadb/runtime';
import { contractFromJson } from '@prisma/orm-mariadb/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = mariadb({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
});`,
    },
  ],
  pgvector: [
    {
      title: "Add a vector column to your contract",
      file: "src/prisma/contract.prisma",
      code: `extension vector {}

types {
  Embedding1536 = pgvector.Vector(1536)
}

model Post {
  id        String         @id @onCreate(uuid())
  title     String
  embedding Embedding1536?
}`,
    },
    {
      title: "Query by similarity",
      file: "src/prisma/similarity-search.ts",
      code: `import { db } from './db';

// queryVector is the search text's embedding: 1536 numbers from
// the same model that made the embeddings you stored.
export async function similaritySearch(queryVector: number[]) {
  const plan = db.sql.public.Post
    .select('id', 'title')
    .select('distance', (f, fns) => fns.cosineDistance(f.embedding, queryVector))
    .orderBy((f, fns) => fns.cosineDistance(f.embedding, queryVector), { direction: 'asc' })
    .limit(10)
    .build();

  return db.query(plan);
}`,
    },
  ],
  postgis: [
    {
      title: "Add a geometry column to your contract",
      file: "src/prisma/contract.prisma",
      code: `extension postgis {}

types {
  Point4326 = postgis.Geometry(4326)
}

model Place {
  id       String    @id @onCreate(uuid())
  name     String
  location Point4326
}`,
    },
    {
      title: "Query by distance",
      file: "src/prisma/places-nearby.ts",
      code: `import { point } from '@prisma/orm-extension-postgis/geojson';
import { db } from './db';

export async function placesNearby(lng: number, lat: number, metres: number) {
  const here = point(lng, lat, 4326);

  return db.orm.public.Place
    .where((p) => p.location.stDwithinMeters(here, metres))
    .orderBy((p) => p.location.stDistanceMeters(here).asc())
    .all();
}`,
    },
  ],
  "postgres-citext": [
    {
      title: "Add a case-insensitive column to your contract",
      file: "src/prisma/contract.prisma",
      code: `extension citext {}

model User {
  id    String        @id @onCreate(uuid())
  email citext.Citext @unique
}`,
    },
    {
      title: "Query without regard to case",
      file: "src/prisma/find-user.ts",
      code: `import { db } from './db';

// findUserByEmail('Ada@Example.com') finds ada@example.com.
export async function findUserByEmail(email: string) {
  return db.orm.public.User.where((u) => u.email.eq(email)).first();
}`,
    },
  ],
  "pg-trgm": [
    {
      title: "Add a trigram index to your contract",
      file: "src/prisma/contract.prisma",
      code: `extension pg_trgm {}

model Post {
  id    String @id @onCreate(uuid())
  title String

  @@index(expression: sql\`"title" gin_trgm_ops\`, type: "gin", name: "post_title_trgm")
}`,
    },
    {
      title: "Search by similarity",
      file: "src/prisma/search-posts.ts",
      code: `import { db } from './db';

// searchPosts('postgress') finds 'A guide to Postgres extensions'.
export async function searchPosts(term: string) {
  return db.orm.public.Post
    .where((p) => p.title.trgmWordSimilar(term))
    .orderBy((p) => p.title.trgmWordDistance(term).asc())
    .limit(10)
    .all();
}`,
    },
  ],
  unaccent: [
    {
      title: "Declare the PostgreSQL extension in your contract",
      file: "src/prisma/contract.prisma",
      code: `extension unaccent {}

model Person {
  id   String @id @onCreate(uuid())
  name String
}`,
    },
    {
      title: "Search without regard to accents",
      file: "src/prisma/search-people.ts",
      code: `import { db } from './db';

// searchPeople('jose') finds 'José Álvarez'. It reads every row of the table:
// the package README shows how to index it, in "Using unaccent".
export async function searchPeople(term: string) {
  return db.orm.public.Person
    .where((p, { fns }) => fns.ilike(fns.unaccent(p.name), fns.unaccent(\`%\${term}%\`)))
    .all();
}`,
    },
  ],
  fuzzystrmatch: [
    {
      title: "Declare the PostgreSQL extension in your contract",
      file: "src/prisma/contract.prisma",
      code: `extension fuzzystrmatch {}

model Person {
  id   String @id @onCreate(uuid())
  name String
}`,
    },
    {
      title: "Match by spelling or by sound",
      file: "src/prisma/match-people.ts",
      code: `import { db } from './db';

// Names at most one edit away: spelledLike('Smith') finds 'Smyth'.
// If any name in the table is longer than 255 characters, the whole query fails.
export async function spelledLike(name: string) {
  return db.orm.public.Person
    .where((p) => p.name.fuzzyLevenshtein(name).lte(1))
    .all();
}

// Names that sound the same: soundsLike('Smithe') finds 'Smith'.
export async function soundsLike(name: string) {
  return db.orm.public.Person
    .where((p, { fns }) => fns.eq(fns.fuzzyDmetaphone(p.name), fns.fuzzyDmetaphone(name)))
    .all();
}`,
    },
  ],
  "postgres-ltree": [
    {
      title: "Add a path column to your contract",
      file: "src/prisma/contract.prisma",
      code: `extension ltree {}

model Category {
  id   String      @id @onCreate(uuid())
  name String
  path ltree.Ltree @unique

  @@index([path], type: "gist", name: "category_path")
}`,
    },
    {
      title: "Query the tree",
      file: "src/prisma/categories.ts",
      code: `import { db } from './db';

// The category at the path and everything below it:
// categoryTree('Top.Science') also finds 'Top.Science.Astronomy'.
export async function categoryTree(path: string) {
  return db.orm.public.Category
    .where((c) => c.path.isDescendantOf(path))
    .orderBy((c) => c.path.asc())
    .all();
}

// From the root down to the category at the path.
export async function breadcrumb(path: string) {
  return db.orm.public.Category
    .where((c) => c.path.isAncestorOf(path))
    .orderBy((c) => c.path.nlevel().asc())
    .all();
}`,
    },
  ],
  supabase: [
    {
      title: "Register it in the config",
      file: "prisma.config.ts",
      registersExtension: true,
      code: `import { definePrismaConfig } from 'prisma/config';
import supabasePack from '@prisma/orm-extension-supabase/pack';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    extensions: [supabasePack],
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Create the role-bound client",
      file: "src/prisma/db.ts",
      code: `import { supabase } from '@prisma/orm-extension-supabase/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = await supabase({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
  // Current projects sign ES256: point at your JWKS endpoint. A legacy
  // HS256 project passes jwtSecret instead, never both.
  jwksUrl: process.env['SUPABASE_JWKS_URL']!,
});

// Per request: await db.asUser(jwt), db.asAnon(), or db.asServiceRole().`,
    },
  ],
  "middleware-cache": middlewareRegistration(
    "import { createCacheMiddleware } from '@prisma/orm-extension-middleware-cache';",
    "createCacheMiddleware()",
  ),
  zod: [
    {
      title: "Install Zod, which your schemas import",
      file: "Terminal",
      code: `npm install zod@4`,
    },
    {
      title: "Define schemas and create the extension",
      file: "src/prisma/zod-extension.ts",
      code: `import { z } from 'zod';
import type { CodecTypes } from 'prisma-orm-extension-zod/codec-types';
import { createZodExtension, defineZodSchema } from 'prisma-orm-extension-zod/column-types';

const Profile = z.object({
  name: z.string().min(1),
  age: z.string().regex(/^\\d+$/).transform(Number),
});

const schemas = { Profile: defineZodSchema(Profile) };
export type SchemaTypes = CodecTypes<typeof schemas>;
export const zodExtension = createZodExtension(schemas, {
  module: './zod-extension', // resolved relative to emitted contract.d.ts
  export: 'SchemaTypes',
});`,
    },
    {
      title: "Add a Zod column to your contract",
      file: "src/prisma/contract.prisma",
      code: `// use prisma-8

capabilities {
  +postgres18
  +postgresDriver
}

model User {
  id      String @id @onCreate(uuid())
  profile zod.Profile

  @@map("users")
}`,
    },
    {
      title: "Register it in the config",
      file: "prisma.config.ts",
      code: `import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { zodExtension } from './src/prisma/zod-extension';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    extensions: [zodExtension.control],
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Emit the contract, and create the table",
      file: "Terminal",
      code: `npx prisma contract emit
npx prisma db update`,
    },
    {
      title: "Register it on the client",
      file: "src/prisma/db.ts",
      code: `import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };
import { zodExtension } from './zod-extension';

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
  extensions: [zodExtension.runtime],
});`,
    },
  ],
  "better-auth": [
    {
      title: "With npm, let Better Auth accept Prisma 8",
      file: "package.json",
      code: `{
  "overrides": {
    "better-auth": {
      "prisma": "$prisma"
    }
  }
}`,
    },
    {
      title: "Install Better Auth",
      file: "Terminal",
      code: `npm install better-auth@~1.7.22`,
    },
    {
      title: "Set Better Auth's secret and your application's address",
      file: ".env",
      code: `# At least 32 random characters, such as the output of: openssl rand -base64 32
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000`,
    },
    {
      title: "Pass your client to Better Auth",
      file: "src/lib/auth.ts",
      code: `import { prismaAdapter } from '@prisma/orm-better-auth';
import { betterAuth } from 'better-auth';
import { db } from '../prisma/db';

export const auth = betterAuth({
  database: prismaAdapter(db),
  emailAndPassword: { enabled: true },
});`,
    },
    {
      title: "Add Better Auth's models to your contract, and create their tables",
      file: "Terminal",
      code: `npx auth@1.7 generate
npx prisma contract emit
npx prisma db update`,
    },
  ],
  sentry: middlewareRegistration(
    "import { sentryMiddleware } from 'prisma-orm-sentry';",
    "sentryMiddleware()",
  ),
  opentelemetry: middlewareRegistration(
    "import { createOtelMiddleware } from 'prisma-orm-extension-opentelemetry';",
    "createOtelMiddleware({ serviceName: 'my-app' })",
  ),
  audit: [
    {
      title: "Register it on the client",
      file: "src/prisma/db.ts",
      code: `import { auditMiddleware } from 'prisma-orm-extension-audit';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const audit = auditMiddleware({
  onAudit: (event) => console.log(event.statement, event.table, event.outcome),
});

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
  middleware: [audit.middleware],
});`,
    },
  ],
  multitenancy: [
    {
      title: "Install the package that sets the current tenant",
      file: "Terminal",
      code: `npm install @modelhub-solutions/multitenancy`,
    },
    {
      title: "Register it on the client, with the models that belong to a tenant",
      file: "src/prisma/db.ts",
      code: `import { multiTenancy } from '@modelhub-solutions/prisma-orm-multitenancy';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
  // Each of these models needs a tenantId field.
  middleware: [multiTenancy({ contract, models: ['Appointment'] })],
});`,
    },
    {
      title: "Run queries as a tenant",
      file: "src/appointments.ts",
      code: `import { runAsTenant } from '@modelhub-solutions/multitenancy';
import { db } from './prisma/db';

export const listAppointments = (tenantId: string) =>
  runAsTenant(tenantId, () => db.orm.public.Appointment.all());`,
    },
  ],
};

/**
 * Registration snippets shown on an extension's detail page. Official
 * extension packs share one layout (a `/control` and a `/runtime` entrypoint),
 * so those are generated. Middleware, database and integration packages register
 * differently and use the hand-written snippets. Community packages document
 * their own layout, so without a hand-written snippet the page links to their
 * README instead.
 */
export function getUsageSnippets(entry: ExtensionEntry): UsageSnippet[] {
  const handWritten = HAND_WRITTEN[entry.slug] ?? [];
  if (entry.source !== "official") return handWritten;
  // Supabase, a database here, ships a `/pack` entrypoint and its own client
  // factory instead of the `/control` + `/runtime` pair.
  if (isMiddleware(entry) || isDatabase(entry) || isIntegration(entry)) return handWritten;

  const importPath = getImportPath(entry);
  const identifier = (entry.module ?? entry.slug).replace(/[-_]([a-z0-9])/g, (_, char: string) =>
    char.toUpperCase(),
  );
  return [
    {
      title: "Register it in the config",
      file: "prisma.config.ts",
      registersExtension: true,
      code: `import { definePrismaConfig } from 'prisma/config';
import ${identifier} from '${importPath}/control';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    extensions: [${identifier}],
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});`,
    },
    {
      title: "Register it on the client",
      file: "src/prisma/db.ts",
      code: `import ${identifier} from '${importPath}/runtime';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL']!,
  extensions: [${identifier}],
});`,
    },
    ...handWritten,
  ];
}
