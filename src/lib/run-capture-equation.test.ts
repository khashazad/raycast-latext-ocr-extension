import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthenticationError, CaptureCanceledError } from "./errors";
import { runCaptureEquation } from "./run-capture-equation";

afterEach(() => {
  delete (globalThis as { getPreferenceValues?: () => unknown })
    .getPreferenceValues;
  delete (globalThis as { raycastApi?: unknown }).raycastApi;
  vi.clearAllMocks();
});

describe("runCaptureEquation", () => {
  it("copies latex and shows a success toast on success", async () => {
    const captureScreenshot = vi.fn(async () => Buffer.from("png-bytes"));
    const recognizeEquation = vi.fn(async () => "\\frac{a}{b}");
    const copyToClipboard = vi.fn(async () => undefined);
    const showSuccess = vi.fn(async () => undefined);
    const showFailure = vi.fn(async () => undefined);

    await runCaptureEquation({
      captureScreenshot,
      ocrClient: { recognizeEquation },
      copyToClipboard,
      showSuccess,
      showFailure,
    });

    expect(copyToClipboard).toHaveBeenCalledWith("\\frac{a}{b}");
    expect(showSuccess).toHaveBeenCalledWith("\\frac{a}{b}");
    expect(showFailure).not.toHaveBeenCalled();
  });

  it("shows a cancellation toast without rethrowing when screenshot capture is cancelled", async () => {
    const showFailure = vi.fn(async () => undefined);

    await runCaptureEquation({
      captureScreenshot: vi.fn(async () => {
        throw new CaptureCanceledError();
      }),
      ocrClient: { recognizeEquation: vi.fn() },
      copyToClipboard: vi.fn(async () => undefined),
      showSuccess: vi.fn(async () => undefined),
      showFailure,
    });

    expect(showFailure).toHaveBeenCalledWith({ title: "Screenshot cancelled" });
  });

  it("maps authentication failures to the correct user-facing error", async () => {
    const showFailure = vi.fn(async () => undefined);

    await runCaptureEquation({
      captureScreenshot: vi.fn(async () => Buffer.from("png-bytes")),
      ocrClient: {
        recognizeEquation: vi.fn(async () => {
          throw new AuthenticationError("Check the configured API token.");
        }),
      },
      copyToClipboard: vi.fn(async () => undefined),
      showSuccess: vi.fn(async () => undefined),
      showFailure,
    });

    expect(showFailure).toHaveBeenCalledWith({
      title: "Authentication failed",
      message: "Check the configured API token.",
    });
  });
});

describe("Command", () => {
  it("maps preference validation failures to the failure toast path", async () => {
    const showToast = vi.fn(async () => undefined);
    (
      globalThis as {
        getPreferenceValues?: () => {
          serverBaseUrl: string;
          apiToken: string;
          requestTimeoutMs: string;
        };
      }
    ).getPreferenceValues = () => ({
      serverBaseUrl: "ftp://latex-ocr.example.com",
      apiToken: "secret-token",
      requestTimeoutMs: "15000",
    });
    (
      globalThis as {
        raycastApi?: {
          Clipboard: { copy: (latex: string) => Promise<void> };
          Toast: { Style: { Failure: string; Success: string } };
          showToast: typeof showToast;
        };
      }
    ).raycastApi = {
      Clipboard: {
        copy: vi.fn(async () => undefined),
      },
      Toast: {
        Style: {
          Failure: "failure",
          Success: "success",
        },
      },
      showToast,
    };

    const { default: Command } = await import("../capture-equation");

    await Command();

    expect(showToast).toHaveBeenCalledWith({
      style: "failure",
      title: "Invalid extension configuration",
      message: "Server Base URL must start with http:// or https://.",
    });
  });
});
