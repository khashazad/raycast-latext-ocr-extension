import { toFailureFeedback } from "./errors";
import type { OcrClient } from "./ocr-client";

type SuccessHandler = (latex: string) => Promise<void>;
type FailureHandler = (feedback: {
  title: string;
  message?: string;
}) => Promise<void>;

type RunCaptureEquationOptions = {
  captureScreenshot: () => Promise<Buffer>;
  ocrClient: OcrClient;
  copyToClipboard: (latex: string) => Promise<void>;
  showSuccess: SuccessHandler;
  showFailure: FailureHandler;
};

export async function runCaptureEquation(
  options: RunCaptureEquationOptions,
): Promise<void> {
  try {
    const image = await options.captureScreenshot();
    const latex = await options.ocrClient.recognizeEquation(image);
    await options.copyToClipboard(latex);
    await options.showSuccess(latex);
  } catch (error) {
    await options.showFailure(toFailureFeedback(error));
  }
}
