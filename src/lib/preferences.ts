const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export type ExtensionPreferences = {
  serverBaseUrl: string;
  apiToken: string;
  requestTimeoutMs?: string;
};

export type ValidatedPreferences = {
  serverBaseUrl: string;
  apiToken: string;
  requestTimeoutMs: number;
};

export function parsePreferences(
  input: ExtensionPreferences,
): ValidatedPreferences {
  const serverBaseUrl = input.serverBaseUrl.trim().replace(/\/+$/, "");
  const apiToken = input.apiToken.trim();
  const rawTimeout = input.requestTimeoutMs?.trim() ?? "";

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(serverBaseUrl);
  } catch {
    throw new ConfigurationError(
      "Server Base URL must be a valid absolute URL.",
    );
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new ConfigurationError(
      "Server Base URL must start with http:// or https://.",
    );
  }

  if (!apiToken) {
    throw new ConfigurationError("API Token is required.");
  }

  let requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS;
  if (rawTimeout) {
    const parsedTimeout = Number(rawTimeout);
    if (!Number.isInteger(parsedTimeout) || parsedTimeout <= 0) {
      throw new ConfigurationError(
        "Request Timeout (ms) must be a positive integer.",
      );
    }
    requestTimeoutMs = parsedTimeout;
  }

  return {
    serverBaseUrl,
    apiToken,
    requestTimeoutMs,
  };
}

function readPreferenceValues(): ExtensionPreferences {
  const { getPreferenceValues } = require("@raycast/api") as {
    getPreferenceValues<T>(): T;
  };

  return getPreferenceValues<ExtensionPreferences>();
}

export function getValidatedPreferences(
  input: ExtensionPreferences = readPreferenceValues(),
): ValidatedPreferences {
  return parsePreferences(input);
}

export { DEFAULT_REQUEST_TIMEOUT_MS };
