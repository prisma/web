"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useLayoutEffect } from "react";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}

/**
 * For the whole-app error page. After an error on the server the browser builds
 * that page from nothing: React doesn't run the theme script then, and
 * next-themes sets the class only after the first paint. It writes the theme as
 * a class because ThemeProvider passes `attribute="class"`. It reads
 * `forcedTheme` so that locking the site to one theme again covers this page.
 */
export function ThemeBeforePaint() {
  const { forcedTheme, resolvedTheme } = useTheme();
  const theme = forcedTheme ?? resolvedTheme;
  useLayoutEffect(() => {
    if (theme) document.documentElement.classList.add(theme);
    // Later changes are next-themes' own.
  }, []);
  return null;
}
