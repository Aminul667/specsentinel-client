import { z } from "zod";

/**
 * Friendly validation messages for the Zod schemas generated from the backend.
 * Zod's defaults are technical ("Too small: expected string to have >=10
 * characters"). Schemas that set their own message are not affected.
 * Imported once by AppForm.
 */
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        return issue.input === undefined || issue.input === null
          ? "This field is required"
          : undefined;
      case "too_small":
        if (issue.origin === "string") {
          return Number(issue.minimum) <= 1
            ? "This field is required"
            : `Must be at least ${issue.minimum} characters`;
        }
        if (issue.origin === "number") return `Must be at least ${issue.minimum}`;
        if (issue.origin === "array") return `Choose at least ${issue.minimum}`;
        return undefined;
      case "too_big":
        if (issue.origin === "string") return `Must be at most ${issue.maximum} characters`;
        if (issue.origin === "number") return `Must be at most ${issue.maximum}`;
        return undefined;
      case "invalid_format":
        if (issue.format === "email") return "Enter a valid email address";
        if (issue.format === "url") return "Enter a valid URL";
        return "Invalid format";
      case "invalid_value":
        return "Choose one of the available options";
      default:
        return undefined;
    }
  },
});
