import { CheckBold } from "@/components/icons/forma";
import { ThreeDSlot } from "@/components/brand/three-d-slot";
import { Bar, CardChrome, HeroPanel } from "./parts";

// The hero's [schema code sample]: the Prisma ORM 8 contract, contract.prisma,
// as the one file the whole stack reads. Real syntax, from the docs' contract
// pages: the required `// use prisma-8` header, the `capabilities` block that
// names the database, model/relation keywords, scalar types and the attributes
// that carry the meaning, with a few field names collapsed to skeleton lines.
// The footer is `contract emit` writing the two files every other command
// reads. Calm on purpose; the hero copy leads.
//
// Was schema.prisma with a `generator client` block until the 2026-12-20
// Prisma ORM 8 pass: Prisma ORM 8 has no generator and no generated client.

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-prism-cyan-600">{children}</span>;
}

function Attr({ children }: { children: React.ReactNode }) {
  return <span className="text-prism-red-500">{children}</span>;
}

function Type({ children }: { children: React.ReactNode }) {
  return <span className="text-prism-yellow-600">{children}</span>;
}

export function SchemaFile() {
  return (
    <HeroPanel label="Illustration of a Prisma ORM 8 contract file: a capabilities block naming PostgreSQL, a User model and a Post model with typed fields and a relation between them, and contract emit writing contract.json and contract.d.ts">
      <CardChrome file="contract.prisma" />

      <div className="flex flex-1 flex-col justify-between gap-6 px-5 py-5 font-mono text-[0.6875rem] leading-none text-foreground sm:text-xs">
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground">{"// use prisma-8"}</p>

          <div className="flex flex-col gap-2.5">
            <p className="flex items-center gap-2">
              <Kw>capabilities</Kw> {"{"}
            </p>
            <p className="flex items-center gap-2 pl-4">
              <Attr>+postgres18</Attr>
            </p>
            <p>{"}"}</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <p className="flex items-center gap-2">
              <Kw>model</Kw> User {"{"}
            </p>
            <p className="flex items-center gap-2 pl-4">
              id <Type>Int</Type> <Attr>@id</Attr> <Attr>@default(autoincrement())</Attr>
            </p>
            <p className="flex items-center gap-2 pl-4">
              email <Type>String</Type> <Attr>@unique</Attr>
            </p>
            <p className="flex items-center gap-2 pl-4">
              <Bar className="w-10" /> <Type>DateTime</Type> <Bar className="w-14" />
            </p>
            <p className="flex items-center gap-2 pl-4">
              posts <Type>Post[]</Type>
            </p>
            <p>{"}"}</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <p className="flex items-center gap-2">
              <Kw>model</Kw> Post {"{"}
            </p>
            <p className="flex items-center gap-2 pl-4">
              <Bar className="w-8" /> <Type>Int</Type> <Attr>@id</Attr>
            </p>
            <p className="flex items-center gap-2 pl-4">
              author <Type>User</Type> <Attr>@relation</Attr>
            </p>
            <p className="flex items-center gap-2 pl-4">
              <Bar className="w-12" /> <Bar className="w-16 bg-prism-yellow-100" />
            </p>
            <p>{"}"}</p>
          </div>
        </div>

        <p className="flex items-center gap-2 border-t border-border/60 pt-3.5 text-[0.6875rem] text-muted-foreground">
          <CheckBold className="size-3 shrink-0 text-prism-cyan-500" />
          <span className="text-foreground">contract emit</span>
          <span className="ml-auto truncate">contract.json · contract.d.ts</span>
        </p>
      </div>

      {/* the 3D element floats over the file's lower-right, homepage idiom */}
      <ThreeDSlot
        src="/brand/cards-3d.png"
        className="absolute bottom-5 right-4 h-32 w-44 max-md:hidden"
      />
    </HeroPanel>
  );
}
