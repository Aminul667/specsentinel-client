/**
 * The maths of the photo cropper: a square view (the avatar's circle drawn in it) over a picture
 * you move and zoom. Positions are the picture's top-left corner in view pixels.
 */

export type Size = { width: number; height: number };
export type Offset = { x: number; y: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

/** The scale at which the picture just covers the view (zoom 1). */
export function coverScale(image: Size, view: number): number {
  return view / Math.min(image.width, image.height);
}

/** The picture's size on screen at a zoom. */
export function shownSize(image: Size, view: number, zoom: number): Size {
  const scale = coverScale(image, view) * zoom;
  return { width: image.width * scale, height: image.height * scale };
}

/** Keeps the picture covering the whole view: no empty edge can show. */
export function clampOffset(offset: Offset, image: Size, view: number, zoom: number): Offset {
  const shown = shownSize(image, view, zoom);
  const clamp = (value: number, size: number) => Math.min(0, Math.max(view - size, value));
  return { x: clamp(offset.x, shown.width), y: clamp(offset.y, shown.height) };
}

/** The offset that centres the picture in the view. */
export function centred(image: Size, view: number, zoom: number): Offset {
  const shown = shownSize(image, view, zoom);
  return { x: (view - shown.width) / 2, y: (view - shown.height) / 2 };
}

/** Zooming keeps the view's centre on the same spot of the picture. */
export function zoomAround(offset: Offset, image: Size, view: number, from: number, to: number): Offset {
  const centre = view / 2;
  const ratio = to / from;
  return clampOffset(
    { x: centre - (centre - offset.x) * ratio, y: centre - (centre - offset.y) * ratio },
    image,
    view,
    to,
  );
}

/** The square of the original picture that the view shows, in its own pixels. */
export function cropArea(offset: Offset, image: Size, view: number, zoom: number) {
  const scale = coverScale(image, view) * zoom;
  // 0 - offset, not -offset: an offset of 0 must give 0, not -0
  return { x: (0 - offset.x) / scale, y: (0 - offset.y) / scale, size: view / scale };
}
