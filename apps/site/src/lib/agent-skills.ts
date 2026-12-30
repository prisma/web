import { getBaseUrl } from "@/lib/url";

/**
 * Shared content for agent-facing discovery endpoints:
 * - Agent skill discovery (skill.md + /.well-known/agent-skills/*)
 * - MCP server discovery (/.well-known/mcp*)
 *
 * All content is grounded in the official Prisma documentation. Do not invent
 * commands, flags, tools, or APIs here — keep this in sync with the docs.
 */

export const SKILL_NAME = "prisma";
export const MCP_SERVER_URL = "https://mcp.prisma.io/mcp";

const SKILL_DESCRIPTION =
  "Build type-safe TypeScript and Node.js apps with Prisma ORM and Prisma Postgres. Covers the core Prisma CLI workflow (init, migrate, generate, studio), connecting to a Prisma Postgres database, and the remote Prisma MCP server for managing databases, Compute deployments, and Object Storage from AI tools.";

/**
 * Tools exposed by the remote Prisma MCP server, as documented in
 * apps/docs/content/docs/ai/mcp-tools.mdx. Names and one-line
 * descriptions are copied from the docs; input schemas are not documented.
 */
export const MCP_TOOLS: { name: string; description: string }[] = [
  {
    name: "fetch_workspace_details",
    description: "Fetch the details of a Prisma Postgres workspace.",
  },
  {
    name: "list_prisma_postgres_databases",
    description: "Fetch a list of available Prisma Postgres databases for the user's workspace.",
  },
  {
    name: "create_prisma_postgres_database",
    description: "Create a managed Prisma Postgres database and a new project.",
  },
  {
    name: "delete_prisma_postgres_database",
    description: "Permanently delete a Prisma Postgres database by ID. This tool cannot delete a project's default database.",
  },
  {
    name: "create_prisma_postgres_task_database",
    description: "Create a separate database for one task, with the same schema and Prisma migration history as an existing database in the project and no other data. Task databases are not deleted automatically; delete them with `delete_prisma_postgres_database` when the task is done.",
  },
  {
    name: "list_prisma_projects",
    description: "List the projects in the selected workspace, with their IDs and names.",
  },
  {
    name: "create_prisma_project",
    description: "Create an empty project. This does not create a database or a deployment.",
  },
  {
    name: "list_prisma_branches",
    description: "List a project's production and preview branches.",
  },
  {
    name: "create_prisma_branch",
    description: "Create an empty environment for a Git branch. The first branch in an empty project becomes production; later branches are previews.",
  },
  {
    name: "get_prisma_github_setup",
    description: "Get the Console link where a person installs or connects the Prisma GitHub App to the workspace.",
  },
  {
    name: "list_prisma_github_installations",
    description: "List the GitHub App installations connected to the workspace.",
  },
  {
    name: "list_prisma_github_repositories",
    description: "List the repositories a GitHub App installation can see.",
  },
  {
    name: "link_prisma_github_repository",
    description: "Link a GitHub repository to a Prisma project, so every push is built and deployed. This does not deploy or change the repository.",
  },
  {
    name: "list_prisma_postgres_connection_strings",
    description: "Fetch a list of available connection strings for the given database id.",
  },
  {
    name: "create_prisma_postgres_connection_string",
    description: "Create a new connection string for a Prisma Postgres database with the given id.",
  },
  {
    name: "delete_prisma_postgres_connection_string",
    description: "Delete a connection string with the given connection string id.",
  },
  {
    name: "list_prisma_postgres_backups",
    description: "List available automated backups for a Prisma Postgres database.",
  },
  {
    name: "get_prisma_postgres_pitr_window",
    description: "Get the oldest and newest time a Prisma Postgres database can be restored to with point-in-time recovery. The window depends on the plan: 12 hours on Free, 24 hours on Starter, 7 days on Pro, and 30 days on Business and Enterprise.",
  },
  {
    name: "create_prisma_postgres_recovery",
    description: "Restore a Prisma Postgres database into a new database, from a backup id or, with `targetTime`, as it was at a point in time.",
  },
  {
    name: "introspect_database_schema",
    description: "Read the schema of a Prisma Postgres database to show its structure.",
  },
  {
    name: "execute_sql_query",
    description: "Run SQL to read, modify, or delete data in a Prisma Postgres database, without changing its schema.",
  },
  {
    name: "execute_prisma_postgres_schema_update",
    description: "Execute a schema update on a Prisma Postgres database with the given id.",
  },
  {
    name: "get_database_schema",
    description: "Show the database schema recorded by Prisma 8 migrations. On a preview branch, compare it with the matching database on the production branch.",
  },
  {
    name: "get_prisma_postgres_query_insights",
    description: "List the most expensive queries on a Prisma Postgres database, with the Prisma model and action that sent them, call counts, and execution times.",
  },
  {
    name: "reset_prisma_postgres_query_insights",
    description: "Start collecting query statistics on a Prisma Postgres database and clear the statistics collected so far, including those shown in Query Insights in the Prisma Console.",
  },
  {
    name: "list_object_store_buckets",
    description: "List object-store buckets in the workspace, optionally filtered by project id.",
  },
  {
    name: "create_object_store_bucket",
    description: "Create a new object-store bucket in the given project.",
  },
  {
    name: "delete_object_store_bucket",
    description: "Permanently delete an object-store bucket, all objects stored in it, and all its access keys.",
  },
  {
    name: "create_object_store_bucket_key",
    description: "Create an S3-compatible access key for an object-store bucket.",
  },
  {
    name: "delete_object_store_bucket_key",
    description: "Delete an object-store bucket access key. The key stops working immediately.",
  },
  {
    name: "search_prisma_documentation",
    description: "Answer a natural-language question about Prisma using the official Prisma documentation, returning a cited answer with links back to the docs.",
  },
  {
    name: "list_prisma_compute_apps",
    description: "List Prisma Compute apps in the selected workspace, optionally filtered by project.",
  },
  {
    name: "list_prisma_compute_builds",
    description: "List builds, newest first, with optional project, branch, and state filters.",
  },
  {
    name: "list_prisma_compute_deployments",
    description: "List deployments for a Prisma Compute app, newest first.",
  },
  {
    name: "get_prisma_compute_build_logs",
    description: "Read the GitHub Actions log of a build, to find out why it failed. Builds deployed from the CLI have no log here.",
  },
  {
    name: "get_prisma_compute_deployment_logs",
    description: "Read runtime logs for a deployment, one page at a time.",
  },
  {
    name: "promote_prisma_compute_deployment",
    description: "Make a running deployment the live version of an app.",
  },
  {
    name: "rollback_prisma_compute_app",
    description: "Make an existing deployment live, starting it first if it is stopped.",
  },
  {
    name: "start_prisma_compute_deployment",
    description: "Start an existing deployment from an already uploaded build. This tool does not build or upload the app.",
  },
  {
    name: "stop_prisma_compute_deployment",
    description: "Stop a deployment, disconnecting it from the app's public URL if it is the live version.",
  },
  {
    name: "delete_prisma_compute_deployment",
    description: "Permanently delete a deployment, stopping it first if needed.",
  },
  {
    name: "delete_prisma_compute_app",
    description: "Permanently delete an app. To stop and delete its deployments too, set `deleteDeployments` to true; otherwise, active deployments block deletion.",
  },
  {
    name: "list_prisma_variable_groups",
    description:
      "List a project's variable groups, including the built-in `production` and `preview` groups, with the number of branches each one matches.",
  },
  {
    name: "create_prisma_variable_group",
    description:
      "Create a custom variable group with an `equals` or `startsWith` rule on the branch's Git name. A project can have up to 10 custom groups.",
  },
  {
    name: "update_prisma_variable_group",
    description:
      "Change a custom variable group's name or rule. The built-in groups cannot be changed.",
  },
  {
    name: "delete_prisma_variable_group",
    description:
      "Permanently delete a custom variable group and all its variables. It always asks you to approve.",
  },
  {
    name: "set_prisma_compute_env_var",
    description:
      "Create or update a variable in a variable group. `groupId` names the group: `production`, `preview`, or a custom group's id.",
  },
  {
    name: "delete_prisma_group_variable",
    description: "Permanently delete one variable from a variable group.",
  },
  {
    name: "delete_prisma_compute_env_var",
    description: "Permanently delete a variable by ID.",
  },
  {
    name: "get_prisma_resolved_variables",
    description:
      "List the keys a branch, or one of its services, receives at deploy time, and where each key comes from. Values are never returned.",
  },
  {
    name: "get_prisma_composer_topology",
    description: "Show the saved connections between a project's Composer services and resources, with Console links and stored app URLs. The result may be out of date and does not check whether apps are running.",
  },
  {
    name: "get_agent_connection",
    description: "Read this connection's agent identity, workspace access, and permission policy.",
  },
  {
    name: "get_agent_approval",
    description: "Read the decision on an approval request this agent is waiting for.",
  },
];

