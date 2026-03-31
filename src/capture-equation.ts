import { Clipboard, Toast, showToast } from "@raycast/api";
import { Pix2texClient } from "./lib/ocr-client";
import { getValidatedPreferences } from "./lib/preferences";
import { runCaptureEquation } from "./lib/run-capture-equation";
import { captureScreenshot } from "./lib/screenshot";

export default async function Command() {
  const preferences = getValidatedPreferences();
  const ocrClient = new Pix2texClient(preferences);

  await runCaptureEquation({
    captureScreenshot,
    ocrClient,
    copyToClipboard: (latex) => Clipboard.copy(latex),
    showSuccess: async () => {
      await showToast({
        style: Toast.Style.Success,
        title: "LaTeX copied to clipboard",
      });
    },
    showFailure: async ({ title, message }) => {
      await showToast({
        style: Toast.Style.Failure,
        title,
        message,
      });
    },
  });
}
