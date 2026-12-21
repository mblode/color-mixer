"use client";

import { CircleInfoIcon, GithubIcon } from "blode-icons-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { OIL_BRUSH } from "./brush/oil-brush";
import type { Tool } from "./brush/types";
import { BrushControls } from "./components/brush-controls";
import { CraftedBy } from "./components/crafted-by";
import { PigmentControls } from "./components/pigment-controls";
import {
  type SimulationHandle,
  SimulationCanvas,
} from "./components/simulation-canvas";
import { Button } from "./components/ui/button";
import { ZoneBreadcrumb } from "./components/zone-breadcrumb";
import { DEFAULT_TINTING_STRENGTH } from "./lib/color/mix-engine";
import { hexToPigmentLatent } from "./lib/mixbox";
import { type PigmentPreset, pigmentPalette } from "./lib/pigments";
import { useHotkeys } from "./lib/use-hotkeys";
import {
  checkWebGPUCapability,
  type WebGPUCapabilityResult,
  type WebGPUUnsupportedReason,
} from "./lib/webgpu";
import type { BrushInput, SimulationHistory } from "./simulation/types";

const initialStatus: WebGPUCapabilityResult = {
  supported: false,
  status: "checking",
  message: "Checking for WebGPU support...",
};

const normalizeHex = (value: string) => {
  const raw = value.trim().replace("#", "");
  if (raw.length === 3) {
    const expanded = raw
      .split("")
      .map((channel) => channel + channel)
      .join("");
    return `#${expanded}`.toUpperCase();
  }
  return `#${raw}`.toUpperCase();
};

function App() {
  const [capability, setCapability] =
    useState<WebGPUCapabilityResult>(initialStatus);
  const [pigment, setPigment] = useState<PigmentPreset>(pigmentPalette[0]);
  const [customHex, setCustomHex] = useState("#FF8A00");
  const [brushRadius, setBrushRadius] = useState(0.06);
  const [brushFlow, setBrushFlow] = useState(0.6);
  const [tool, setTool] = useState<Tool>("paint");
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [history, setHistory] = useState<SimulationHistory | null>(null);
  const simulationHandle = useRef<SimulationHandle | null>(null);
  const customPigment = useMemo<PigmentPreset>(
    () => ({
      id: "custom",
      name: "Custom pigment",
      hex: customHex,
      description: "User-picked pigment.",
      family: "neutral",
      temperature: "neutral",
      colorIndex: null,
      tintingStrength: DEFAULT_TINTING_STRENGTH,
    }),
    [customHex]
  );
  const pigmentLatent = useMemo(
    () => hexToPigmentLatent(pigment.hex),
    [pigment]
  );
  const brushInput = useMemo<BrushInput>(
    () => ({
      latent: pigmentLatent,
      settings: { ...OIL_BRUSH, size: brushRadius, flow: brushFlow },
      tintingStrength: pigment.tintingStrength,
      tool,
    }),
    [brushFlow, brushRadius, pigmentLatent, pigment, tool]
  );

  useEffect(() => {
    let cancelled = false;

    const detect = async () => {
      const result = await checkWebGPUCapability();
      if (!cancelled) {
        setCapability(result);
      }
    };

    detect();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (pigment.id === customPigment.id && pigment.hex !== customPigment.hex) {
      setPigment(customPigment);
    }
  }, [customPigment, pigment.hex, pigment.id]);

  const handleCustomColorChange = (next: string) => {
    setCustomHex(normalizeHex(next));
  };

  const handleClear = () => {
    simulationHandle.current?.clear();
  };

  const handleUndo = useCallback(() => {
    simulationHandle.current?.undo();
  }, []);

  const handleRedo = useCallback(() => {
    simulationHandle.current?.redo();
  }, []);

  // Stable so SimulationCanvas's reporting effect does not re-run every render.
  const handleErrorChange = useCallback((message: string | null) => {
    setSimulationError(message);
  }, []);

  // mod+y is the Windows convention for redo; mod+shift+z is the Mac one. Both
  // are bound everywhere because neither costs anything.
  useHotkeys({
    "mod+z": handleUndo,
    "mod+shift+z": handleRedo,
    "mod+y": handleRedo,
  });

  const isChecking = capability.status === "checking";
  const isSupported = capability.status === "supported";

  return (
    // The canvas fills the screen bar a 3rem strip, so the guide below peeks in
    // and a touch screen has somewhere to scroll from: the canvas eats touches.
    <div className="relative h-[calc(100dvh-3rem)] w-full overflow-hidden bg-white">
      {isSupported ? (
        <SimulationCanvas
          brushInput={brushInput}
          handleRef={simulationHandle}
          onErrorChange={handleErrorChange}
          onHistoryChange={setHistory}
        />
      ) : null}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 p-5 sm:p-6">
        {/* Root page only, and it has to match the BreadcrumbList in
            app/page.tsx exactly. Visible title lives in the trail; keep a
            screen-reader h1 so the page still has a document heading. */}
        <div className="pointer-events-auto min-w-0">
          <h1 className="sr-only">Online Colour Mixer</h1>
          <ZoneBreadcrumb product="Colour Mixer" />
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-0.5">
          <Button asChild size="icon" variant="ghost">
            <a
              aria-label="GitHub"
              href="https://github.com/mblode/color-mixer"
              rel="noreferrer"
              target="_blank"
            >
              <GithubIcon className="size-4" />
            </a>
          </Button>

          <Button asChild size="icon" variant="ghost">
            <a aria-label="How the mixing works" href="#how-it-works">
              <CircleInfoIcon aria-hidden="true" className="size-4" />
            </a>
          </Button>
        </div>
      </header>

      {isChecking ? <CanvasMessage>Checking for WebGPU…</CanvasMessage> : null}

      {capability.status === "unsupported" ? (
        <WebGPUFallback reason={capability.reason} />
      ) : null}

      {simulationError ? (
        <CanvasMessage>
          <p className="font-medium text-base text-foreground">
            The simulation stopped
          </p>
          <p className="mt-1 max-w-[42ch]">{simulationError}</p>
        </CanvasMessage>
      ) : null}

      {/* The dock is gated on WebGPU, the credit is not: `isSupported` only
          becomes true in an effect, so anything inside that branch is missing
          from the server-rendered HTML a crawler reads. A column, so the two
          never overlap on a narrow viewport. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 p-4 sm:p-6">
        {isSupported ? (
          <>
            {/* Warm tint, not bg-card: a white surface over a white canvas would
              only be visible by its shadow. */}
            {/* No overflow clipping: the swatch tooltips have to escape upward,
              and flex-wrap already handles narrow viewports. */}
            {/* Inset ring, not an outset one: an outset ring paints outside the
              backdrop-filtered box and seams against it, which reads as a
              second edge along the bottom where the shadow makes it legible. */}
            <div className="dock pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-3 rounded-surface bg-background/85 p-(--surface-inset) shadow-[0_8px_30px_-6px_rgba(15,10,6,0.18)] ring-1 ring-inset ring-black/10 backdrop-blur-xl sm:gap-5">
              <PigmentControls
                customPigment={customPigment}
                onCustomColorChange={handleCustomColorChange}
                onSelectPigment={setPigment}
                palette={pigmentPalette}
                pigment={pigment}
              />

              <span
                aria-hidden="true"
                className="hidden h-14 w-px bg-black/5 lg:block"
              />

              <BrushControls
                flow={brushFlow}
                onFlowChange={setBrushFlow}
                onRadiusChange={setBrushRadius}
                onToolChange={setTool}
                pigmentHex={pigment.hex}
                radius={brushRadius}
                tool={tool}
              />

              <span
                aria-hidden="true"
                className="hidden h-14 w-px bg-black/5 lg:block"
              />

              <div className="flex items-center gap-2">
                <Button
                  disabled={!history?.canUndo}
                  onClick={handleUndo}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Undo
                </Button>
                <Button
                  disabled={!history?.canRedo}
                  onClick={handleRedo}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Redo
                </Button>
                <Button
                  onClick={handleClear}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Clear
                </Button>
              </div>
            </div>
          </>
        ) : null}

        {/* A real contentinfo landmark. This used to be a credit inside the
            "How the mixing works" disclosure, which a closed <details> keeps
            out of the accessibility tree entirely. */}
        <footer className="pointer-events-auto">
          <CraftedBy />
        </footer>
      </div>
    </div>
  );
}

function CanvasMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center text-muted-foreground text-sm">
      {children}
    </div>
  );
}

const fallbackCopy: Record<WebGPUUnsupportedReason, string> = {
  "no-api":
    "The mixer simulates wet paint on your graphics card, and this browser can’t do that yet. Try a recent version of Chrome, Edge or Safari.",
  "no-adapter":
    "Your browser has WebGPU but couldn’t reach a graphics card. Turn on hardware acceleration in its settings, or try another device.",
};

function WebGPUFallback({
  reason = "no-api",
}: {
  reason?: WebGPUUnsupportedReason;
}) {
  return (
    <CanvasMessage>
      {/* Painted in this app and read back from its canvas, not a mock-up.
          Hidden on short screens, where it would run under the header. */}
      {/* biome-ignore lint/performance/noImgElement: self-hosted, one size */}
      <img
        alt="Three wavy strokes painted in the mixer. Yellow and blue make green where they cross, and yellow and red make orange."
        className="mb-5 h-auto max-h-[36dvh] w-auto max-w-full sm:max-w-lg [@media(max-height:30rem)]:hidden"
        height={340}
        src="/color-mixer/still.webp"
        width={780}
      />
      <h2 className="font-medium text-base text-foreground">
        This needs WebGPU
      </h2>
      <p className="mt-1 max-w-[42ch]">{fallbackCopy[reason]}</p>
      <Button asChild className="mt-4" size="sm" variant="outline">
        <a
          href="https://developer.chrome.com/docs/web-platform/webgpu"
          rel="noreferrer"
          target="_blank"
        >
          Open WebGPU docs
        </a>
      </Button>
    </CanvasMessage>
  );
}

export default App;
