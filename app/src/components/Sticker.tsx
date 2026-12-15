import Image from "next/image";

/** Organic blob outlines, drawn in a 100×100 box. */
const BLOBS = {
  round: "M50 0 C78 0 100 22 100 50 C100 78 78 100 50 100 C22 100 0 78 0 50 C0 22 22 0 50 0 Z",
  wobble:
    "M6 40 C0 18 18 4 36 10 C47 14 52 2 66 3 C82 4 88 16 94 28 C101 42 92 52 97 66 C102 82 88 99 70 95 C58 92 52 100 38 98 C20 96 2 88 4 72 C5 62 12 56 6 40 Z",
} as const;

const enc = (svg: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;

/**
 * A cut-out person on a coloured blob. The top of the photo (heads, hair,
 * raised hands) may pop out above the blob, but everything below `cut` is
 * clipped to the blob's outline with a soft edge, so the photo's straight
 * bottom never shows.
 */
export function Sticker({
  src,
  color,
  alt = "",
  aspect = 0.8,
  blobTop = 30,
  cut,
  shape = "round",
  priority,
  sizes = "240px",
  className = "",
}: {
  src: string;
  color: string;
  alt?: string;
  /** width / height of the photo */
  aspect?: number;
  /** where the blob starts, as % of the sticker's height */
  blobTop?: number;
  /** above this line (% of height) the photo is never clipped; defaults to the blob's middle */
  cut?: number;
  shape?: keyof typeof BLOBS;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const h = 100 - blobTop;
  const keep = cut ?? blobTop + h / 2;
  const path = BLOBS[shape];
  const g = `translate(0 ${blobTop}) scale(1 ${h / 100})`;
  const mask = enc(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">` +
      `<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter>` +
      `<g filter="url(#f)" fill="#fff"><rect x="-20" y="-20" width="140" height="${keep + 20}"/>` +
      `<path transform="${g} translate(3 1.5) scale(.94 .95)" d="${path}"/></g></svg>`,
  );
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: aspect }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path transform={g} d={path} fill={color} />
      </svg>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-contain object-bottom"
        style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}
      />
    </div>
  );
}

/** A clean sticker outline around a cut-out's silhouette (12 directions, so the edge stays smooth). */
export function outline(color: string, w = 3) {
  const d = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `drop-shadow(${(Math.cos(a) * w).toFixed(2)}px ${(Math.sin(a) * w).toFixed(2)}px 0 ${color})`;
  });
  return d.join(" ") + " drop-shadow(0 12px 16px rgba(27,23,20,.16))";
}