/**
 * The Prisma agent skill in agentskills.io format: YAML frontmatter followed by
 * a markdown body. Served at /skill.md and /.well-known/agent-skills/prisma/SKILL.md.
 */
export function buildSkillMarkdown(baseUrl = getBaseUrl()): string {
  const docsUrl = `${baseUrl}/docs`;

  return `---
name: ${SKILL_NAME}
description: ${SKILL_DESCRIPTION}
license: Apache-2.0
compatibility: ">=0.1.0"
metadata:
  homepage: ${baseUrl}
  documentation: ${docsUrl}
  vendor: Prisma
  version: "1.0.0"
allowed-tools:
  - Bash
  - Read
  - Edit
  - Write
---

# Prisma

Use this skill to model and query data with Prisma ORM, connect to Prisma
Postgres databases, and manage Prisma Compute apps and Object Storage buckets
through the [Prisma MCP server](${docsUrl}/ai/tools/mcp-server).

> Prisma changes frequently. Before implementing Prisma features, check the
> changelog at ${baseUrl}/changelog.md and the documentation at ${docsUrl}. Do not rely
> solely on training data for Prisma APIs, configuration, or conventions — these
> can change between versions.

## Core workflow (Prisma CLI)

Run the Prisma CLI with \`npx prisma\`. The typical workflow for a new project:

1. **Set up a TypeScript project with ESM.** Initialize the project, install
   dependencies, and enable ESM before scaffolding Prisma:

   \`\`\`bash
   npm init -y
   npm install typescript tsx @types/node --save-dev
   npx tsc --init
   npm install prisma@7.9.1 @types/pg --save-dev
   npm install @prisma/client@7.9.1 @prisma/adapter-pg pg dotenv
   \`\`\`

   Set \`"module": "ESNext"\` (along with \`"moduleResolution": "bundler"\`,
   \`"target": "ES2023"\`, \`"strict": true\`, \`"esModuleInterop": true\`, and
   \`"ignoreDeprecations": "6.0"\`) in \`tsconfig.json\`, and add
   \`"type": "module"\` to \`package.json\`.

2. **Initialize Prisma ORM.** Creates the \`prisma/\` directory with a
   \`schema.prisma\` file, a \`.env\` file, and a \`prisma.config.ts\` file:

   \`\`\`bash
   npx prisma init --output ../generated/prisma
   \`\`\`

3. **Create a Prisma Postgres database.** Ask the user for approval before
   provisioning a hosted Prisma Postgres database — \`npx create-db\` creates a
   cloud resource. After approval, run it and copy \`connectionString\`
   from its JSON output into \`DATABASE_URL\` in your \`.env\` file:

   \`\`\`bash
   npx create-db@latest --json
   \`\`\`

   If \`ready\` is \`false\`, the database exists but has not answered yet. Try
   \`connectionString\` again for up to 30 seconds before you run the migration,
   and do not create another database.

   When your task is done, follow \`finalStep\` in the output, including any
   question for the user.

   Show the user the claim URL and the deletion time from the output. An
   unclaimed database is deleted at that time; claiming it with a free Prisma
   account into a Free workspace keeps it on the Free plan, so they should
   claim it before then and before they deploy or share the app.

4. **Create and apply a migration** after defining models in
   \`prisma/schema.prisma\`. This creates the database tables based on your schema:

   \`\`\`bash
   npx prisma migrate dev --name init
   \`\`\`

5. **Generate Prisma Client** for type-safe database access:

   \`\`\`bash
   npx prisma generate
   \`\`\`

6. **Explore your data** in Prisma Studio, a visual database editor:

   \`\`\`bash
   npx prisma studio
   \`\`\`

### Example schema

\`\`\`prisma
generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
  posts Post[]
}

model Post {
  id        Int     @id @default(autoincrement())
  title     String
  content   String?
  published Boolean @default(false)
  author    User    @relation(fields: [authorId], references: [id])
  authorId  Int
}
\`\`\`

## Remote MCP server

Prisma runs a remote Model-Context-Protocol (MCP) server that lets AI tools
manage Prisma Postgres databases, Prisma Compute deployments, and Object Storage
over Streamable HTTP. It authenticates with
Prisma Console on first use so your AI tool can access the workspace you choose.

Endpoint: \`${MCP_SERVER_URL}\`

Standard MCP configuration:

\`\`\`json
{
  "mcpServers": {
    "Prisma": {
      "url": "${MCP_SERVER_URL}"
    }
  }
}
\`\`\`

The server can manage databases and connection strings, list and restore automated
backups, run SQL queries, inspect schemas, and manage Object Storage buckets and keys.
Compute tools list apps and builds, read runtime logs, manage existing deployments,
and set environment variables. The Composer topology tool shows how services connect
and returns Console links; it does not check live app health. The MCP server does
not build or upload source code.

The \`search_prisma_documentation\` tool answers Prisma questions with citations
from the official docs. Full tool list: ${docsUrl}/ai/mcp-tools.md

## Installable agent skills

Prisma publishes deeper, task-specific skills in the Agent Skills format
(https://agentskills.io/). Installing them into a project gives you
version-accurate command and API knowledge without re-reading the docs:

\`\`\`bash
npx skills add prisma/skills          # Prisma CLI, Prisma Client, Prisma Postgres, Prisma Compute, upgrade guides
npx prisma@latest skills sync         # Prisma 8 and Prisma Composer: copies the skills that ship inside the installed @prisma/orm-* and @prisma/composer packages
\`\`\`

The catalog of skills and what each one teaches: ${docsUrl}/ai/tools/skills.md

## Where to read the docs

- Docs index (machine-readable): ${baseUrl}/docs/llms.txt
- Full docs corpus: ${baseUrl}/docs/llms-full.txt
- Any docs page as markdown: append \`.md\` to the URL (e.g. ${baseUrl}/docs/getting-started.md)
- Changelog (machine-readable): ${baseUrl}/changelog.md
`;
}

