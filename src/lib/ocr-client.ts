import {
  AuthenticationError,
  InvalidResponseError,
  OcrServiceError,
} from "./errors";
import type { ValidatedPreferences } from "./preferences";

export interface OcrClient {
  recognizeEquation(image: Buffer): Promise<string>;
}

type FetchImplementation = typeof fetch;

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === "AbortError") ||
    (typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name?: unknown }).name === "AbortError")
  );
}

function normalizeOcrClientError(
  error: unknown,
  signal: AbortSignal,
): AuthenticationError | InvalidResponseError | OcrServiceError {
  if (
    error instanceof AuthenticationError ||
    error instanceof InvalidResponseError ||
    error instanceof OcrServiceError
  ) {
    return error;
  }

  if (signal.aborted || isAbortError(error)) {
    return new OcrServiceError("The OCR request timed out.");
  }

  if (error instanceof Error && error.message) {
    return new OcrServiceError(error.message);
  }

  return new OcrServiceError();
}

export class Pix2texClient implements OcrClient {
  constructor(
    private readonly preferences: ValidatedPreferences,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  async recognizeEquation(image: Buffer): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.preferences.requestTimeoutMs,
    );

    try {
      const body = new FormData();
      body.append(
        "file",
        new Blob([new Uint8Array(image)], { type: "image/png" }),
        "equation.png",
      );

      const response = await this.fetchImplementation(
        `${this.preferences.serverBaseUrl}/predict/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.preferences.apiToken}`,
          },
          body,
          signal: controller.signal,
        },
      );

      if (response.status === 401 || response.status === 403) {
        throw new AuthenticationError("Check the configured API token.");
      }

      if (!response.ok) {
        throw new OcrServiceError(
          `${response.statusText} (HTTP ${response.status})`,
        );
      }

      const latex = (await response.text()).trim();
      if (!latex) {
        throw new InvalidResponseError(
          "The OCR server returned an empty LaTeX string.",
        );
      }

      return latex;
    } catch (error) {
      throw normalizeOcrClientError(error, controller.signal);
    } finally {
      clearTimeout(timeout);
    }
  }
}
