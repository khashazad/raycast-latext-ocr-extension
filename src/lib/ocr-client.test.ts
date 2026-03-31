import { describe, expect, it, vi } from "vitest";
import {
  AuthenticationError,
  InvalidResponseError,
  OcrServiceError,
} from "./errors";
import { Pix2texClient } from "./ocr-client";

describe("Pix2texClient", () => {
  it("posts the image to /predict/ with bearer auth and returns trimmed latex", async () => {
    const fetchMock = vi.fn(
      async () => new Response("  x^2 + y^2  ", { status: 200 }),
    );
    const client = new Pix2texClient(
      {
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: 15000,
      },
      fetchMock,
    );

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).resolves.toBe("x^2 + y^2");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://latex-ocr.example.com/predict/",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer secret-token",
        }),
      }),
    );
  });

  it("maps 401 responses to AuthenticationError", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("denied", { status: 401, statusText: "Unauthorized" }),
    );
    const client = new Pix2texClient(
      {
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: 15000,
      },
      fetchMock,
    );

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(AuthenticationError);
  });

  it("rejects empty responses", async () => {
    const fetchMock = vi.fn(async () => new Response("   ", { status: 200 }));
    const client = new Pix2texClient(
      {
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: 15000,
      },
      fetchMock,
    );

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(InvalidResponseError);
  });

  it("maps server failures to OcrServiceError", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("boom", { status: 500, statusText: "Server Error" }),
    );
    const client = new Pix2texClient(
      {
        serverBaseUrl: "https://latex-ocr.example.com",
        apiToken: "secret-token",
        requestTimeoutMs: 15000,
      },
      fetchMock,
    );

    await expect(
      client.recognizeEquation(Buffer.from("png-bytes")),
    ).rejects.toThrowError(OcrServiceError);
  });
});
