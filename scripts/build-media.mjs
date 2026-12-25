// Turns the originals in media/source into the responsive files the site ships.
//
//   npm run media            build anything missing
//   npm run media -- --force rebuild everything
//
// Output goes to src/assets/media (committed), with sizes in src/content/media.json.
// This is a manual step on purpose: deploys never need sharp or spend time encoding.
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SOURCE = "media/source";
const OUTPUT = "src/assets/media";
const MANIFEST = "src/content/media.json";
const force = process.argv.includes("--force");

const DESKTOP = [640, 1080, 1600, 2400];
const PHONE = [360, 720, 1080];
const PHOTO = [480, 960, 1440];
const MARK = [96];
const LOGO = [96, 144];

/**
 * `crop` is { left, top, width, height } in source pixels. SentinelAuth captures are cropped
 * below the header because that header shows the signed-in email address. `extendBottom`
 * repeats the last row of pixels. `quality` is for captures at 1x, whose text is only a pixel
 * thick.
 */
const items = [
  { name: "applictus-dashboard", src: "applictus-dashboard.webp", widths: DESKTOP },
  { name: "applictus-detail", src: "applictus-detail.webp", widths: DESKTOP },
  {
    name: "applictus-reasoning",
    src: "applictus-detail.webp",
    widths: [480, 760, 1040],
    crop: { left: 1840, top: 0, width: 1040, height: 1370 },
  },
  { name: "applictus-phone", src: "applictus-phone.webp", widths: PHONE },
  { name: "giftperch-home", src: "giftperch-home.webp", widths: DESKTOP },
  {
    // Without the grey line at the left edge of the capture and the tops of the cards at its
    // bottom. The page's empty background runs on a little instead, to fill the hero's window.
    name: "giftperch-dashboard",
    src: "giftperch-dashboard.png",
    widths: DESKTOP,
    crop: { left: 1, top: 0, width: 1593, height: 902 },
    extendBottom: 38,
    quality: 72,
  },
  {
    // The page beside the menu, which is open in this capture and on a phone isn't.
    name: "giftperch-ideas",
    src: "giftperch-ideas.png",
    widths: PHONE,
    crop: { left: 188, top: 0, width: 682, height: 909 },
    quality: 72,
  },
  {
    // The proportions of the hero's phone, and as wide as two products.
    name: "giftperch-ideas-screen",
    src: "giftperch-ideas.png",
    widths: PHONE,
    crop: { left: 199, top: 0, width: 420, height: 909 },
    quality: 72,
  },
  { name: "giftperch-chat", src: "giftperch_perchpal_chat.png", widths: DESKTOP },
  { name: "giftperch-occasions", src: "giftperch_occasions.png", widths: DESKTOP },
  // The year slider's ticks are faint, and gone at the usual quality.
  { name: "statestats-map", src: "statestats-map.png", widths: DESKTOP, quality: 66 },
  { name: "statestats-compare", src: "statestats-compare.png", widths: DESKTOP },
  { name: "statestats-phone", src: "statestats-phone.png", widths: PHONE },
  {
    name: "sentinel-overview",
    src: "sentinel_admin_dash.png",
    widths: DESKTOP,
    crop: { left: 200, top: 100, width: 1200, height: 480 },
  },
  {
    name: "sentinel-audit",
    src: "sentinel_audit.png",
    widths: DESKTOP,
    crop: { left: 195, top: 95, width: 1200, height: 800 },
  },
  {
    name: "sentinel-sessions",
    src: "sentinel_sessions.png",
    widths: DESKTOP,
    crop: { left: 120, top: 95, width: 1270, height: 800 },
  },
  {
    name: "sentinel-limited",
    src: "sentinel_user_dash.png",
    widths: DESKTOP,
    crop: { left: 200, top: 100, width: 1200, height: 480 },
  },
  { name: "coach-home", src: "home_screen.png", widths: DESKTOP },
  {
    name: "coach-behavioral",
    src: "interview_q1.png",
    widths: DESKTOP,
    crop: { left: 120, top: 380, width: 950, height: 545 },
  },
  {
    name: "coach-recap",
    src: "interview_recap.png",
    widths: DESKTOP,
    crop: { left: 190, top: 0, width: 690, height: 760 },
  },
  { name: "autoscale-forecast", src: "CIRM_forecast.png", widths: DESKTOP },
  { name: "autoscale-settings", src: "CIRM_settings.png", widths: DESKTOP },
  {
    name: "flowguard-dashboard",
    src: "flowguard_dashboard.png",
    widths: DESKTOP,
    crop: { left: 165, top: 190, width: 1240, height: 470 },
  },
  {
    name: "flowguard-explore",
    src: "flowguard_explore.png",
    widths: DESKTOP,
    crop: { left: 205, top: 338, width: 1136, height: 375 },
  },
  {
    name: "flowguard-settings",
    src: "flowguard_settings.png",
    widths: DESKTOP,
    crop: { left: 150, top: 150, width: 800, height: 370 },
  },
  {
    name: "kanji-practice",
    src: "kanji_practice.png",
    widths: DESKTOP,
    crop: { left: 0, top: 88, width: 1054, height: 600 },
  },
  {
    name: "kanji-modes",
    src: "kanji_mode_select.png",
    widths: DESKTOP,
    crop: { left: 0, top: 180, width: 1286, height: 541 },
  },
  { name: "kanji-set", src: "kanji_per_set.png", widths: DESKTOP },
  {
    name: "kanji-results",
    src: "kanji_results.png",
    widths: DESKTOP,
    crop: { left: 0, top: 230, width: 1091, height: 559 },
  },
  {
    name: "covey-table",
    src: "covey_poker.png",
    widths: DESKTOP,
    crop: { left: 250, top: 12, width: 1140, height: 822 },
  },
  {
    // Above the controls of the video this frame comes from.
    name: "covey-town",
    src: "covey_newtown.png",
    widths: DESKTOP,
    crop: { left: 46, top: 104, width: 1230, height: 740 },
  },
  { name: "road-tile", src: "satellite.png", widths: [256] },
  { name: "road-mask", src: "satellite_mask.png", widths: [256] },
  { name: "mark-applictus", src: "applictus_logo.png", widths: MARK },
  { name: "mark-giftperch", src: "giftperch_icon.png", widths: MARK },
  { name: "mark-statestats", src: "statestats_logo.png", widths: MARK },
  {
    // Without the empty margin around the mark, so its size can be set by eye.
    name: "logo-virtus",
    src: "virtus-mark.png",
    widths: LOGO,
    crop: { left: 67, top: 34, width: 377, height: 444 },
  },
  {
    name: "logo-micobyte",
    src: "micobyte-logo.png",
    widths: LOGO,
    crop: { left: 118, top: 9, width: 742, height: 955 },
  },
  { name: "jason-portrait", src: "jason.png", widths: [320, 640, 960] },
  {
    // Below the white edge of the paper print.
    name: "jason-childhood",
    src: "about-pic1.jpg",
    widths: PHOTO,
    crop: { left: 0, top: 44, width: 3176, height: 3369 },
  },
  { name: "jason-graduation", src: "about-pic2.jpg", widths: PHOTO },
];

