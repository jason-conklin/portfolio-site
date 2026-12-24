import manifest from "./media.json";

export type MediaName = keyof typeof manifest;

const files = import.meta.glob<string>("../assets/media/*.{avif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

const url = (file: string) => {
  const found = files[`../assets/media/${file}`];
  if (!found) throw new Error(`Missing media file ${file}. Run "npm run media".`);
  return found;
};

export interface MediaAsset {
  width: number;
  height: number;
  src: string;
  avifSrcSet: string;
}

export function getMedia(name: MediaName): MediaAsset {
  const { width, height, widths, fallback } = manifest[name];
  return {
    width,
    height,
    src: url(`${name}-${fallback}.webp`),
    avifSrcSet: widths.map((w) => `${url(`${name}-${w}.avif`)} ${w}w`).join(", "),
  };
}
