"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Adds the `dark` class to <html> when the user's system is in dark mode, which
 * switches globals.css to its `.dark` colours. A manual light/dark toggle can
 * use next-themes' `useTheme()` later.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
