import { describe, expect, it, vi } from "vitest";
import { CaptureCanceledError, createScreenshotCapture } from "./screenshot";

describe("createScreenshotCapture", () => {
  it("returns captured bytes after closing the Raycast window", async () => {
    const closeMainWindow = vi.fn(async () => undefined);
    const runCapture = vi.fn(async () => undefined);
    const readFile = vi.fn(async () => Buffer.from("png-bytes"));
    const unlink = vi.fn(async () => undefined);

    const captureScreenshot = createScreenshotCapture({
      closeMainWindow,
      runCapture,
      readFile,
      unlink,
      createTargetPath: () => "/tmp/equation.png",
    });

    await expect(captureScreenshot()).resolves.toEqual(
      Buffer.from("png-bytes"),
    );
    expect(closeMainWindow).toHaveBeenCalledTimes(1);
    expect(runCapture).toHaveBeenCalledWith("/tmp/equation.png");
    expect(unlink).toHaveBeenCalledWith("/tmp/equation.png");
  });

  it("maps screencapture exit code 1 to a cancellation error", async () => {
    const captureScreenshot = createScreenshotCapture({
      closeMainWindow: vi.fn(async () => undefined),
      runCapture: vi.fn(async () => {
        const error = new Error("cancelled") as Error & { code?: number };
        error.code = 1;
        throw error;
      }),
      readFile: vi.fn(),
      unlink: vi.fn(async () => undefined),
      createTargetPath: () => "/tmp/equation.png",
    });

    await expect(captureScreenshot()).rejects.toThrowError(
      CaptureCanceledError,
    );
  });
});
