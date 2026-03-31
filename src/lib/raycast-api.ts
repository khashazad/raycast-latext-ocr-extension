import { createRequire } from "node:module";

const runtimeRequire = createRequire(__filename);

type CommandRaycastApi = {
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

type PreferenceReader = <T>() => T;
type CloseMainWindow = () => Promise<void>;

type RaycastModule = CommandRaycastApi & {
  closeMainWindow: CloseMainWindow;
  getPreferenceValues: PreferenceReader;
};

function readRaycastModule(): RaycastModule {
  return runtimeRequire("@raycast/api") as RaycastModule;
}

export function readCommandRaycastApi(): CommandRaycastApi {
  const globalRaycastApi = (
    globalThis as {
      raycastApi?: CommandRaycastApi;
    }
  ).raycastApi;

  return globalRaycastApi ?? readRaycastModule();
}

export function readPreferenceValues<T>(): T {
  const globalGetPreferenceValues = (
    globalThis as {
      getPreferenceValues?: PreferenceReader;
    }
  ).getPreferenceValues;

  return globalGetPreferenceValues
    ? globalGetPreferenceValues<T>()
    : readRaycastModule().getPreferenceValues<T>();
}

export function readCloseMainWindow(): CloseMainWindow {
  const globalCloseMainWindow = (
    globalThis as {
      closeMainWindow?: CloseMainWindow;
    }
  ).closeMainWindow;

  return globalCloseMainWindow ?? readRaycastModule().closeMainWindow;
}
