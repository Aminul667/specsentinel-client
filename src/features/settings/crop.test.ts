import { describe, expect, it } from "vitest";

import { centred, clampOffset, coverScale, cropArea, shownSize, zoomAround } from "./crop";

// A landscape photo, 1200 x 800, in a 300-pixel view
const photo = { width: 1200, height: 800 };
const view = 300;

describe("photo cropper", () => {
  it("starts with the picture just covering the view, centred", () => {
    expect(coverScale(photo, view)).toBe(300 / 800);
    expect(shownSize(photo, view, 1)).toEqual({ width: 450, height: 300 });
    expect(centred(photo, view, 1)).toEqual({ x: -75, y: 0 });
  });

  it("never lets an empty edge show", () => {
    expect(clampOffset({ x: 50, y: 20 }, photo, view, 1)).toEqual({ x: 0, y: 0 });
    expect(clampOffset({ x: -500, y: -40 }, photo, view, 1)).toEqual({ x: -150, y: 0 });
    // Zoomed in, there's room to move up and down too
    expect(clampOffset({ x: -100, y: -100 }, photo, view, 2)).toEqual({ x: -100, y: -100 });
  });

  it("zooms around the view's centre", () => {
    const start = centred(photo, view, 1); // the photo's centre is in the middle of the view
    const zoomed = zoomAround(start, photo, view, 1, 2);
    expect(zoomed).toEqual(centred(photo, view, 2));
  });

  it("crops the square the view shows, in the photo's own pixels", () => {
    expect(cropArea(centred(photo, view, 1), photo, view, 1)).toEqual({ x: 200, y: 0, size: 800 });
    // At zoom 2 the square is half as big, still centred
    const area = cropArea(centred(photo, view, 2), photo, view, 2);
    expect(area).toEqual({ x: 400, y: 200, size: 400 });
  });
});
