import { describe, expect, it } from "vitest";

import {
  ConfigurationError,
  getValidatedPreferences,
  parsePreferences,
} from "./preferences";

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

  it("validates explicit Raycast preference values", () => {
    expect(
      getValidatedPreferences({
        serverBaseUrl: "https://latex-ocr.example.com/",
        apiToken: "secret-token",
        requestTimeoutMs: "22000",
      }),
    ).toEqual({
      serverBaseUrl: "https://latex-ocr.example.com",
      apiToken: "secret-token",
      requestTimeoutMs: 22000,
    });
  });
});
