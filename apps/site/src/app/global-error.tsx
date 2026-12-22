"use client";

import { useTheme } from "next-themes";
import { type CSSProperties, useLayoutEffect } from "react";
import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import "./globals.css";

// next/font fails to compile in this file (Next 16.3: "Font loader calls must
// be assigned to a const"), so the fonts the root layout loads are named here.
const fonts = {
  "--font-sora": '"Sora", "Sora Fallback"',
  "--font-inter": '"Inter", "Inter Fallback"',
} as CSSProperties;

// After an error on the server the browser builds this page from nothing: React
// doesn't run the theme script then, and next-themes sets the class only after
// the first paint.
function ThemeBeforePaint() {
  const { forcedTheme, resolvedTheme } = useTheme();
  const theme = forcedTheme ?? resolvedTheme;
  useLayoutEffect(() => {
    if (theme) document.documentElement.classList.add(theme);
    // Later changes are next-themes' own.
  }, []);
  return null;
}

// Replaces the root layout, so it brings its own styles and theme.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning style={fonts}>
      <body className="antialiased">
        <ThemeProvider>
          <ThemeBeforePaint />
          <section className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
            <h1 className="text-4xl font-bold tracking-tight">Something went wrong</h1>
            <p className="mt-4 text-muted-foreground max-w-md">
              An unexpected error occurred. Please try again.
            </p>
            <Button onClick={reset} className="mt-8">
              Try again
            </Button>
          </section>
        </ThemeProvider>
      </body>
    </html>
  );
}
