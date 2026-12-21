export type WebGPUCapabilityStatus = "checking" | "supported" | "unsupported";

/** `no-api`: the browser lacks WebGPU. `no-adapter`: it has it, but no GPU. */
export type WebGPUUnsupportedReason = "no-api" | "no-adapter";

export interface WebGPUCapabilityResult {
  supported: boolean;
  status: WebGPUCapabilityStatus;
  reason?: WebGPUUnsupportedReason;
  message?: string;
}

const createUnsupportedResult = (
  reason: WebGPUUnsupportedReason,
  message: string
): WebGPUCapabilityResult => ({
  supported: false,
  status: "unsupported",
  reason,
  message,
});

export async function checkWebGPUCapability(): Promise<WebGPUCapabilityResult> {
  if (typeof navigator === "undefined") {
    return createUnsupportedResult(
      "no-api",
      "Navigator is unavailable in this environment."
    );
  }

  const navigatorWithGPU = navigator as Navigator & { gpu?: GPU };

  if (!("gpu" in navigatorWithGPU && navigatorWithGPU.gpu)) {
    return createUnsupportedResult(
      "no-api",
      "This browser does not expose navigator.gpu yet."
    );
  }

  try {
    const adapter = await navigatorWithGPU.gpu.requestAdapter();
    if (!adapter) {
      return createUnsupportedResult(
        "no-adapter",
        "No compatible WebGPU adapter was found."
      );
    }

    return {
      supported: true,
      status: "supported",
      message: "WebGPU adapter acquired successfully.",
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown WebGPU initialization error.";
    return createUnsupportedResult("no-adapter", message);
  }
}
