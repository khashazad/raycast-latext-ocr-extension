import { describe, expect, it, vi } from "vitest";

import {
  AuthenticationError,
  CaptureCanceledError,
  ConfigurationError,
  InvalidResponseError,
  OcrServiceError,
  toFailureFeedback,
} from "./errors";
import { createScreenshotCapture } from "./screenshot";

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

  it("maps an empty captured file to a cancellation error", async () => {
    const captureScreenshot = createScreenshotCapture({
      closeMainWindow: vi.fn(async () => undefined),
      runCapture: vi.fn(async () => undefined),
      readFile: vi.fn(async () => Buffer.alloc(0)),
      unlink: vi.fn(async () => undefined),
      createTargetPath: () => "/tmp/equation.png",
    });

    await expect(captureScreenshot()).rejects.toThrowError(
      CaptureCanceledError,
    );
  });

  it("cleans up the target file when capture fails", async () => {
    const unlink = vi.fn(async () => undefined);
    const captureScreenshot = createScreenshotCapture({
      closeMainWindow: vi.fn(async () => undefined),
      runCapture: vi.fn(async () => {
        throw new Error("capture failed");
      }),
      readFile: vi.fn(async () => Buffer.from("png-bytes")),
      unlink,
      createTargetPath: () => "/tmp/equation.png",
    });

    await expect(captureScreenshot()).rejects.toThrowError("capture failed");
    expect(unlink).toHaveBeenCalledWith("/tmp/equation.png");
  });

  it("cleans up the target file when read fails", async () => {
    const unlink = vi.fn(async () => undefined);
    const captureScreenshot = createScreenshotCapture({
      closeMainWindow: vi.fn(async () => undefined),
      runCapture: vi.fn(async () => undefined),
      readFile: vi.fn(async () => {
        throw new Error("read failed");
      }),
      unlink,
      createTargetPath: () => "/tmp/equation.png",
    });

    await expect(captureScreenshot()).rejects.toThrowError("read failed");
    expect(unlink).toHaveBeenCalledWith("/tmp/equation.png");
  });
});

describe("toFailureFeedback", () => {
  it("maps configuration errors to setup guidance", () => {
    expect(
      toFailureFeedback(new ConfigurationError("Server Base URL is invalid.")),
    ).toEqual({
      title: "Invalid extension configuration",
      message: "Server Base URL is invalid.",
    });
  });

  it("maps cancellation errors without a message", () => {
    expect(toFailureFeedback(new CaptureCanceledError())).toEqual({
      title: "Screenshot cancelled",
    });
  });

  it("maps authentication errors to authentication guidance", () => {
    expect(
      toFailureFeedback(new AuthenticationError("Token expired.")),
    ).toEqual({
      title: "Authentication failed",
      message: "Token expired.",
    });
  });

  it("maps invalid response errors to OCR guidance", () => {
    expect(toFailureFeedback(new InvalidResponseError("Bad payload."))).toEqual(
      {
        title: "Invalid OCR response",
        message: "Bad payload.",
      },
    );
  });

  it("maps OCR service errors to request guidance", () => {
    expect(toFailureFeedback(new OcrServiceError("Upstream error."))).toEqual({
      title: "OCR request failed",
      message: "Upstream error.",
    });
  });

  it("falls back to a generic failure for unknown errors", () => {
    expect(toFailureFeedback(new Error("Unexpected."))).toEqual({
      title: "LaTeX OCR failed",
      message: "Unexpected.",
    });
  });
});
