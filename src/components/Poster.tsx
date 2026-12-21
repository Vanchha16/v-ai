"use client";

import type Konva from "konva";
import type { Ref } from "react";
import { Circle, Group, Image as KImage, Layer, Line, Rect, Stage, Star, Text } from "react-konva";
import type { PhotoView } from "@/lib/ad";
import { FONTS } from "@/lib/fonts";
import type { Op, PosterLayout } from "@/lib/layout";

type PhotoOp = Extract<Op, { op: "photo" }>;

function clip(ctx: Konva.Context, p: PhotoOp) {
  if (p.shape === "circle") ctx.arc(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, 0, Math.PI * 2);
  else if (p.shape === "arch") {
    const r = p.w / 2;
    ctx.moveTo(p.x, p.y + p.h);
    ctx.lineTo(p.x, p.y + r);
    ctx.arc(p.x + r, p.y + r, r, Math.PI, 0);
    ctx.lineTo(p.x + p.w, p.y + p.h);
    ctx.closePath();
  } else ctx.rect(p.x, p.y, p.w, p.h);
}

/** Fill the frame without stretching the photo. */
function cover(image: HTMLImageElement, p: PhotoOp, view: PhotoView) {
  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const scale = Math.max(p.w / iw, p.h / ih) * view.zoom;
  return {
    width: iw * scale,
    height: ih * scale,
    x: p.x - (iw * scale - p.w) * view.x,
    y: p.y - (ih * scale - p.h) * view.y,
  };
}

export default function Poster({ layout, image, view, width, ref }: {
  layout: PosterLayout;
  image: HTMLImageElement | null;
  view: PhotoView;
  width: number;
  ref?: Ref<Konva.Stage>;
}) {
  const scale = width / layout.width;
  return (
    <Stage ref={ref} width={width} height={layout.height * scale} scaleX={scale} scaleY={scale} listening={false}>
      <Layer>
        {layout.ops.map((o, i) => {
          switch (o.op) {
            case "rect":
              return <Rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} fill={o.fill} cornerRadius={o.radius} />;
            case "circle":
              return <Circle key={i} x={o.cx} y={o.cy} radius={o.r} fill={o.fill} stroke={o.stroke} strokeWidth={o.strokeWidth} />;
            case "burst":
              return <Star key={i} x={o.cx} y={o.cy} numPoints={20} innerRadius={o.r * 0.88} outerRadius={o.r} fill={o.fill} />;
            case "line":
              return <Line key={i} points={[o.x1, o.y, o.x2, o.y]} stroke={o.stroke} strokeWidth={o.width} />;
            case "photo":
              return (
                <Group key={i} clipFunc={(ctx) => clip(ctx, o)}>
                  <Rect x={o.x} y={o.y} width={o.w} height={o.h} fill="#D9D9D4" />
                  {image && <KImage image={image} {...cover(image, o, view)} />}
                </Group>
              );
            case "text":
              // One node per line, no letter spacing: the browser then joins Khmer letters correctly.
              return (
                <Text key={i} x={o.x} y={o.y} height={o.h} verticalAlign="middle" text={o.text} fontSize={o.size}
                  fontFamily={`"${FONTS[o.font].family}"`} fontStyle={o.weight === 700 ? "bold" : "normal"} fill={o.fill} wrap="none" />
              );
          }
        })}
      </Layer>
    </Stage>
  );
}

/** Make the PNG at full poster size, not at the size shown on screen. */
export async function exportPng(stage: Konva.Stage, width: number, height: number): Promise<Blob> {
  const copy = stage.clone({ container: document.createElement("div") }) as Konva.Stage;
  try {
    copy.size({ width, height });
    copy.scale({ x: 1, y: 1 });
    copy.draw();
    const canvas = copy.toCanvas({ pixelRatio: 1 });
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (!blob) throw new Error("The browser could not create the PNG.");
    return blob;
  } finally {
    copy.destroy();
  }
}
