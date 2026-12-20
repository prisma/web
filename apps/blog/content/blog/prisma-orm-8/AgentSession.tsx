"use client";

import { Line, type Language } from "./CodePanels";
import { PlayButton } from "./PlayButton";
import { Scene } from "./Scene";
import { progress, useTimeline } from "./useTimeline";

const PROMPT =
  "Let buyers add listings to their favorites, and show each buyer their favorites, newest first.";

type Step = {
  start: number;
  label: string;
  file: string;
  language: Language;
  code: string;
  /** Lines the agent added, marked like a diff. */
  added?: boolean;
};

const STEPS: Step[] = [
  {
    start: 4.2,
    label: "Opens the Prisma skill",
    file: ".claude/skills/prisma-8/SKILL.md",
    language: "shell",
    code: `name: prisma-8
description:
  Use when working in a project that depends on
  @prisma/orm-postgres, …`,
  },
  {
    start: 7.2,
    label: "Adds a model",
    file: "src/prisma/contract.prisma",
    language: "prisma",
    added: true,
    code: `model Favorite {
  buyerId   Int
  buyer     User     @relation(fields: [buyerId], …)
  listingId Int
  listing   Listing  @relation(fields: [listingId], …)
  createdAt DateTime @default(now())

  @@id([buyerId, listingId])
  @@index([buyerId, sort(createdAt, Desc)])
}`,
  },
  {
    start: 13.2,
    label: "Plans and runs the migration",
    file: "Terminal",
    language: "shell",
    code: `$ npx prisma contract emit
…

$ npx prisma migration plan --name add_favorites
…
✔ Planned 5 operation(s)
├─ Create table "Favorite"
├─ Create index "Favorite_buyerId_createdAt_idx_28a728f3" …
├─ Create index "Favorite_listingId_idx_953decda" …
├─ Add foreign key "Favorite_listingId_fkey" …
└─ Add foreign key "Favorite_buyerId_fkey" …
…

$ npx prisma db migrate
…
✔ Applied 1 migration(s) (5 operation(s)) …`,
  },
  {
    start: 20.2,
    label: "Writes the queries",
    file: "src/prisma/favorites.ts",
    language: "typescript",
    added: true,
    code: `…
export class FavoriteCollection extends Collection<…> {
  …
  add(buyerId: number, listingId: number) {
    return this.upsert({ create: { buyerId, listingId }, … });
  }

  …
  forBuyer(buyerId: number) {
    return this.where({ buyerId })
      .where((f) =>
        f.listing.some((l) => l.deletedAt.isNull()))
      .orderBy([(f) => f.createdAt.desc(), …])
      .include('listing');
  }
}`,
  },
];

const RESULT_START = 28.5;
const FAVORITES = [
  { title: "Mountain bike", added: "19 Dec" },
  { title: "Vintage road bike", added: "17 Dec" },
  { title: "Walnut desk", added: "14 Dec" },
];

export const SESSION_DURATION = 34;
export const SESSION_STILL = 27;

function Stage({ step, t }: { step: Step; t: number }) {
  const lines = step.code.split("\n");
  return (
    <div className="o8-stage" style={{ opacity: progress(t, step.start, 0.3) }}>
      <div className="o8-pane-title">
        <span>{step.file}</span>
      </div>
      <pre tabIndex={0} aria-label={step.file}>
        <code>
          {lines.map((text, index) => (
            <span
              key={index}
              className="o8-line"
              data-added={step.added ? "" : undefined}
              style={{ opacity: progress(t, step.start + 0.3 + index * 0.12, 0.2) }}
            >
              <Line text={text} language={step.language} />
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** A replay of a real session: one prompt becomes a model, a migration and a query. */
export function AgentSession({ time }: { time?: number }) {
  const { ref, t, playing, toggle, seek } = useTimeline({
    duration: SESSION_DURATION,
    still: SESSION_STILL,
    time,
  });
  const typed = Math.round(PROMPT.length * Math.min(1, Math.max(0, (t - 0.4) / 3.2)));
  const finished = t >= RESULT_START;
  const current = STEPS.reduce((found, step, index) => (t >= step.start ? index : found), -1);

  return (
    <Scene ref={ref}>
      <div className="o8-session">
        <div className="o8-ask">
          <p className="o8-prompt" aria-label={PROMPT}>
            <span aria-hidden="true">
              <span className="o8-caret">&gt;</span> {PROMPT.slice(0, typed)}
              <span className="o8-untyped">{PROMPT.slice(typed)}</span>
            </span>
          </p>
          {time === undefined && <PlayButton playing={playing} onClick={toggle} />}
        </div>
        <div className="o8-session-body">
          <div className="o8-session-steps">
            <ol>
              {STEPS.map((step, index) => (
                <li
                  key={step.label}
                  data-state={
                    finished || index < current ? "done" : index === current ? "active" : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => seek((STEPS[index + 1]?.start ?? RESULT_START) - 0.1)}
                  >
                    {step.label}
                  </button>
                </li>
              ))}
            </ol>
            <hr />
            <button
              type="button"
              className="o8-session-result"
              data-state={finished ? "active" : undefined}
              onClick={() => seek(SESSION_DURATION)}
            >
              The result
            </button>
          </div>
          {finished ? (
            <div className="o8-stage" style={{ opacity: progress(t, RESULT_START, 0.3) }}>
              <div className="o8-pane-title">
                <span>Favorite.forBuyer(ben.id).all()</span>
              </div>
              <ul className="o8-favorites">
                {FAVORITES.map(({ title, added }, index) => (
                  <li
                    key={title}
                    style={{ opacity: progress(t, RESULT_START + 0.5 + index * 0.4, 0.3) }}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M8 14S1.5 10.2 1.5 5.8A3.3 3.3 0 0 1 8 4.4a3.3 3.3 0 0 1 6.5 1.4C14.5 10.2 8 14 8 14Z" />
                    </svg>
                    {title}
                    <span className="o8-added-on">Added {added}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Stage key={current} step={STEPS[Math.max(0, current)]} t={t} />
          )}
        </div>
      </div>
    </Scene>
  );
}
