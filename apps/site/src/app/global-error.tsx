"use client";

import { ThemeBeforePaint, ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import "./globals.css";

// Replaces the root layout, so it brings its own styles and theme. The brand
// fonts come with that layout; without them the text is in the system font.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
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
