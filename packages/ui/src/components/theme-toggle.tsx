"use client";
import { Airplay, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { cn } from "@prisma-docs/ui/lib/cn";

const CHOICES = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Airplay },
] as const;

interface ThemeChoicesProps extends React.ComponentProps<"div"> {
  /** The stored choice, or undefined while it is not known yet. */
  theme: string | undefined;
  setTheme: (theme: string) => void;
  /** Colours of the selected button, from tokens the app defines. */
  activeClassName?: string;
}

/** The three buttons on their own; `ThemeToggle` connects them to the theme. */
export function ThemeChoices({
  theme,
  setTheme,
  className,
  activeClassName = "bg-accent text-accent-foreground",
  ...props
}: ThemeChoicesProps) {
  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn("inline-flex items-center rounded-full border p-1", className)}
      data-theme-toggle=""
      {...props}
    >
      {CHOICES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={theme === value}
          title={label}
          className={cn(
            "size-6.5 cursor-pointer rounded-full p-1.5 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
            theme === value && activeClassName,
          )}
          onClick={() => setTheme(value)}
        >
          <Icon className="size-full" fill="currentColor" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** Light, dark or system. Needs next-themes' provider above it. */
export function ThemeToggle(props: Omit<ThemeChoicesProps, "theme" | "setTheme">) {
  const { theme, setTheme } = useTheme();
  // The server cannot know the choice, so nothing is selected until hydration.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return <ThemeChoices {...props} theme={mounted ? theme : undefined} setTheme={setTheme} />;
}
