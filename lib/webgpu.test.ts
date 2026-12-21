import { afterEach, describe, expect, it, vi } from "vitest";

import { checkWebGPUCapability } from "./webgpu";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("checkWebGPUCapability", () => {
  it("reports unsupported when navigator is unavailable", async () => {
    vi.stubGlobal("navigator", undefined);

    const result = await checkWebGPUCapability();

    expect(result).toMatchObject({
      supported: false,
      status: "unsupported",
      reason: "no-api",
      message: "Navigator is unavailable in this environment.",
    });
  });

  it("reports unsupported when navigator.gpu is missing", async () => {
    vi.stubGlobal("navigator", {} as unknown as Navigator);

    const result = await checkWebGPUCapability();

    expect(result).toMatchObject({
      supported: false,
      status: "unsupported",
      reason: "no-api",
      message: "This browser does not expose navigator.gpu yet.",
    });
  });

  it("reports unsupported when no adapter is available", async () => {
    const requestAdapter = vi.fn(() => Promise.resolve(null));
    vi.stubGlobal("navigator", {
      gpu: { requestAdapter },
    } as unknown as Navigator);

    const result = await checkWebGPUCapability();

    expect(requestAdapter).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      supported: false,
      status: "unsupported",
      reason: "no-adapter",
      message: "No compatible WebGPU adapter was found.",
    });
  });

  it("reports supported when an adapter is acquired", async () => {
    const requestAdapter = vi.fn(() => Promise.resolve({}));
    vi.stubGlobal("navigator", {
      gpu: { requestAdapter },
    } as unknown as Navigator);

    const result = await checkWebGPUCapability();

    expect(requestAdapter).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      supported: true,
      status: "supported",
      message: "WebGPU adapter acquired successfully.",
    });
  });

  it("surfaces adapter errors from the WebGPU API", async () => {
    const requestAdapter = vi.fn(() =>
      Promise.reject(new Error("adapter failed"))
    );
    vi.stubGlobal("navigator", {
      gpu: { requestAdapter },
    } as unknown as Navigator);

    const result = await checkWebGPUCapability();

    expect(result).toMatchObject({
      supported: false,
      status: "unsupported",
      reason: "no-adapter",
      message: "adapter failed",
    });
  });

  it("handles non-error rejections defensively", async () => {
    const requestAdapter = vi.fn(() => Promise.reject("unexpected"));
    vi.stubGlobal("navigator", {
      gpu: { requestAdapter },
    } as unknown as Navigator);

    const result = await checkWebGPUCapability();

    expect(result).toMatchObject({
      supported: false,
      status: "unsupported",
      reason: "no-adapter",
      message: "Unknown WebGPU initialization error.",
    });
  });
});
