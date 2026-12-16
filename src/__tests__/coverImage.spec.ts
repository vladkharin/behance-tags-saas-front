import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCover } from "../utils/coverImage";

const maxBytes = 20 * 1024 * 1024;
const base64 = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const code = (value: string) => Array.from(value, c => c.charCodeAt(0));
const png = base64("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");
const lossless = base64("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==");
const lossy = base64("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA");
const be16 = (n: number) => [n >>> 8, n & 255];
const le32 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24];

// One grey JPEG block with a big-endian EXIF orientation. Large SOF dimensions
// exercise preflight only. No test needs to allocate a large pixel surface.
function jpeg(w = 2, h = 1, orientation = 1) {
  const segment = (marker: number, data: number[]) => [255, marker, ...be16(data.length + 2), ...data];
  const huffman = [1, ...Array(16).fill(0)];
  return Uint8Array.from([
    255, 216,
    ...segment(0xe1, [...code("Exif"), 0, 0, 77, 77, 0, 42, 0, 0, 0, 8,
      0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]),
    ...segment(0xdb, [0, ...Array(64).fill(1)]),
    ...segment(0xc0, [8, ...be16(h), ...be16(w), 1, 1, 17, 0]),
    ...segment(0xc4, [0, ...huffman, 16, ...huffman]),
    ...segment(0xda, [1, 1, 0, 0, 63, 0]), 63, 255, 217,
  ]);
}

function chunk(name: string, data: number[]) {
  return [...code(name), ...le32(data.length), ...data, ...(data.length % 2 ? [0] : [])];
}

function webp(...chunks: number[][]) {
  const data = chunks.flat();
  return Uint8Array.from([...code("RIFF"), ...le32(data.length + 4), ...code("WEBP"), ...data]);
}

function canvas(w: number, h: number, flags = 0) {
  return chunk("VP8X", [flags, 0, 0, 0, ...le32(w - 1).slice(0, 3), ...le32(h - 1).slice(0, 3)]);
}

const cover = (data: Uint8Array<ArrayBuffer>, type = "") => new File([data], "test", { type });
const create = vi.fn<typeof createImageBitmap>();
function output(width: number, height: number) {
  const bitmap = { width, height, close: vi.fn() };
  create.mockResolvedValueOnce(bitmap);
  return bitmap;
}

