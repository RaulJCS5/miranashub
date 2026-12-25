import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const source = new URL("../references/miranas-logo.png", import.meta.url);
const output = new URL("../public/brand/", import.meta.url);
const threshold = 211.5;
const center = 627;
const radius = 562;
const pink = "#f09fd1";
const white = "#ffffff";
const black = "#000000";
const deepRose = "#824260";

// Um limiar a meio nível evita interseções nos vértices da grelha de píxeis.
function traceContours(pixels, width, height) {
  const edges = new Map();
  const points = new Map();
  const segments = [
    [],
    [[0, 3]],
    [[0, 1]],
    [[3, 1]],
    [[1, 2]],
    [
      [0, 3],
      [1, 2],
    ],
    [[0, 2]],
    [[3, 2]],
    [[2, 3]],
    [[0, 2]],
    [
      [0, 1],
      [2, 3],
    ],
    [[1, 2]],
    [[3, 1]],
    [[0, 1]],
    [[0, 3]],
    [],
  ];
  const connect = (a, b) => {
    const keyA = a.join(",");
    const keyB = b.join(",");
    points.set(keyA, a);
    points.set(keyB, b);
    edges.set(keyA, [...(edges.get(keyA) ?? []), keyB]);
    edges.set(keyB, [...(edges.get(keyB) ?? []), keyA]);
  };
  const fraction = (a, b) => (threshold - a) / (b - a);

  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const index = y * width + x;
      const a = pixels[index];
      const b = pixels[index + 1];
      const c = pixels[index + width + 1];
      const d = pixels[index + width];
      const state =
        Number(a > threshold) |
        (Number(b > threshold) << 1) |
        (Number(c > threshold) << 2) |
        (Number(d > threshold) << 3);
      if (state === 0 || state === 15) continue;

      const local = [
        [x + fraction(a, b), y],
        [x + 1, y + fraction(b, c)],
        [x + fraction(d, c), y + 1],
        [x, y + fraction(a, d)],
      ];
      const above = a + b + c + d > threshold * 4;
      const pairs =
        above && (state === 5 || state === 10)
          ? segments[15 - state]
          : segments[state];
      for (const [first, second] of pairs) connect(local[first], local[second]);
    }
  }

  const contours = [];
  while (edges.size) {
    const start = edges.keys().next().value;
    const contour = [];
    let current = start;
    let previous;
    do {
      contour.push(points.get(current));
      const neighbors = edges.get(current);
      if (neighbors?.length !== 2)
        throw new Error("Contorno do símbolo aberto.");
      edges.delete(current);
      const next = neighbors.find((key) => key !== previous);
      previous = current;
      current = next;
    } while (current !== start);
    contours.push(contour);
  }
  return contours;
}

function simplify(points, tolerance) {
  if (points.length <= 2) return points;
  const [x0, y0] = points[0];
  const [x1, y1] = points.at(-1);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lengthSquared = dx * dx + dy * dy;
  let furthest = 0;
  let distance = tolerance;

  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const t = lengthSquared
      ? Math.min(
          1,
          Math.max(0, ((x - x0) * dx + (y - y0) * dy) / lengthSquared),
        )
      : 0;
    const delta = Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
    if (delta > distance) {
      furthest = i;
      distance = delta;
    }
  }

  if (!furthest) return [points[0], points.at(-1)];
  return [
    ...simplify(points.slice(0, furthest + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(furthest), tolerance),
  ];
}

const { data, info } = await sharp(await readFile(source))
  .extractChannel(1)
  .raw()
  .toBuffer({ resolveWithObject: true });
const contours = traceContours(data, info.width, info.height);
const paths = contours.map((contour) => {
  const middle = Math.floor(contour.length / 2);
  const endpoints = [
    ...simplify(contour.slice(0, middle + 1), 0.35).slice(0, -1),
    ...simplify([...contour.slice(middle), contour[0]], 0.35).slice(0, -1),
  ];
  return (
    endpoints
      .map(([x, y], i) => {
        if (Math.hypot(x - center, y - center) >= radius) {
          throw new Error("O enquadramento circular corta o símbolo.");
        }
        return `${i ? "L" : "M"}${(x + 0.5).toFixed(2)} ${(y + 0.5).toFixed(2)}`;
      })
      .join("") + "Z"
  );
});
const silhouette = paths.join("");
const heart =
  "M627 569C621 564 601 551 601 539C601 526 617 523 627 535C637 523 653 526 653 539C653 551 633 564 627 569Z";

function svg(color) {
  const viewBox = `${center - radius} ${center - radius} ${radius * 2} ${radius * 2}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">\n  <path fill="${color}" fill-rule="evenodd" d="${silhouette}"/>\n  <path fill="${color}" d="${heart}"/>\n</svg>\n`;
}

async function png(svgCode, size) {
  const raster = sharp(Buffer.from(svgCode)).resize(size, size, {
    kernel: "lanczos3",
  });
  if (size > 32) return raster.png().toBuffer();

  // Nos ícones pequenos reforça a cobertura subpíxel, mantendo o mesmo contorno.
  const { data, info } = await raster
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let alpha = 3; alpha < data.length; alpha += info.channels) {
    data[alpha] = Math.round(255 * (data[alpha] / 255) ** 0.76);
  }
  return sharp(data, {
    raw: { width: size, height: size, channels: info.channels },
  })
    .png()
    .toBuffer();
}

async function ico(svgCode) {
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((size) => png(svgCode, size)));
  const directory = Buffer.alloc(6 + sizes.length * 16);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  sizes.forEach((size, i) => {
    const entry = 6 + i * 16;
    directory[entry] = directory[entry + 1] = size;
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(images[i].length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += images[i].length;
  });
  return Buffer.concat([directory, ...images]);
}

await mkdir(output, { recursive: true });
const pinkLogo = svg(pink);
const whiteLogo = svg(white);
const lightTabIcon = svg(deepRose);
await Promise.all([
  writeFile(new URL("logo-pink.svg", output), pinkLogo),
  writeFile(new URL("logo-white.svg", output), whiteLogo),
  writeFile(new URL("logo-black.svg", output), svg(black)),
  writeFile(new URL("tab-icon.svg", output), whiteLogo),
  writeFile(new URL("tab-icon-light.svg", output), lightTabIcon),
  writeFile(new URL("../favicon.ico", output), await ico(lightTabIcon)),
  writeFile(new URL("apple-touch-icon.png", output), await png(pinkLogo, 180)),
]);
