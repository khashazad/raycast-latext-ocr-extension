import { describe, expect, it, vi } from "vitest";
import {
  AuthenticationError,
  InvalidResponseError,
  OcrServiceError,
} from "./errors";
import { Pix2texClient } from "./ocr-client";

const basePreferences = {
  serverBaseUrl: "https://latex-ocr.example.com",
  apiToken: "secret-token",
  requestTimeoutMs: 15000,
};

type FetchMock = (...args: any[]) => Promise<Response>;

function createClient(
  fetchMock: FetchMock,
  overrides: Partial<typeof basePreferences> = {},
) {
  return new Pix2texClient({ ...basePreferences, ...overrides }, fetchMock);
}

describe("Pix2texClient", () => {
  it("posts the image to /predict/ with bearer auth and returns trimmed latex", async () => {
    const fetchMock = vi.fn(
      async () => new Response("  x^2 + y^2  ", { status: 200 }),
    );
    const client = createClient(fetchMock);

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).resolves.toBe("x^2 + y^2");

    const [url, init] = (fetchMock.mock.calls[0] ?? []) as unknown as [
      string,
      RequestInit?,
    ];
    const requestInit = (init ?? {}) as RequestInit;

    expect(url).toBe("https://latex-ocr.example.com/predict/");
    expect(requestInit).toEqual(
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer secret-token",
        }),
      }),
    );
    expect(requestInit.body).toBeInstanceOf(FormData);

    const fileEntry = (requestInit.body as FormData).get("file");
    expect(fileEntry).toBeTruthy();
    expect(fileEntry).toMatchObject({
      name: "equation.png",
      type: "image/png",
    });
  });

  it("maps fetch transport failures to OcrServiceError", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const client = createClient(fetchMock);

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(OcrServiceError);
  });

  it("times out slow requests", async () => {
    const fetchMock = vi.fn(
      async (_url: any, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const abortError = new Error("The operation was aborted.");
            abortError.name = "AbortError";
            reject(abortError);
          });
        }),
    );
    const client = createClient(fetchMock, { requestTimeoutMs: 1 });

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError("The OCR request timed out.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps 401 responses to AuthenticationError", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("denied", { status: 401, statusText: "Unauthorized" }),
    );
    const client = createClient(fetchMock);

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(AuthenticationError);
  });

  it("rejects empty responses", async () => {
    const fetchMock = vi.fn(async () => new Response("   ", { status: 200 }));
    const client = createClient(fetchMock);

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(InvalidResponseError);
  });

  it("maps server failures to OcrServiceError", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("boom", { status: 500, statusText: "Server Error" }),
    );
    const client = createClient(fetchMock);

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(OcrServiceError);
  });
});
