"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// next-themes renders a small <script> that sets the theme before the page paints (no flash).
// It only ever runs from the server's HTML; one React creates in the browser (a page rendered
// there) never runs, and React warns about it. Typed as data there, so it doesn't.
const scriptProps = { type: typeof window === "undefined" ? "text/javascript" : "application/json" };

/**
 * Light or dark mode: follows the user's system until they pick one with the theme switch
 * (`ThemeToggle`), and remembers that choice. Sets the `dark` class on <html>, which
 * switches globals.css to its `.dark` colours.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={scriptProps}
    >
      {children}
    </NextThemesProvider>
  );
}
