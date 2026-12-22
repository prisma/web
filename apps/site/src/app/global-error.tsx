"use client";

import type { CSSProperties } from "react";
import { ThemeBeforePaint, ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import "./globals.css";

// next/font fails to compile in this file (Next 16.3: "Font loader calls must
// be assigned to a const"), so the fonts the root layout loads are named here.
const fonts = {
  "--font-sora": '"Sora", "Sora Fallback", ui-sans-serif, system-ui, sans-serif',
  "--font-inter": '"Inter", "Inter Fallback", ui-sans-serif, system-ui, sans-serif',
} as CSSProperties;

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
