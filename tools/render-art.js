#!/usr/bin/env node
/**
 * Pre-render the hand-authored SVGs (which use an feTurbulence crayon filter)
 * into plain PNGs. The TV browser is much happier compositing flat bitmaps than
 * re-rasterizing a displacement filter for every animal at 4K.
 *
 *   node tools/render-art.js
 *
 * SVG stays the editable source of truth. The static server serves
 * /img/.../<name> by preferring the .png, then falling back to .svg, so a new
 * animal still works before you re-run this script.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "preview", "node_modules", "playwright"));

const ROOT = path.join(__dirname, "..");
const IMG = path.join(ROOT, "public", "img");

const ANIMAL_MAX = 640;
const OBJECT_MAX = 640;
const GRAIN_SIZE = 384;

function svgFiles(dir) {
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith(".svg"))
    .sort()
    .map((name) => path.join(dir, name));
}

function viewBoxSize(svg) {
  const m = /viewBox\s*=\s*"([^"]+)"/.exec(svg);
  if (!m) return { w: 120, h: 120 };
  const parts = m[1].trim().split(/[\s,]+/).map(Number);
  return { w: parts[2] || 120, h: parts[3] || 120 };
}

function targetSize(vb, max) {
  const scale = max / Math.max(vb.w, vb.h);
  return { w: Math.round(vb.w * scale), h: Math.round(vb.h * scale) };
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("about:blank");

  const jobs = [];
  for (const file of svgFiles(path.join(IMG, "animals"))) {
    jobs.push({ file, max: ANIMAL_MAX });
  }
  for (const file of svgFiles(path.join(IMG, "objects"))) {
    jobs.push({ file, max: OBJECT_MAX });
  }
  jobs.push({ file: path.join(IMG, "grain.svg"), fixed: GRAIN_SIZE });

  let totalPng = 0;
  for (const job of jobs) {
    const svg = fs.readFileSync(job.file, "utf8");
    const vb = viewBoxSize(svg);
    const size = job.fixed
      ? { w: job.fixed, h: job.fixed }
      : targetSize(vb, job.max);
    const dataUrl = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");

    const pngBase64 = await page.evaluate(async ({ dataUrl, w, h }) => {
      const img = new Image();
      img.src = dataUrl;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/png").split(",")[1];
    }, { dataUrl, ...size });

    const out = job.file.replace(/\.svg$/, ".png");
    fs.writeFileSync(out, Buffer.from(pngBase64, "base64"));
    const kb = Math.round(fs.statSync(out).size / 1024);
    totalPng += fs.statSync(out).size;
    console.log(`${path.relative(ROOT, out)}  ${size.w}x${size.h}  ${kb} KB`);
  }

  console.log(`\n${jobs.length} PNGs, ${Math.round(totalPng / 1024)} KB total`);
  await browser.close();
})();
