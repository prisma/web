"use client";

import { Line, type Language } from "./SplitPanels";
import { PlayButton } from "./PlayButton";
import { Scene } from "./Scene";
import { progress, useTimeline } from "./useTimeline";

const PROMPT =
  "Let readers save posts for later, and show each reader the posts they saved, latest save first.";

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
    code: `model SavedPost {
  readerId Int
  reader   User     @relation(fields: [readerId], …)
  postId   Int
  post     Post     @relation(fields: [postId], …)
  savedAt  DateTime @default(now())

  @@id([readerId, postId])
  @@index([readerId, sort(savedAt, Desc)])
}`,
  },
  {
    start: 13.2,
    label: "Plans and runs the migration",
    file: "Terminal",
    language: "shell",
    code: `$ npx prisma contract emit
…

$ npx prisma migration plan --name add_saved_posts
…
✔ Planned 5 operation(s)
├─ Create table "SavedPost"
├─ Create index "SavedPost_postId_idx_a7a72715" …
├─ Create index "SavedPost_readerId_savedAt_idx_34d3b1b7" …
├─ Add foreign key "SavedPost_postId_fkey" …
└─ Add foreign key "SavedPost_readerId_fkey" …
…

$ npx prisma db migrate
…
✔ Applied 1 migration(s) (5 operation(s)) …`,
  },
  {
    start: 20.2,
    label: "Writes the queries",
    file: "src/prisma/saved-posts.ts",
    language: "typescript",
    added: true,
    code: `…
export class SavedPostCollection extends Collection<…> {
  …
  save(readerId: number, postId: number) {
    return this.upsert({ create: { readerId, postId }, … });
  }

  …
  forReader(readerId: number) {
    return this.where({ readerId })
      .orderBy([(saved) => saved.savedAt.desc(), …])
      .include('post');
  }
}`,
  },
];

const RESULT_START = 28.5;
const SAVED = [
  { title: "Sourdough tips", saved: "19 Dec" },
  { title: "Hello, world", saved: "17 Dec" },
  { title: "My desk setup", saved: "14 Dec" },
];

const SESSION_DURATION = 34;
const SESSION_STILL = 27;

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
export function AgentSession() {
  const { ref, t, playing, toggle, seek } = useTimeline({
    duration: SESSION_DURATION,
    still: SESSION_STILL,
  });
  const typed = Math.round(PROMPT.length * Math.min(1, Math.max(0, (t - 0.4) / 3.2)));
  const finished = t >= RESULT_START;
  const current = STEPS.reduce((found, step, index) => (t >= step.start ? index : found), -1);

  return (
    <Scene ref={ref}>
      <div className="o8-session">
        <div className="o8-ask">
          <p className="o8-prompt">
            <span className="o8-sr">{PROMPT}</span>
            <span aria-hidden="true">
              <span className="o8-caret">&gt;</span> {PROMPT.slice(0, typed)}
              <span className="o8-untyped">{PROMPT.slice(typed)}</span>
            </span>
          </p>
          <PlayButton playing={playing} onClick={toggle} />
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
                <span>SavedPost.forReader(ben.id).all()</span>
              </div>
              <ul className="o8-saved">
                {SAVED.map(({ title, saved }, index) => (
                  <li
                    key={title}
                    style={{ opacity: progress(t, RESULT_START + 0.5 + index * 0.4, 0.3) }}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 2h8a1 1 0 0 1 1 1v11l-5-3.2L3 14V3a1 1 0 0 1 1-1Z" />
                    </svg>
                    {title}
                    <span className="o8-saved-on">Saved {saved}</span>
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
