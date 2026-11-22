// DOM matchers (toBeInTheDocument, toHaveAttribute…), and a clean page for every test
// (Testing Library only cleans up by itself when Vitest's globals are on; they're not here)
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// jsdom has no ResizeObserver; Radix popups (tooltips, popovers) measure with it
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
