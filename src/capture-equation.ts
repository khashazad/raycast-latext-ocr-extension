import { toFailureFeedback, type FailureFeedback } from "./lib/errors";
import { Pix2texClient } from "./lib/ocr-client";
import { getValidatedPreferences } from "./lib/preferences";
import { runCaptureEquation } from "./lib/run-capture-equation";
import { captureScreenshot } from "./lib/screenshot";

type RaycastApi = {
  Clipboard: {
    copy: (latex: string) => Promise<void>;
  };
  Toast: {
    Style: {
      Success: string;
      Failure: string;
    };
  };
  showToast: (options: {
    style: string;
    title: string;
    message?: string;
  }) => Promise<void>;
};

function readRaycastApi(): RaycastApi {
  const globalRaycastApi = (
    globalThis as {
      raycastApi?: RaycastApi;
    }
  ).raycastApi;

  if (globalRaycastApi) {
    return globalRaycastApi;
  }

  const runtimeRequire = new Function("return require")() as <T>(
    id: string,
  ) => T;
  return runtimeRequire("@raycast/api") as RaycastApi;
}

export default async function Command() {
  const { Clipboard, Toast, showToast } = readRaycastApi();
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
      copyToClipboard: (latex) => Clipboard.copy(latex),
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
