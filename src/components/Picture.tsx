import { getMedia, type MediaName } from "@/content/media";

interface PictureProps {
  media: MediaName;
  alt: string;
  /** How wide the image is drawn, in the `sizes` attribute's syntax. */
  sizes: string;
  className?: string;
  /** Load now, at high priority. For the one image above the fold. */
  priority?: boolean;
}

export function Picture({ media, alt, sizes, className, priority }: PictureProps) {
  const { src, avifSrcSet, width, height } = getMedia(media);
  return (
    <picture>
      <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        {...{ fetchpriority: priority ? "high" : "auto" }}
      />
    </picture>
  );
}
