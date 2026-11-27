// news-image-20261127: The World in One Image, Friday 27 November 2026.
// A deterministic editorial poster drawn entirely in code. Every letter is
// plotted from a small 5x7 bitmap font defined below, every picture from
// plain geometry, and the PNG bytes are encoded by hand. No assets, no
// network, no clock, no randomness -- two runs write exactly the same file.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program writes entry.png (1024 x 1024) into that directory.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 232];
const INK: RGB = [22, 22, 22];
const BLACK: RGB = [12, 12, 12];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [178, 32, 32];
const DARKRED: RGB = [120, 20, 20];
const BLUE: RGB = [28, 76, 138];
const NAVY: RGB = [16, 34, 64];
const SKY: RGB = [122, 166, 206];
const GOLD: RGB = [226, 178, 44];
const ORANGE: RGB = [216, 108, 26];
const AMBER: RGB = [240, 166, 32];
const TEAL: RGB = [16, 110, 102];
const GREEN: RGB = [46, 125, 62];
const GREY: RGB = [96, 92, 82];
const LIGHT: RGB = [234, 227, 211];
const PANELBG: RGB = [255, 253, 247];

// ------------------------------------------------------------------ pixels
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function dot(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, c);
}
function hline(x: number, y: number, w: number, c: RGB): void {
  rect(x, y, w, 1, c);
}
function vline(x: number, y: number, h: number, c: RGB): void {
  rect(x, y, 1, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (let guard = 0; guard < 4000; guard++) {
    dot(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let x = cx - dx; x <= cx + dx; x++) dot(x, cy + dy, c);
  }
}
function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    dot(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    dot(
      Math.round(cx + (r - 1) * Math.cos(t)),
      Math.round(cy + (r - 1) * Math.sin(t)),
      c,
    );
  }
}
function tri(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  c: RGB,
): void {
  const minX = Math.min(x1, x2, x3);
  const maxX = Math.max(x1, x2, x3);
  const minY = Math.min(y1, y2, y3);
  const maxY = Math.max(y1, y2, y3);
  const d = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x2 - x) * (y3 - y) - (y2 - y) * (x3 - x)) / d;
      const b = ((x3 - x) * (y1 - y) - (y3 - y) * (x1 - x)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) dot(x, y, c);
    }
  }
}
// A flame: three nested teardrops, orange outside, amber middle, gold core.
function flame(x: number, y: number, s: number): void {
  tri(x, y - 34 * s, x - 13 * s, y + 8 * s, x + 13 * s, y + 8 * s, ORANGE);
  tri(x, y - 22 * s, x - 8 * s, y + 8 * s, x + 8 * s, y + 8 * s, AMBER);
  tri(x, y - 12 * s, x - 4 * s, y + 8 * s, x + 4 * s, y + 8 * s, GOLD);
}
// A starburst: 8 spikes around a centre, for explosions.
function burst(cx: number, cy: number, r: number, c: RGB): void {
  for (let k = 0; k < 8; k++) {
    const t = (k * Math.PI) / 4;
    const x2 = Math.round(cx + r * Math.cos(t));
    const y2 = Math.round(cy + r * Math.sin(t));
    const x3 = Math.round(cx + (r * 0.45) * Math.cos(t + 0.4));
    const y3 = Math.round(cy + (r * 0.45) * Math.sin(t + 0.4));
    tri(cx, cy, x2, y2, x3, y3, c);
  }
  disc(cx, cy, Math.round(r * 0.32), c);
}
// A small quadcopter drone silhouette.
function drone(x: number, y: number, s: number, c: RGB): void {
  rect(x - 16 * s, y - 4 * s, 32 * s, 8 * s, c);
  rect(x - 5 * s, y - 2 * s, 10 * s, 5 * s, c);
  line(x - 18 * s, y - 6 * s, x - 26 * s, y - 12 * s, c);
  line(x + 18 * s, y - 6 * s, x + 26 * s, y - 12 * s, c);
  line(x - 18 * s, y + 2 * s, x - 26 * s, y + 8 * s, c);
  line(x + 18 * s, y + 2 * s, x + 26 * s, y + 8 * s, c);
  hline(x - 34 * s, y - 13 * s, 16 * s, c);
  hline(x + 18 * s, y - 13 * s, 16 * s, c);
  hline(x - 34 * s, y + 9 * s, 16 * s, c);
  hline(x + 18 * s, y + 9 * s, 16 * s, c);
}

