import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/motion/reveal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { renderFaqAnswer } from "@/lib/faq-answer";

/**
 * `group` is opt-in (added 2026-12-07 for /postgres): when any item carries
 * one, the section renders one tab per group, in order of first appearance,
 * instead of a single long accordion. Keep each group's items contiguous in
 * the array so the FAQPage JSON-LD and the Markdown rendition, which read the
 * array in order, list them the way the tabs do. Within a group, list
 * questions in alphabetical order (rule set 2026-12-07); `isFaqGroupSorted`
 * is what the tests use to hold every grouped FAQ to it.
 */
export type FaqItem = { question: string; answer: React.ReactNode; group?: string };

export type FaqGroup = { label: string; value: string; items: FaqItem[] };

/** Groups items by `group`, in first-appearance order; null when none has one. */
export function groupFaqItems(items: readonly FaqItem[]): FaqGroup[] | null {
  if (!items.some((item) => item.group)) return null;

  const groups: FaqGroup[] = [];
  for (const item of items) {
    const label = item.group ?? "Other";
    let group = groups.find((candidate) => candidate.label === label);
    if (!group) {
      // Tab values must be unique: Radix selects by value, so two labels that
      // slug alike ("Data & compliance", "Data compliance") would select
      // together. The first keeps the plain slug; later ones get a suffix.
      const slug =
        label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "group";
      let value = slug;
      for (let n = 2; groups.some((candidate) => candidate.value === value); n++) {
        value = `${slug}-${n}`;
      }
      group = { label, value, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/** Case-insensitive alphabetical order, the rule for questions within a group. */
export function compareFaqQuestions(a: string, b: string) {
  return a.localeCompare(b, "en", { sensitivity: "base" });
}

/** True when the group's questions are in alphabetical order. */
export function isFaqGroupSorted(group: FaqGroup) {
  return group.items.every(
    (item, index) =>
      index === 0 || compareFaqQuestions(group.items[index - 1].question, item.question) <= 0,
  );
}

// The single-list FAQ opens its first answer. Tabbed groups start with every
// answer closed (Martin, 2026-12-07), so a newly chosen tab shows its
// questions only.
function FaqAccordion({
  items,
  openFirst = true,
}: {
  items: readonly FaqItem[];
  openFirst?: boolean;
}) {
  return (
    <Accordion type="single" collapsible defaultValue={openFirst ? "item-0" : undefined}>
      {items.map((faq, index) => (
        <AccordionItem key={faq.question} value={`item-${index}`}>
          <AccordionTrigger className="text-left text-base hover:no-underline">
            {faq.question}
          </AccordionTrigger>
          <AccordionContent className="text-base leading-relaxed text-muted-foreground">
            {typeof faq.answer === "string" ? renderFaqAnswer(faq.answer) : faq.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

const faqs: FaqItem[] = [
  {
    question: "Do I have to use all three products?",
    answer:
      "No. Prisma Postgres works with any ORM. Prisma Compute works with TypeScript services built for Node.js, Bun or Next.js. The ORM is free and works with any database. Use whichever pieces solve your problem, and add the rest when you're ready.",
  },
  {
    question: "What if I'm not using an AI coding agent?",
    answer:
      "Everything works without one. The CLI and Management API are built so agents can drive them, but they're also just well-designed developer tools. Use Prisma the way you've always used Prisma.",
  },
  {
    question: "Is my schema locked in?",
    answer: (
      <>
        No. <code className="font-mono text-[0.9em]">contract.prisma</code> is yours, your data sits
        in standard Postgres, and you can migrate away whenever you want. Migration paths from
        Prisma to other tools are documented.
      </>
    ),
  },
  {
    question: "How do I know what an operation will cost me?",
    answer:
      "Every paid tier includes spend limits, so your bill stops at the cap you set. The pricing calculator on the pricing page gives you a usage estimate, and full operation definitions are in the docs.",
  },
  {
    question: "Should I run production on Prisma Compute?",
    answer:
      "Compute is generally available: pricing is live, and every paid plan includes spend limits. The ORM and Prisma Postgres are production-ready and used by teams from solo developers to companies like Lush, Rapha, and Elsevier.",
  },
  {
    question: "What about Prisma 7 / Prisma ORM users today?",
    answer:
      "Prisma 7 gets bug fixes and security updates for 18 months after the release of Prisma 8.0. Prisma 8, now the current version, is a separate, opinionated product built for agentic workflows, not a forced upgrade. When you are ready to move, the Prisma 8 docs include an upgrade guide from Prisma 7.",
  },
];

// Defaults are the homepage set; pass `items` and `heading` to reuse the
// accordion on another page (see /pricing).
//
// Pass `id` to make the section itself a deep-link target: /postgres passes
// "faq" so /postgres#faq scrolls to the heading. Other callers leave it off
// so the id stays scoped to the page that opted in.
//
// String answers are passed through `renderFaqAnswer`, which recognises a
// tiny inline markup (links `[text](/path)`, inline code with backticks) so
// product-page FAQ items can store rich answers in a plain string that also
// feeds the FAQPage JSON-LD. ReactNode answers (the homepage set) are rendered
// as-is.
export function Faq({
  heading = "FAQ",
  items = faqs,
  id,
}: {
  heading?: string;
  items?: readonly FaqItem[];
  id?: string;
} = {}) {
  const groups = groupFaqItems(items);

  return (
    <section id={id} className="px-6 py-24 lg:px-8">
      <div className="mx-auto max-w-site">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
        </Reveal>

        <Reveal delay={0.1} className="mx-auto mt-16 max-w-3xl">
          {groups ? (
            // Every panel is force-mounted, so inactive groups stay in the
            // server HTML (hidden, not removed): crawlers read every answer
            // and the visible copy keeps matching the FAQPage JSON-LD.
            <Tabs defaultValue={groups[0].value} className="relative gap-8">
              <TabsList
                aria-label={`${heading} topics`}
                className="mx-auto h-auto max-w-full flex-wrap justify-center group-data-[orientation=horizontal]/tabs:h-auto"
              >
                {groups.map((group) => (
                  <TabsTrigger
                    key={group.value}
                    value={group.value}
                    className="flex-none px-3 py-1.5"
                  >
                    {group.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {groups.map((group) => (
                <TabsContent
                  key={group.value}
                  value={group.value}
                  forceMount
                  // Inactive panels are collapsed and invisible, not
                  // display:none. Under display:none the accordion measures
                  // its answers at 0px and restarts their animations when the
                  // tab is shown again, so answers jumped open and shut on
                  // every switch. Invisible also keeps them out of the tab
                  // order and the accessibility tree.
                  className="data-[state=inactive]:pointer-events-none data-[state=inactive]:invisible data-[state=inactive]:absolute data-[state=inactive]:inset-x-0 data-[state=inactive]:top-0 data-[state=inactive]:h-0 data-[state=inactive]:overflow-hidden"
                >
                  <FaqAccordion items={group.items} openFirst={false} />
                </TabsContent>
              ))}
            </Tabs>
          ) : (
            <FaqAccordion items={items} />
          )}
        </Reveal>
      </div>
    </section>
  );
}
