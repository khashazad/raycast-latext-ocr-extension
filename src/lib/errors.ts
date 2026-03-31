export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export class CaptureCanceledError extends Error {
  constructor(message = "Screenshot capture was cancelled.") {
    super(message);
    this.name = "CaptureCanceledError";
  }
}

export class AuthenticationError extends Error {
  constructor(message = "Authentication failed.") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class OcrServiceError extends Error {
  constructor(message = "The OCR server returned an error.") {
    super(message);
    this.name = "OcrServiceError";
  }
}

export class InvalidResponseError extends Error {
  constructor(message = "The OCR server returned an invalid response.") {
    super(message);
    this.name = "InvalidResponseError";
  }
}

export type FailureFeedback = {
  title: string;
  message?: string;
};

export function toFailureFeedback(error: unknown): FailureFeedback {
  if (error instanceof Error) {
    if (error instanceof ConfigurationError) {
      return {
        title: "Invalid extension configuration",
        message: error.message,
      };
    }

    if (error instanceof CaptureCanceledError) {
      return { title: "Screenshot cancelled" };
    }

    if (error instanceof AuthenticationError) {
      return { title: "Authentication failed", message: error.message };
    }

    if (error instanceof InvalidResponseError) {
      return { title: "Invalid OCR response", message: error.message };
    }

    if (error instanceof OcrServiceError) {
      return { title: "OCR request failed", message: error.message };
    }

    return { title: "LaTeX OCR failed", message: error.message };
  }

  return { title: "LaTeX OCR failed" };
}