beforeEach(() => {
  create.mockReset();
  vi.stubGlobal("createImageBitmap", create);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("decodeCover", () => {
  it.each([
    ["PNG", png, "image/png"],
    ["VP8", lossy, "image/webp"],
    ["VP8L", lossless, ""],
    ["VP8X", webp(canvas(1, 1), [...lossless.slice(12)]), "application/octet-stream"],
    ["WebP with padded metadata", webp(canvas(1, 1), chunk("ICCP", code("ANIM!")), [...lossy.slice(12)]), ""],
  ] as const)("checks %s by its contents and leaves the returned bitmap open", async (_, data, mime) => {
    const file = cover(data, mime);
    const bitmap = output(1, 1);
    expect(await decodeCover(file)).toBe(bitmap);
    expect(create).toHaveBeenCalledWith(file, { imageOrientation: "from-image" });
    expect(bitmap.close).not.toHaveBeenCalled();
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])("delegates EXIF orientation %i to the browser exactly once", async orientation => {
    const file = cover(jpeg(2, 1, orientation), "image/jpeg");
    const oriented = orientation >= 5 ? output(1, 2) : output(2, 1);
    expect(await decodeCover(file)).toBe(oriented);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(file, { imageOrientation: "from-image" });
  });

  it("accepts exactly 20 MiB and rejects empty and oversized files without reading them", async () => {
    const data = new Uint8Array(maxBytes);
    data.set(lossless);
    data.set(code("JUNK"), lossless.length);
    const view = new DataView(data.buffer);
    view.setUint32(4, maxBytes - 8, true);
    view.setUint32(lossless.length + 4, maxBytes - lossless.length - 8, true);
    const exact = cover(data);
    const bitmap = output(1, 1);
    expect(await decodeCover(exact)).toBe(bitmap);
    for (const file of [new File([], "empty"), new File([exact, "x"], "large")]) {
      const read = vi.spyOn(file, "arrayBuffer");
      await expect(decodeCover(file)).rejects.toThrow(/^size$/);
      expect(read).not.toHaveBeenCalled();
    }
    expect(create).toHaveBeenCalledTimes(1);
  });

  it.each([[16_000, 2_500], [5_000, 8_000], [1, 16_000]])("accepts the %i × %i boundary", async (w, h) => {
    const bitmap = output(w, h);
    expect(await decodeCover(cover(jpeg(w, h)))).toBe(bitmap);
  });

  it("rejects oversized or empty dimensions before invoking the browser in all formats", async () => {
    const widePng = png.slice();
    new DataView(widePng.buffer).setUint32(16, 16_001);
    const tallVP8 = lossy.slice();
    new DataView(tallVP8.buffer).setUint16(28, 16_001, true);
    const largeVP8L = chunk("VP8L", [0x2f, ...le32(7999 | (7999 << 14))]);
    for (const bytes of [
      jpeg(0, 1), jpeg(1, 0), jpeg(16_001, 1), jpeg(5000, 8001), widePng, tallVP8,
      webp(largeVP8L), webp(canvas(1, 1), largeVP8L), webp(canvas(1, 65537), [...lossless.slice(12)]),
    ]) await expect(decodeCover(cover(bytes))).rejects.toThrow(/^dimensions$/);
    expect(create).not.toHaveBeenCalled();
  });

  it("blocks APNG and animated WebP before decoding, including frame chunks without flags", async () => {
    for (const marker of ["acTL", "fcTL", "fdAT"]) {
      const animation = Uint8Array.from([...png.slice(0, 33), 0, 0, 0, 0, ...code(marker), 0, 0, 0, 0, ...png.slice(33)]);
      await expect(decodeCover(cover(animation))).rejects.toThrow(/^animated$/);
    }
    for (const bytes of [webp(canvas(1, 1, 2)), webp(chunk("ANIM", [])), webp(chunk("ANMF", []))]) {
      await expect(decodeCover(cover(bytes))).rejects.toThrow(/^animated$/);
    }
    expect(create).not.toHaveBeenCalled();
  });

  it("does not trust an extension, MIME type or object masquerading as a File", async () => {
    const svg = new File(["<svg></svg>"], "cover.jpg", { type: "image/jpeg" });
    for (const file of [svg, cover(png, "image/jpeg"), cover(jpeg(), "image/gif"),
      cover(Uint8Array.from(code("GIF89a"))), new Blob([png]) as File]) {
      await expect(decodeCover(file)).rejects.toThrow(/^type$/);
    }
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects damaged segment lengths, missing end markers, bad PNG checksums and inconsistent WebP frames", async () => {
    const corrupt = png.slice();
    corrupt[44] ^= 1;
    const badLength = jpeg();
    badLength[4] = 255;
    for (const data of [
      badLength, jpeg().slice(0, -2), png.slice(0, -12), corrupt, lossy.slice(0, -2),
      webp(canvas(2, 1), [...lossy.slice(12)]), webp(chunk("VP8L", [47])),
      webp([...lossy.slice(12)], [...lossless.slice(12)]),
    ]) await expect(decodeCover(cover(data))).rejects.toThrow(/^decode$/);
    expect(create).not.toHaveBeenCalled();
  });

  it("reports missing browser support, read failures and native decoder failures", async () => {
    const file = cover(png);
    vi.spyOn(file, "arrayBuffer").mockRejectedValueOnce(new Error("unreadable"));
    await expect(decodeCover(file)).rejects.toThrow(/^decode$/);
    expect(create).not.toHaveBeenCalled();
    create.mockRejectedValueOnce(new DOMException("invalid stream", "InvalidStateError"));
    await expect(decodeCover(file)).rejects.toThrow(/^decode$/);
    vi.stubGlobal("createImageBitmap", undefined);
    await expect(decodeCover(file)).rejects.toThrow(/^browser$/);
  });

  it("closes a bitmap if its dimensions disagree with the header", async () => {
    const bitmap = output(12, 12);
    await expect(decodeCover(cover(png))).rejects.toThrow(/^dimensions$/);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });
});
