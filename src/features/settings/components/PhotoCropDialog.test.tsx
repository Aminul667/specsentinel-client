import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PhotoCropDialog } from "./PhotoCropDialog";

// jsdom neither loads images nor draws: give the photo a size, and the canvas a stand-in
const drawImage = vi.fn();
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback, type) {
    callback(new Blob(["x"], { type: type ?? "image/png" }));
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  drawImage.mockReset();
});

function loadPhoto(width: number, height: number) {
  const image = document.querySelector("img")!;
  Object.defineProperty(image, "naturalWidth", { value: width });
  Object.defineProperty(image, "naturalHeight", { value: height });
  fireEvent.load(image);
  return image;
}

describe("PhotoCropDialog", () => {
  it("centres the photo, moves it with the arrow keys, zooms, and saves the square", async () => {
    const onSave = vi.fn();
    render(<PhotoCropDialog src="blob:photo" saving={false} onCancel={vi.fn()} onSave={onSave} />);
    expect(screen.getByRole("button", { name: "Save photo" })).toBeDisabled(); // until the photo loads

    // 1200 x 800 in the 288-pixel view: 432 x 288, centred
    const image = loadPhoto(1200, 800);
    expect(image.style.width).toBe("432px");
    expect(image.style.left).toBe("-72px");

    const position = screen.getByRole("group", { name: /Photo position/ });
    fireEvent.keyDown(position, { key: "ArrowRight" });
    expect(image.style.left).toBe("-82px");
    // It can't go past the edge
    fireEvent.keyDown(position, { key: "ArrowLeft", shiftKey: true });
    fireEvent.keyDown(position, { key: "ArrowLeft", shiftKey: true });
    fireEvent.keyDown(position, { key: "ArrowLeft", shiftKey: true });
    expect(image.style.left).toBe("0px");

    fireEvent.change(screen.getByRole("slider", { name: "Zoom" }), { target: { value: "2" } });
    expect(image.style.width).toBe("864px");

    await userEvent.click(screen.getByRole("button", { name: "Save photo" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const file = onSave.mock.calls[0]?.[0] as File;
    expect(file.type).toBe("image/webp");
    // The square drawn: from the photo's pixels onto a square canvas
    const [, , , width, height, , , outWidth, outHeight] = drawImage.mock.calls[0] ?? [];
    expect(width).toBe(height);
    expect(outWidth).toBe(outHeight);
  });

  it("cancels", async () => {
    const onCancel = vi.fn();
    render(<PhotoCropDialog src="blob:photo" saving={false} onCancel={onCancel} onSave={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("is closed without a photo", () => {
    render(<PhotoCropDialog src={null} saving={false} onCancel={vi.fn()} onSave={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
