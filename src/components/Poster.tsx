"use client";

import type Konva from "konva";
import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { Circle, Group, Image as KImage, Layer, Line, Rect, Stage, Star, Text, Transformer } from "react-konva";
import type { PhotoView } from "@/lib/ad";
import { FONTS } from "@/lib/fonts";
import type { Op, PosterLayout } from "@/lib/layout";

type PhotoOp = Extract<Op, { op: "photo" }>;

/** A change the owner made by hand: move by dx/dy and grow by `ratio`. In poster pixels. */
export interface PartChange {
  ddx: number;
  ddy: number;
  ratio: number;
}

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

function drawOp(o: Op, i: number, image: HTMLImageElement | null, view: PhotoView): ReactNode {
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
        <Group key={i} clipFunc={(ctx) => clip(ctx, o)} listening={false}>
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
}

/** Ops in drawing order, with the ops of one part kept together so the part can move as one. */
function segments(ops: Op[]): { part?: number; ops: [Op, number][] }[] {
  const out: { part?: number; ops: [Op, number][] }[] = [];
  ops.forEach((o, i) => {
    const last = out[out.length - 1];
    if (last && last.part === o.part) last.ops.push([o, i]);
    else out.push({ part: o.part, ops: [[o, i]] });
  });
  return out;
}

export default function Poster({ layout, image, view, width, ref, editable = false, selected = null, onSelect, onChange }: {
  layout: PosterLayout;
  image: HTMLImageElement | null;
  view: PhotoView;
  width: number;
  ref?: Ref<Konva.Stage>;
  /** Lets the owner tap, drag and resize text blocks and the badge. */
  editable?: boolean;
  selected?: number | null;
  onSelect?: (part: number | null) => void;
  onChange?: (part: number, change: PartChange) => void;
}) {
  const scale = width / layout.width;
  const groups = useRef(new Map<number, Konva.Group>());
  const transformer = useRef<Konva.Transformer>(null);

  useEffect(() => {
    const node = selected === null ? undefined : groups.current.get(selected);
    transformer.current?.nodes(node ? [node] : []);
    transformer.current?.getLayer()?.batchDraw();
  }, [selected, layout]);

  const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => {
    const container = e.target.getStage()?.container();
    if (container) container.style.cursor = cursor;
  };

  function dragEnd(part: number, e: Konva.KonvaEventObject<DragEvent>) {
    const node = e.currentTarget as Konva.Group;
    const change = { ddx: node.x(), ddy: node.y(), ratio: 1 };
    node.position({ x: 0, y: 0 }); // the new layout draws the part in its new place
    onChange?.(part, change);
  }

  function transformEnd(part: number, e: Konva.KonvaEventObject<Event>) {
    const node = e.currentTarget as Konva.Group;
    const layer = node.getLayer()!;
    const before = node.getClientRect({ skipTransform: true });
    const after = node.getClientRect({ relativeTo: layer });
    node.position({ x: 0, y: 0 });
    node.scale({ x: 1, y: 1 });
    if (!before.width) return;
    onChange?.(part, {
      ddx: after.x + after.width / 2 - (before.x + before.width / 2),
      ddy: after.y + after.height / 2 - (before.y + before.height / 2),
      ratio: after.width / before.width,
    });
  }

  return (
    <Stage ref={ref} width={width} height={layout.height * scale} scaleX={scale} scaleY={scale} listening={editable}
      onMouseDown={(e) => { if (editable && e.target === e.target.getStage()) onSelect?.(null); }}
      onTouchStart={(e) => { if (editable && e.target === e.target.getStage()) onSelect?.(null); }}>
      <Layer>
        {segments(layout.ops).map((seg, k) => {
          const drawn = seg.ops.map(([o, i]) => drawOp(o, i, image, view));
          if (seg.part === undefined || !editable) return <Group key={`s${k}`} listening={false}>{drawn}</Group>;
          const part = seg.part;
          return (
            <Group key={`p${part}`} name="part" draggable
              ref={(node) => { if (node) groups.current.set(part, node); else groups.current.delete(part); }}
              onMouseDown={() => onSelect?.(part)} onTouchStart={() => onSelect?.(part)}
              onMouseEnter={(e) => setCursor(e, "move")} onMouseLeave={(e) => setCursor(e, "")}
              onDragEnd={(e) => dragEnd(part, e)} onTransformEnd={(e) => transformEnd(part, e)}>
              {drawn}
            </Group>
          );
        })}
      </Layer>
      {editable && (
        <Layer name="ui">
          <Transformer ref={transformer} rotateEnabled={false} flipEnabled={false} keepRatio
            enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
            anchorSize={Math.max(10, 28 * scale)} borderStroke="#0B7A53" anchorStroke="#0B7A53" borderStrokeWidth={2}
            boundBoxFunc={(oldBox, box) => (box.width < 40 || box.height < 20 ? oldBox : box)} />
        </Layer>
      )}
    </Stage>
  );
}

/** Make the PNG at full poster size, not at the size shown on screen. The selection frame is left out. */
export async function exportPng(stage: Konva.Stage, width: number, height: number): Promise<Blob> {
  const copy = stage.clone({ container: document.createElement("div") }) as Konva.Stage;
  try {
    copy.find(".ui").forEach((node) => node.destroy());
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
