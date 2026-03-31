import { execFile } from "node:child_process";
import { readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { CaptureCanceledError } from "./errors";

const execFileAsync = promisify(execFile);

function readCloseMainWindow(): () => Promise<void> {
  const globalCloseMainWindow = (
    globalThis as {
      closeMainWindow?: () => Promise<void>;
    }
  ).closeMainWindow;

  if (globalCloseMainWindow) {
    return globalCloseMainWindow;
  }

  const runtimeRequire = new Function("return require")() as <T>(
    id: string,
  ) => T;
  const { closeMainWindow } = runtimeRequire("@raycast/api") as {
    closeMainWindow: () => Promise<void>;
  };

  return closeMainWindow;
}

type ScreenshotDeps = {
  closeMainWindow: () => Promise<void>;
  runCapture: (targetPath: string) => Promise<void>;
  readFile: (targetPath: string) => Promise<Buffer>;
  unlink: (targetPath: string) => Promise<void>;
  createTargetPath: () => string;
};

export function createScreenshotCapture(deps: ScreenshotDeps) {
  return async function captureScreenshot(): Promise<Buffer> {
    const targetPath = deps.createTargetPath();
    await deps.closeMainWindow();

    try {
      await deps.runCapture(targetPath);
      const file = await deps.readFile(targetPath);
      if (file.byteLength === 0) {
        throw new CaptureCanceledError(
          "Screenshot capture produced an empty image.",
        );
      }
      return file;
    } catch (error) {
      const captureError = error as { code?: number } | null;
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        captureError?.code === 1
      ) {
        throw new CaptureCanceledError();
      }

      throw error;
    } finally {
      await deps.unlink(targetPath).catch(() => undefined);
    }
  };
}

export const captureScreenshot = createScreenshotCapture({
  closeMainWindow: async () => {
    const closeMainWindow = readCloseMainWindow();
    await closeMainWindow();
  },
  runCapture: async (targetPath) => {
    await execFileAsync("/usr/sbin/screencapture", ["-i", "-x", targetPath]);
  },
  readFile,
  unlink,
  createTargetPath: () => join(tmpdir(), `latex-ocr-${Date.now()}.png`),
});

export { CaptureCanceledError };
