// next/image loader for pre-generated widths (see scripts/image-widths.py): the browser gets a right-sized
// file straight from the CDN, with no on-demand resizing.
import data from "./image-widths.json";

const { widths, images } = data as { widths: number[]; images: Record<string, number> };

export default function loader({ src, width }: { src: string; width: number }) {
  const m = src.match(/^\/images\/([^/]+\.webp)$/);
  const full = m ? images[m[1]] : undefined;
  if (!m || !full || width >= full) return src;
  const w = widths.find((x) => x >= width && x < full);
  return w ? `/images/w/${w}/${m[1]}` : src;
}