// ------------------------------------------------------------- PNG output
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------- font
// 5x7 bitmap font. "#" is ink, "." is empty. All poster text is uppercase,
// so only capitals, digits and punctuation are needed.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
};

function textWidth(text: string, scale: number): number {
  if (text.length === 0) return 0;
  return text.length * 6 * scale - scale;
}
function drawText(
  x: number,
  y: number,
  text: string,
  scale: number,
  c: RGB,
): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawCentred(
  cx: number,
  y: number,
  text: string,
  scale: number,
  c: RGB,
): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}
// Greedy word wrap: returns lines that fit maxW pixels at the given scale.
function wrap(text: string, maxW: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function paragraph(
  x: number,
  y: number,
  text: string,
  maxW: number,
  scale: number,
  c: RGB,
  leading: number,
): number {
  const lines = wrap(text, maxW, scale);
  for (let i = 0; i < lines.length; i++) {
    drawText(x, y + i * leading, lines[i], scale, c);
  }
  return y + lines.length * leading;
}

// ------------------------------------------------------------------ layout
const MX = 28; // page margin
const RX = W - MX; // right edge (996)

function frame(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, PANELBG);
  hline(x, y, w, INK);
  hline(x, y + h - 1, w, INK);
  vline(x, y, h, INK);
  vline(x + w - 1, y, h, INK);
}

function masthead(): void {
  rect(0, 0, W, 112, BLACK);
  drawCentred(W / 2, 16, "THE WORLD IN ONE IMAGE", 4, WHITE);
  drawCentred(W / 2, 62, "FRIDAY 27 NOVEMBER 2026", 3, GOLD);
  rect(0, 112, W, 6, RED);
}

function hero(): void {
  const x = MX;
  const y = 130;
  const w = RX - MX;
  const h = 338;
  frame(x, y, w, h);
  // Left: text column.
  const tx = x + 24;
  const tw = 560;
  drawText(tx, y + 22, "GULF UNDER FIRE", 5, RED);
  rect(tx, y + 66, textWidth("GULF UNDER FIRE", 5), 6, RED);
  drawText(tx, y + 92, "DRONE ATTACK IN KUWAIT", 3, INK);
  drawText(tx, y + 120, "KILLS TWO ITALIANS", 3, INK);
  paragraph(
    tx,
    y + 164,
    "A drone attack on a Kuwaiti military site killed two Italian technicians. Kuwait and Italy blame Iran, which denies it. Hours later a Houthi missile hit the Aramco refinery at Jazan in Saudi Arabia, killing one worker. Brent crude jumped toward $100 a barrel.",
    tw,
    2,
    INK,
    20,
  );
  drawText(tx, y + 296, "BRENT CRUDE $97.71 - FIRST WEEKLY", 2, DARKRED);
  drawText(tx, y + 316, "GAIN IN A MONTH", 2, DARKRED);
  // Right: night-sky illustration.
  const ix = x + 612;
  const iy = y + 20;
  const iw = w - 636;
  const ih = h - 40;
  rect(ix, iy, iw, ih, NAVY);
  // Stars.
  const stars: Array<[number, number]> = [
    [18, 22], [52, 44], [96, 18], [140, 40], [188, 24], [232, 48],
    [276, 20], [312, 42], [70, 66], [160, 72], [250, 70], [300, 88],
  ];
  for (const [sx, sy] of stars) dot(ix + sx, iy + sy, WHITE);
  disc(ix + 286, iy + 34, 16, GOLD);
  // Two drones crossing the sky.
  drone(ix + 90, iy + 96, 1, WHITE);
  drone(ix + 210, iy + 150, 1, SKY);
  // Explosion over the refinery.
  burst(ix + 250, iy + 216, 40, ORANGE);
  burst(ix + 250, iy + 216, 24, AMBER);
  burst(ix + 250, iy + 216, 12, GOLD);
  // Refinery: towers and tanks on the ground.
  const gy = iy + ih - 18;
  rect(ix + 12, gy, iw - 24, 18, BLACK);
  rect(ix + 40, gy - 62, 26, 62, GREY);
  rect(ix + 80, gy - 84, 22, 84, GREY);
  rect(ix + 116, gy - 48, 30, 48, GREY);
  disc(ix + 210, gy - 26, 26, GREY);
  disc(ix + 268, gy - 20, 20, GREY);
  flame(ix + 53, gy - 66, 1);
  flame(ix + 91, gy - 88, 1);
  flame(ix + 210, gy - 56, 1);
}

