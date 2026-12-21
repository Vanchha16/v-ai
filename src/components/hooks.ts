import { useCallback, useEffect, useState } from "react";
import { loadPosterFonts } from "@/lib/fonts";
import { record, startHistory, undo } from "@/lib/history";

export function usePosterFonts(): "loading" | "ready" | "error" {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    loadPosterFonts().then(
      () => live && setState("ready"),
      () => live && setState("error"),
    );
    return () => { live = false; };
  }, []);
  return state;
}

export function useImage(src: string): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.onload = () => live && setImage(img);
    img.src = src;
    return () => { live = false; };
  }, [src]);
  return image;
}

/** Size of the box that holds the poster. */
export function useBox(): [(node: HTMLElement | null) => void, { w: number; h: number }] {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setBox({ w: Math.floor(entry.contentRect.width), h: Math.floor(entry.contentRect.height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [useCallback((n) => setNode(n), []), box];
}

/** A value with undo. `set(next, key)`: changes with the same key close together are one undo step. */
export function useHistory<T>(initial: T) {
  const [h, setH] = useState(() => startHistory(initial));
  const set = useCallback((next: T | ((prev: T) => T), key: string | null = null) => {
    setH((cur) => record(cur, typeof next === "function" ? (next as (prev: T) => T)(cur.now) : next, key, Date.now()));
  }, []);
  const back = useCallback(() => setH(undo), []);
  return { value: h.now, set, undo: back, canUndo: h.past.length > 0 };
}
