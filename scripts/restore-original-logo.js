/**
 * Restores branding from the uploaded official IMLC logo.
 * Does not redesign — only optimizes size, transparency, and favicon crops.
 *
 * Usage: node scripts/restore-original-logo.js [path-to-source.jpg]
 */
const fs = require("fs");
const path = require("path");

const DEFAULT_SOURCE = path.join(
  __dirname,
  "..",
  "..",
  ".grok",
  "sessions",
  "C%3A%5CUsers%5Cuser%019e9787-dacc-71c3-8601-549db8fc9c85",
  "assets",
  "image-9f1bbfaf-5f2c-47fb-b90b-60d210130173.jpg"
);

async function whiteToTransparent(sharp, input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 248 && g > 248 && b > 248) data[i + 3] = 0;
  }
  return sharp(data, { raw: { width, height, channels } }).png();
}

async function main() {
  let sharp;
  let toIco;
  try {
    sharp = require("sharp");
    toIco = require("to-ico");
  } catch {
    console.error("Run: npm install --save-dev sharp to-ico");
    process.exit(1);
  }

  const root = path.join(__dirname, "..");
  const assetsDir = path.join(root, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });

  const sourceArg = process.argv[2];
  const source = sourceArg || DEFAULT_SOURCE;
  if (!fs.existsSync(source)) {
    console.error("Source logo not found:", source);
    process.exit(1);
  }

  const meta = await sharp(source).metadata();
  const size = Math.min(meta.width, meta.height);
  const left = Math.floor((meta.width - size) / 2);
  const top = Math.floor((meta.height - size) / 2);

  const square = await sharp(source).extract({ left, top, width: size, height: size }).toBuffer();
  const transparent = await whiteToTransparent(sharp, square);

  const logoPng = path.join(assetsDir, "logo.png");
  await transparent
    .clone()
    .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(logoPng);

  const logoSvg = path.join(assetsDir, "logo.svg");
  fs.writeFileSync(
    logoSvg,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024" role="img" aria-label="International Modern Language Center">
  <image width="1024" height="1024" xlink:href="logo.png"/>
</svg>`
  );

  // Favicon: center crop from the same master (globe + book + ribbon)
  const cropMargin = Math.round(size * 0.22);
  const cropSize = size - cropMargin * 2;
  const iconCrop = await sharp(square)
    .extract({ left: cropMargin, top: cropMargin, width: cropSize, height: cropSize })
    .toBuffer();
  const iconTransparent = await whiteToTransparent(sharp, iconCrop);
  const iconPngBuf = await iconTransparent.clone().resize(512, 512).png().toBuffer();

  const logoIconPng = path.join(assetsDir, "logo-icon.png");
  fs.writeFileSync(logoIconPng, iconPngBuf);

  const logoIconSvg = path.join(assetsDir, "logo-icon.svg");
  fs.writeFileSync(
    logoIconSvg,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512" role="img" aria-label="IMLC">
  <image width="512" height="512" xlink:href="logo-icon.png"/>
</svg>`
  );

  const favicon32 = path.join(root, "favicon-32x32.png");
  const favicon16 = path.join(root, "favicon-16x16.png");
  const appleTouch = path.join(root, "apple-touch-icon.png");
  const faviconIco = path.join(root, "favicon.ico");

  const sizes = [
    { file: favicon32, size: 32 },
    { file: favicon16, size: 16 },
    { file: appleTouch, size: 180 }
  ];
  for (const { file, size: px } of sizes) {
    await sharp(iconPngBuf)
      .resize(px, px, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(file);
  }

  const ico16 = await sharp(iconPngBuf).resize(16, 16).png().toBuffer();
  const ico32 = await sharp(iconPngBuf).resize(32, 32).png().toBuffer();
  const ico48 = await sharp(iconPngBuf).resize(48, 48).png().toBuffer();
  fs.writeFileSync(faviconIco, await toIco([ico16, ico32, ico48]));

  // Remove legacy generated files if present
  for (const legacy of ["logo-original.png", "logo-original.svg"]) {
    const p = path.join(assetsDir, legacy);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  console.log("Restored official IMLC logo from:", source);
  console.log("  assets/logo.png");
  console.log("  assets/logo.svg");
  console.log("  assets/logo-icon.png (favicon source crop)");
  console.log("  favicon.ico, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});