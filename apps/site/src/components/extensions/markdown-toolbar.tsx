"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import {
  Bold,
  Code,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  type LucideIcon,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  continueList,
  insertLink,
  toggleLines,
  toggleWrap,
  type Edit,
} from "@/lib/extensions/markdown-edit";
import { cn } from "@/lib/utils";

type Action = {
  label: string;
  icon: LucideIcon;
  /** The shortcut letter, pressed with ⌘ on a Mac and Ctrl elsewhere. */
  key?: string;
  edit: (field: Edit) => Edit;
};

const ACTIONS: Action[] = [
  { label: "Bold", icon: Bold, key: "b", edit: (f) => toggleWrap(f, "**", "bold text") },
  { label: "Italic", icon: Italic, key: "i", edit: (f) => toggleWrap(f, "_", "italic text") },
  { label: "Code", icon: Code, key: "e", edit: (f) => toggleWrap(f, "`", "code") },
  { label: "Link", icon: Link, key: "k", edit: insertLink },
  { label: "Subheading", icon: Heading3, edit: (f) => toggleLines(f, "heading") },
  { label: "Bulleted list", icon: List, edit: (f) => toggleLines(f, "bullet") },
  { label: "Numbered list", icon: ListOrdered, edit: (f) => toggleLines(f, "number") },
];

/**
 * Applies an edit through the browser's own text insertion, so ⌘Z undoes it
 * like typing, and React sees an ordinary input event. Only the part that
 * changed is replaced. Where insertText isn't supported, it sets the value
 * through `fallback` instead.
 */
function apply(
  field: HTMLTextAreaElement,
  edit: Edit,
  maxLength: number,
  fallback: (text: string) => void,
) {
  if (edit.text.length > maxLength) return;
  const current = field.value;
  let prefix = 0;
  while (
    prefix < current.length &&
    prefix < edit.text.length &&
    current[prefix] === edit.text[prefix]
  )
    prefix++;
  let suffix = 0;
  while (
    suffix < current.length - prefix &&
    suffix < edit.text.length - prefix &&
    current[current.length - 1 - suffix] === edit.text[edit.text.length - 1 - suffix]
  )
    suffix++;
  field.focus();
  field.setSelectionRange(prefix, current.length - suffix);
  const inserted = edit.text.slice(prefix, edit.text.length - suffix);
  const done =
    inserted === ""
      ? document.execCommand("delete", false)
      : document.execCommand("insertText", false, inserted);
  if (done && field.value === edit.text) {
    field.setSelectionRange(edit.start, edit.end);
    return;
  }
  // Setting the value re-renders the field, so restore the selection after.
  fallback(edit.text);
  requestAnimationFrame(() => field.setSelectionRange(edit.start, edit.end));
}

const read = (field: HTMLTextAreaElement): Edit => ({
  text: field.value,
  start: field.selectionStart,
  end: field.selectionEnd,
});

/**
 * Keyboard support for a Markdown field: ⌘B, ⌘I, ⌘E and ⌘K (Ctrl on other
 * systems) for bold, italic, code and link, and Enter continuing a list.
 */
export function markdownKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  maxLength: number,
  onChange: (text: string) => void,
) {
  // Enter or a shortcut while an input method is composing belongs to it.
  if (event.nativeEvent.isComposing || event.keyCode === 229) return;
  const field = event.currentTarget;
  if (event.key === "Enter" && !event.shiftKey && !event.metaKey && !event.ctrlKey) {
    const edit = continueList(read(field));
    if (!edit) return;
    event.preventDefault();
    apply(field, edit, maxLength, onChange);
    return;
  }
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
  const action = ACTIONS.find((candidate) => candidate.key === event.key.toLowerCase());
  if (!action) return;
  event.preventDefault();
  // ⌘K also opens the site search; inside this field it makes a link instead.
  event.stopPropagation();
  apply(field, action.edit(read(field)), maxLength, onChange);
}

/**
 * The row of formatting buttons above a Markdown field. It is one stop in
 * the tab order; the arrow keys move between its buttons.
 */
export function MarkdownToolbar({
  field,
  controls,
  maxLength,
  onChange,
}: {
  field: RefObject<HTMLTextAreaElement | null>;
  /** The field's id. */
  controls: string;
  maxLength: number;
  onChange: (text: string) => void;
}) {
  const [active, setActive] = useState(0);
  const [mod, setMod] = useState("Ctrl+");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setMod("⌘");
  }, []);

  const run = (action: Action) => {
    const target = field.current;
    if (target) apply(target, action.edit(read(target)), maxLength, onChange);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const jump = { Home: 0, End: ACTIONS.length - 1 }[event.key];
    if (step === undefined && jump === undefined) return;
    event.preventDefault();
    const next = jump ?? (active + (step ?? 0) + ACTIONS.length) % ACTIONS.length;
    setActive(next);
    buttons.current[next]?.focus();
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div
        role="toolbar"
        aria-label="Formatting"
        aria-controls={controls}
        onKeyDown={onKeyDown}
        className="flex items-center gap-0.5 rounded-t-md border border-b-0 border-input bg-surface px-1 py-1"
      >
        {ACTIONS.map((action, index) => (
          <Tooltip key={action.label}>
            <TooltipTrigger asChild>
              <button
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                tabIndex={index === active ? 0 : -1}
                aria-label={action.label}
                aria-keyshortcuts={
                  action.key
                    ? `${mod === "⌘" ? "Meta" : "Control"}+${action.key.toUpperCase()}`
                    : undefined
                }
                // Keep the field's selection: the button acts on it.
                onMouseDown={(event) => event.preventDefault()}
                onFocus={() => setActive(index)}
                onClick={() => {
                  setActive(index);
                  run(action);
                }}
                className={cn(
                  "flex size-7 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  // A gap between the inline styles and the block styles.
                  index === 4 && "ml-2",
                )}
              >
                <action.icon aria-hidden className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={4}>
              {action.label}
              {action.key ? ` (${mod}${action.key.toUpperCase()})` : null}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
