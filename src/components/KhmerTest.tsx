"use client";

import { Layer, Stage, Text } from "react-konva";
import { FONTS, type FontId } from "@/lib/fonts";
import { HARD_STRINGS } from "@/lib/khmer-samples";
import { wrapText } from "@/lib/khmer-text";
import { measureInBrowser } from "@/lib/layout";
import { usePosterFonts } from "./hooks";

const WIDTH = 330;
const SIZE = 26;

/** Left: normal browser text. Right: the same text drawn on a canvas. They must match. */
export default function KhmerTest() {
  const state = usePosterFonts();
  if (state !== "ready") return <p className="p-6">{state === "error" ? "Fonts failed to load" : "Loading fonts..."}</p>;
  return (
    <div className="p-6" data-testid="khmer-test">
      <h1 className="text-2xl font-bold">Khmer font test</h1>
      <p>In every pair, the canvas text (right) must look like the browser text (left).</p>
      {(Object.keys(FONTS) as FontId[]).map((id) => (
        <section key={id} className="mt-8">
          <h2 className="text-xl font-bold">{FONTS[id].family}</h2>
          <div className="mt-2 grid gap-3 xl:grid-cols-2">
            {HARD_STRINGS.map((text) => {
              const lines = wrapText(text, WIDTH, measureInBrowser(id, 400, SIZE));
              const lh = SIZE * FONTS[id].lineHeight;
              return (
                <div key={text} className="flex gap-4 border-b border-ink/15 pb-2">
                  <div style={{ width: WIDTH, fontFamily: `"${FONTS[id].family}"`, fontSize: SIZE, lineHeight: `${lh}px`, whiteSpace: "pre" }}>
                    {lines.join("\n")}
                  </div>
                  <Stage width={WIDTH} height={lines.length * lh + 12}>
                    <Layer>
                      {lines.map((line, i) => (
                        <Text key={i} y={i * lh} height={lh} verticalAlign="middle" text={line} fontSize={SIZE} fontFamily={`"${FONTS[id].family}"`} wrap="none" />
                      ))}
                    </Layer>
                  </Stage>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