/**
 * Index of available agent skills, served at
 * /.well-known/agent-skills/index.json.
 */
export function buildAgentSkillsIndex(baseUrl = getBaseUrl()) {
  return {
    version: "1.0.0",
    skills: [
      {
        name: SKILL_NAME,
        description: SKILL_DESCRIPTION,
        url: `${baseUrl}/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
      },
    ],
  };
}

/**
 * MCP discovery document, served at /.well-known/mcp and /.well-known/mcp.json.
 */
export function buildMcpDiscovery() {
  return {
    version: "1.0.0",
    transport: "http",
    url: MCP_SERVER_URL,
    servers: [
      {
        name: "prisma",
        url: MCP_SERVER_URL,
        transport: "http",
        authentication: "oauth",
      },
    ],
  };
}

/**
 * MCP server card, served at /.well-known/mcp/server-card.json.
 */
export function buildMcpServerCard(baseUrl = getBaseUrl()) {
  return {
    name: "Prisma MCP",
    title: "Prisma",
    description:
      "Manage Prisma Postgres databases, Prisma Compute deployments, and Object Storage. Run SQL queries, list and restore automated backups, read app logs, set environment variables, inspect Composer topology, and search Prisma documentation.",
    websiteUrl: baseUrl,
    icons: [
      {
        src: `${baseUrl}/icon.svg`,
        sizes: ["any"],
        mimeType: "image/svg+xml",
      },
      {
        src: `${baseUrl}/apple-icon.png`,
        sizes: ["180x180"],
        mimeType: "image/png",
      },
    ],
    version: "1.0.0",
    serverInfo: {
      name: "Prisma",
      version: "2.0.0",
    },
    url: MCP_SERVER_URL,
    transport: "http",
    capabilities: {
      tools: true,
    },
    authentication: "oauth",
    tools: MCP_TOOLS,
  };
}

/**
 * MCP server cards collection, served at /.well-known/mcp/server-cards.json.
 */
export function buildMcpServerCards() {
  return [buildMcpServerCard()];
}
