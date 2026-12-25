import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const directory = new URL("../../public/brand/", import.meta.url);

const pathsOf = (svg: string) =>
  [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"\s*\/>/g)].map(
    (match) => match[1],
  );

describe("variantes da marca", () => {
  it("preserva o contorno da boneca e o coração em todos os símbolos vetoriais", async () => {
    const [pink, white, black, favicon, lightFavicon] = await Promise.all(
      [
        "logo-pink.svg",
        "logo-white.svg",
        "logo-black.svg",
        "tab-icon.svg",
        "tab-icon-light.svg",
      ].map((file) => readFile(new URL(file, directory), "utf8")),
    );

    expect(pathsOf(pink)).toHaveLength(2);
    expect(white).toBe(pink.replaceAll('fill="#f09fd1"', 'fill="#ffffff"'));
    expect(black).toBe(pink.replaceAll('fill="#f09fd1"', 'fill="#000000"'));
    expect(favicon).toBe(white);
    expect(lightFavicon).toBe(
      pink.replaceAll('fill="#f09fd1"', 'fill="#824260"'),
    );
    expect(pink).not.toMatch(/<(?:rect|circle|image|use)\b/);
  });

  it("preserva o contorno de referência fora do coração", async () => {
    const original = await readFile(
      new URL("../../references/miranas-logo.png", import.meta.url),
    );
    const pink = await readFile(new URL("logo-pink.svg", directory), "utf8");
    const [silhouette] = pathsOf(pink);
    const { width, height } = await sharp(original).metadata();
    const [baseline, traced] = await Promise.all([
      sharp(original).extractChannel(1).raw().toBuffer(),
      sharp(
        Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill-rule="evenodd" d="${silhouette}"/></svg>`,
        ),
      )
        .extractChannel(3)
        .raw()
        .toBuffer(),
    ]);

    let differentPixels = 0;
    let silhouettePixels = 0;
    for (let i = 0; i < baseline.length; i++) {
      const originalStroke = baseline[i] > 211.5;
      const tracedStroke = traced[i] >= 128;
      differentPixels += Number(originalStroke !== tracedStroke);
      silhouettePixels += Number(originalStroke || tracedStroke);
    }

    expect(differentPixels / silhouettePixels).toBeLessThan(0.012);
  });

  it("exporta os três tamanhos de favicon e o ícone Apple com transparência real", async () => {
    const ico = await readFile(new URL("../favicon.ico", directory));
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(3);

    const files = [16, 32, 48].map((size, index) => {
      const entry = 6 + index * 16;
      expect(ico[entry]).toBe(size);
      expect(ico[entry + 1]).toBe(size);
      const offset = ico.readUInt32LE(entry + 12);
      const length = ico.readUInt32LE(entry + 8);
      return { size, buffer: ico.subarray(offset, offset + length) };
    });
    files.push({
      size: 180,
      buffer: await readFile(new URL("apple-touch-icon.png", directory)),
    });

    for (const { size, buffer } of files) {
      const image = sharp(buffer);
      const { width, height, hasAlpha } = await image.metadata();
      expect([width, height, hasAlpha]).toEqual([size, size, true]);
      const alpha = await image.extractChannel(3).raw().toBuffer();
      expect(alpha[0]).toBe(0);
      expect(alpha[size - 1]).toBe(0);
      expect(alpha[size * (size - 1)]).toBe(0);
      expect(alpha.at(-1)).toBe(0);
      expect(alpha.some((value) => value > 128)).toBe(true);
    }
  });
});
