import { toFailureFeedback, type FailureFeedback } from "./lib/errors";
import { formatLatexForObsidian } from "./lib/obsidian-latex";
import { Pix2texClient } from "./lib/ocr-client";
import { getValidatedPreferences } from "./lib/preferences";
import { readCommandRaycastApi } from "./lib/raycast-api";
import { runCaptureEquation } from "./lib/run-capture-equation";
import { captureScreenshot } from "./lib/screenshot";

export default async function Command() {
  const { Clipboard, Toast, showToast } = readCommandRaycastApi();
  const showFailure = async ({ title, message }: FailureFeedback) => {
    await showToast({
      style: Toast.Style.Failure,
      title,
      message,
    });
  };

  try {
    const preferences = getValidatedPreferences();
    const ocrClient = new Pix2texClient(preferences);

    await runCaptureEquation({
      captureScreenshot,
      ocrClient,
      copyToClipboard: (latex) =>
        Clipboard.copy(formatLatexForObsidian(latex)),
      showSuccess: async () => {
        await showToast({
          style: Toast.Style.Success,
          title: "LaTeX copied to clipboard",
        });
      },
      showFailure,
    });
  } catch (error) {
    await showFailure(toFailureFeedback(error));
  }
}
