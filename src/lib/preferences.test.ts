import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfigurationError } from "./errors";
import { getValidatedPreferences, parsePreferences } from "./preferences";

const getPreferenceValuesMock = vi.fn(() => ({
  serverBaseUrl: "https://latex-ocr.example.com/",
  apiToken: "secret-token",
  requestTimeoutMs: "22000",
}));

afterEach(() => {
  delete (
    globalThis as { getPreferenceValues?: typeof getPreferenceValuesMock }
  ).getPreferenceValues;
  getPreferenceValuesMock.mockReset();
});

describe("parsePreferences", () => {
  it("normalizes a valid preference set", () => {
    expect(
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com/",
        apiToken: "secret-token",
        requestTimeoutMs: "20000",
      }),
    ).toEqual({
      serverBaseUrl: "https://latex-ocr.example.com",
      apiToken: "secret-token",
      requestTimeoutMs: 20000,
    });
  });

  it("falls back to the default timeout when omitted", () => {
    expect(
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "",
      }).requestTimeoutMs,
    ).toBe(15000);
  });

  it("rejects a non-http server URL", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "ftp://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "15000",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects a server URL with a query string", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com/?region=us",
        apiToken: "secret-token",
        requestTimeoutMs: "15000",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects a server URL with a fragment", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com/#section",
        apiToken: "secret-token",
        requestTimeoutMs: "15000",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects a missing token", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "   ",
        requestTimeoutMs: "15000",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects timeout values with trailing characters", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "15000ms",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects non-decimal timeout text", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "1e3",
      }),
    ).toThrowError(ConfigurationError);

    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "0x10",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("rejects timeout values that exceed safe integer range", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "9".repeat(400),
      }),
    ).toThrowError(ConfigurationError);

    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "9007199254740992",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("accepts the Node timer ceiling", () => {
    expect(
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "2147483647",
      }).requestTimeoutMs,
    ).toBe(2147483647);
  });

  it("rejects timeout values above the Node timer ceiling", () => {
    expect(() =>
      parsePreferences({
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: "3000000000",
      }),
    ).toThrowError(ConfigurationError);
  });

  it("reads Raycast preference values and validates them", () => {
    (
      globalThis as { getPreferenceValues?: typeof getPreferenceValuesMock }
    ).getPreferenceValues = getPreferenceValuesMock;

    expect(getValidatedPreferences()).toEqual({
      serverBaseUrl: "https://latex-ocr.example.com",
      apiToken: "secret-token",
      requestTimeoutMs: 22000,
    });
    expect(getPreferenceValuesMock).toHaveBeenCalledTimes(1);
  });
});
