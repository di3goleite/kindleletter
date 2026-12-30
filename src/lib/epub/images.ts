import sharp from "sharp";
import { safeFetch } from "../ssrf";

export async function toKindleImage(
  url: string,
  size: { width: number; height: number } = { width: 1200, height: 1600 },
): Promise<{ bytes: Buffer; mime: string } | null> {
  try {
    const response = await safeFetch(url, { timeoutMs: 10000 });
    if (!response.ok) return null;
    const input = Buffer.from(await response.arrayBuffer());
    if (input.length > 8_000_000) return null;
    let image = sharp(input, { failOn: "none" }).rotate().grayscale().resize({
      width: size.width,
      height: size.height,
      fit: "inside",
      withoutEnlargement: true,
    });
    const stats = await sharp(input, { failOn: "none" }).grayscale().stats();
    const mean = stats.channels[0]?.mean ?? 128;
    if (mean < 45) {
      image = image.linear(1.35, 18);
    } else if (size.width <= 480) {
      image = image.linear(1.12, -8);
    }
    const bytes = await image.jpeg({ quality: size.width <= 480 ? 68 : 72, mozjpeg: true }).toBuffer();
    return { bytes, mime: "image/jpeg" };
  } catch {
    return null;
  }
}
