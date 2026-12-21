const MAX_BYTES = 20 * 1024 * 1024;
const MAX_SIDE = 2400;

export type PhotoError = "photoBad" | "photoBig";

/** Opens the photo in the browser and makes very large ones smaller. Nothing is uploaded. */
export async function readPhoto(file: File): Promise<{ src: string } | { error: PhotoError }> {
  if (file.size > MAX_BYTES) return { error: "photoBig" };
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { error: "photoBad" };
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.93));
  return blob ? { src: URL.createObjectURL(blob) } : { error: "photoBad" };
}
