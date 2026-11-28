import { describe, expect, it } from "vitest";

import { imageProblem, PHOTO_MAX_BYTES } from "./photo";

describe("profile photo", () => {
  it("takes JPEG, PNG and WebP up to 5 MB", () => {
    expect(imageProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(imageProblem({ type: "image/png", size: PHOTO_MAX_BYTES })).toBeNull();
    expect(imageProblem({ type: "image/webp", size: 10 })).toBeNull();
  });

  it("refuses other files and larger ones", () => {
    expect(imageProblem({ type: "image/gif", size: 10 })).toBe("Use a JPEG, PNG or WebP image.");
    expect(imageProblem({ type: "application/pdf", size: 10 })).toBe("Use a JPEG, PNG or WebP image.");
    expect(imageProblem({ type: "image/png", size: PHOTO_MAX_BYTES + 1 })).toBe("The image is too large: up to 5 MB.");
  });
});
