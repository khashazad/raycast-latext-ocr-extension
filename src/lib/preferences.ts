import { ConfigurationError } from "./errors";

const DEFAULT_REQUEST_TIMEOUT_MS = 15000;
const MAX_NODE_TIMER_DELAY_MS = 2147483647;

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

  if (parsedUrl.search || parsedUrl.hash) {
    throw new ConfigurationError(
      "Server Base URL must not include query parameters or fragments.",
    );
  }

  if (!apiToken) {
    throw new ConfigurationError("API Token is required.");
  }

  let requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS;
  if (rawTimeout) {
    if (!/^\d+$/.test(rawTimeout)) {
      throw new ConfigurationError(
        "Request Timeout (ms) must be a positive integer.",
      );
    }
    const parsedTimeout = Number(rawTimeout);
    if (
      !Number.isSafeInteger(parsedTimeout) ||
      parsedTimeout <= 0 ||
      parsedTimeout > MAX_NODE_TIMER_DELAY_MS
    ) {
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
  const globalGetPreferenceValues = (
    globalThis as {
      getPreferenceValues?: <T>() => T;
    }
  ).getPreferenceValues;

  if (globalGetPreferenceValues) {
    return globalGetPreferenceValues<ExtensionPreferences>();
  }

  const runtimeRequire = new Function("return require")() as <T>(
    id: string,
  ) => T;
  const { getPreferenceValues } = runtimeRequire("@raycast/api") as {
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
