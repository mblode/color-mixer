import { MixboxEngine } from "../lib/color/mixbox-engine";
import { hexToRgb, rgbToHex } from "../lib/color/srgb";
import { type PigmentPreset, pigmentPalette } from "../lib/pigments";

const engine = new MixboxEngine();

const pigment = (name: string): PigmentPreset => {
  const found = pigmentPalette.find((entry) => entry.name === name);
  if (!found) {
    throw new Error(`No pigment named "${name}" in the palette`);
  }
  return found;
};

const paintMix = (a: PigmentPreset, b: PigmentPreset): string =>
  rgbToHex(
    engine.mix([
      { rgb: hexToRgb(a.hex), tintingStrength: a.tintingStrength, weight: 1 },
      { rgb: hexToRgb(b.hex), tintingStrength: b.tintingStrength, weight: 1 },
    ])
  );

const screenMix = (a: PigmentPreset, b: PigmentPreset): string => {
  const [ar, ag, ab] = hexToRgb(a.hex);
  const [br, bg, bb] = hexToRgb(b.hex);
  return rgbToHex([(ar + br) / 2, (ag + bg) / 2, (ab + bb) / 2]);
};

const examples = [
  {
    pair: ["Cadmium Yellow", "Ultramarine Blue"],
    result: "A deep green. The screen average is olive.",
  },
  {
    pair: ["Hansa Yellow", "Cobalt Blue"],
    result: "A brighter, grassier green.",
  },
  {
    pair: ["Cadmium Red", "Cadmium Yellow"],
    result: "Orange, which both methods roughly agree on.",
  },
  {
    pair: ["Phthalo Blue", "Titanium White"],
    result: "Still a strong blue. Phthalo outweighs white six to one.",
  },
  {
    pair: ["Ultramarine Blue", "Burnt Sienna"],
    result: "A near black that many painters mix instead of using black paint.",
  },
  {
    pair: ["Quinacridone Magenta", "Titanium White"],
    result: "A clean magenta tint, not a dusty pink.",
  },
].map(({ pair: [first, second], result }) => {
  const a = pigment(first);
  const b = pigment(second);
  return { a, b, paint: paintMix(a, b), result, screen: screenMix(a, b) };
});

function Swatch({ hex, label }: { hex: string; label: string }) {
  return (
    <span className="flex flex-col items-center gap-1 text-xs">
      <span
        aria-hidden="true"
        className="size-10 rounded-full ring-1 ring-inset ring-black/10"
        style={{ backgroundColor: hex }}
      />
      <span className="font-mono text-[11px] text-muted-foreground">
        {label}
      </span>
    </span>
  );
}

const sectionHeading = "font-medium text-foreground text-lg tracking-tight";

export function MixingGuide() {
  return (
    <article
      aria-labelledby="how-it-works"
      className="mx-auto max-w-[68ch] space-y-10 px-5 pt-6 pb-16 text-muted-foreground leading-relaxed sm:px-6"
    >
      <section className="space-y-3">
        <h2
          className="scroll-mt-6 font-medium text-2xl text-foreground tracking-tight"
          id="how-it-works"
        >
          An online colour mixer that mixes like paint
        </h2>
        <p>
          Pick a pigment, paint a stroke, then drag a second colour through it.
          The two blend the way real paint does, so blue and yellow make green
          rather than grey. It is free and runs in your browser with nothing to
          install.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className={sectionHeading}>How to use it</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Choose a pigment from the palette, or pick any colour of your own.
          </li>
          <li>
            Paint lays colour down. Smudge drags the wet paint already on the
            canvas.
          </li>
          <li>Brush size and Flow set how much paint each stroke puts down.</li>
          <li>Undo with Ctrl+Z or Cmd+Z, and press Clear to start over.</li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className={sectionHeading}>Mixing paint versus mixing light</h2>
        <p>
          Light adds up. A screen makes yellow by lighting its red and green
          pixels together, and more light always means a brighter colour.
        </p>
        <p>
          Paint subtracts. Each pigment absorbs part of the light that hits it,
          and a mix reflects only what both pigments let through. Yellow
          reflects green and red, blue reflects green and blue, so the mix of
          the two is green.
        </p>
        <p>
          Most colour mixers on the web average the RGB numbers instead, which
          is closer to mixing light. That is why they turn blue and yellow into
          grey. This one works in Mixbox’s pigment space instead, from Sochorová
          and Jamriška’s SIGGRAPH Asia 2021 paper.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className={sectionHeading}>Colour mixing examples</h2>
        <p>
          Equal parts of each pair, mixed as paint and as a plain RGB average.
        </p>
        <ul className="space-y-4">
          {examples.map(({ a, b, paint, result, screen }) => (
            <li
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5"
              key={`${a.id}-${b.id}`}
            >
              <span className="flex shrink-0 items-start gap-3">
                <Swatch hex={a.hex} label={a.colorIndex ?? a.hex} />
                <span aria-hidden="true" className="pt-2.5">
                  +
                </span>
                <Swatch hex={b.hex} label={b.colorIndex ?? b.hex} />
                <span aria-hidden="true" className="pt-2.5">
                  =
                </span>
                <Swatch hex={paint} label={paint} />
                <Swatch hex={screen} label="RGB" />
              </span>
              <span>
                <span className="font-medium text-foreground">
                  {a.name} and {b.name}.
                </span>{" "}
                {result}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className={sectionHeading}>Why a little phthalo goes a long way</h2>
        <p>
          The palette is real paint. Each pigment keeps its Colour Index name,
          so cadmium yellow is PY35 and phthalo blue is PB15, the same codes on
          the side of the tube.
        </p>
        <p>
          Every pigment also carries a tinting strength, and that’s the part
          that catches you. Phthalo blue sits at 3, titanium white at 0.5. A
          little phthalo swallows a lot of white, so half and half on the canvas
          is nothing like half and half in the result.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className={sectionHeading}>What you need</h2>
        <p>
          The mixer simulates wet paint on your graphics card through WebGPU. If
          your browser does not support it, the canvas says so instead of
          loading. The source is on{" "}
          <a
            className="text-foreground underline underline-offset-4"
            href="https://github.com/mblode/color-mixer"
            rel="noreferrer"
            target="_blank"
          >
            GitHub
          </a>
          , and there are more experiments like it on{" "}
          <a
            className="text-foreground underline underline-offset-4"
            href="https://blode.co/projects"
          >
            Matthew Blode’s projects
          </a>
          .
        </p>
      </section>
    </article>
  );
}