function panel(
  x: number,
  y: number,
  w: number,
  h: number,
  bar: RGB,
  kicker: string,
  headline: string,
  body: string,
): void {
  frame(x, y, w, h);
  rect(x, y, 8, h, bar);
  const tx = x + 22;
  const tw = w - 40;
  drawText(tx, y + 16, kicker, 2, bar);
  paragraph(tx, y + 42, headline, tw, 3, INK, 24);
  const headLines = wrap(headline, tw, 3).length;
  paragraph(tx, y + 42 + headLines * 24 + 10, body, tw, 2, INK, 18);
}

function panels(): void {
  const y = 484;
  const h = 252;
  const w = 308;
  panel(
    MX, y, w, h, RED, "UKRAINE",
    "155 DRONES IN ONE NIGHT",
    "Russia fired 155 drones at Ukraine overnight, 83 of them jet-powered Shaheds. Defences downed 110, but 27 sites were hit and one man died.",
  );
  panel(
    MX + w + 22, y, w, h, BLUE, "WASHINGTON",
    "TRUMP TO PUTIN: PULL BACK",
    "Trump said he asked Putin to pull all aggression back from Europe after meeting him in China. Zelensky called befriending Putin strange, like befriending Hitler.",
  );
  panel(
    MX + 2 * (w + 22), y, w, h, GOLD, "BRUSSELS",
    "EU SUMMIT FAILS ON BUDGET",
    "EU leaders ended 12 hours of talks with no deal on the 2028-2034 budget and no decision on a EUR 45bn loan for Ukraine until December.",
  );
}

function briefs(): void {
  const y0 = 752;
  drawText(MX, y0, "ALSO TODAY", 3, RED);
  hline(MX + textWidth("ALSO TODAY", 3) + 16, y0 + 10, RX - MX - textWidth("ALSO TODAY", 3) - 16, 2);
  const left: string[] = [
    "GAZA: ISRAELI STRIKES KILL 10, INCL. HAMAS OFFICIAL KHALED ABU NADA",
    "STORM: THANKSGIVING STORM CUTS POWER TO 800,000+ IN THE US",
    "MARKETS: CHINA STOCKS POST BIGGEST GAIN IN TWO YEARS",
    "EBOLA: CONGO OUTBREAK PASSES 12,000 CASES, 5,904 DEAD",
    "NEW ZEALAND: PARLIAMENT DEADLOCKED, 65 OF 130 SEATS",
  ];
  const right: string[] = [
    "KARACHI: BUILDING COLLAPSE KILLS 7, 14 STILL MISSING",
    "ECB: SPAIN'S HERNANDEZ DE COS PICKED TO LEAD",
    "BANGKOK: REFINERY BLAST INJURES 9",
    "MYANMAR: REJECTS PARTS OF ICJ ROHINGYA RULING",
    "LONDON: 24-HOUR TUBE STRIKE BRINGS CHAOS",
  ];
  for (let i = 0; i < 5; i++) {
    const yy = y0 + 30 + i * 32;
    disc(MX + 4, yy + 6, 3, RED);
    paragraph(MX + 16, yy, left[i], 452, 2, INK, 17);
    disc(MX + 500 + 4, yy + 6, 3, RED);
    paragraph(MX + 516, yy, right[i], 452, 2, INK, 17);
  }
}

function ticker(): void {
  rect(0, 954, W, 42, BLACK);
  drawCentred(
    W / 2,
    966,
    "DUTERTE ICC TRIAL OPENS MONDAY - VENEZUELA REPEALS OPPOSITION BAN",
    2,
    WHITE,
  );
  rect(0, 996, W, 28, PAPER);
  drawCentred(W / 2, 1004, "THE WORLD IN ONE IMAGE - 27 NOVEMBER 2026", 1, GREY);
}

// --------------------------------------------------------------------- main
fill(PAPER);
masthead();
hero();
panels();
briefs();
ticker();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", encodePNG());