const exists = (file) =>
  access(file).then(
    () => true,
    () => false,
  );

async function build({ name, src, widths, crop, extendBottom, quality = 58 }) {
  const input = path.join(SOURCE, src);
  // rotate() applies EXIF orientation; metadata (including GPS) is dropped on output.
  const open = () => {
    const image = sharp(input).rotate();
    if (crop) image.extract(crop);
    if (extendBottom) image.extend({ bottom: extendBottom, extendWith: "copy" });
    return image;
  };
  const { info } = await open().raw().toBuffer({ resolveWithObject: true });
  const sizes = widths.filter((w) => w < info.width);
  if (sizes.length < widths.length) sizes.push(Math.min(info.width, widths.at(-1)));
  const unique = [...new Set(sizes)];

  for (const width of unique) {
    const avif = path.join(OUTPUT, `${name}-${width}.avif`);
    if (force || !(await exists(avif))) {
      await open().resize({ width }).avif({ quality, effort: 5 }).toFile(avif);
    }
  }
  // One mid-size WebP is the fallback for browsers without AVIF.
  const fallback = unique[Math.min(1, unique.length - 1)];
  const webp = path.join(OUTPUT, `${name}-${fallback}.webp`);
  if (force || !(await exists(webp))) {
    await open().resize({ width: fallback }).webp({ quality: 80 }).toFile(webp);
  }
  return [name, { width: info.width, height: info.height, widths: unique, fallback }];
}

await mkdir(OUTPUT, { recursive: true });
const queue = [...items];
const results = [];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let item = queue.shift(); item; item = queue.shift())
      results.push(await build(item));
  }),
);
results.sort(([a], [b]) => a.localeCompare(b));
await writeFile(MANIFEST, `${JSON.stringify(Object.fromEntries(results), null, 2)}\n`);
console.log(`${results.length} images ready`);
