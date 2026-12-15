import { describe, expect, it, vi } from "vitest";
import {
  center, checkCover, coverReportText, coverSize, cropCover, formatSize, measureThumbnail,
  paintCrop, pct, recommendation, thumbnailSize, type CoverMetrics, type CoverReport,
  type Dimensions, type Frame,
} from "../utils/coverAnalysis";

const wide = { width: 1600, height: 900 };
const square = { width: 1264, height: 1264 };
const full = { width: 808, height: 632 };

function report(source: Dimensions = full, frame: Frame = center, metrics: Partial<CoverMetrics> = {}): CoverReport {
  return { source, frame, crop: cropCover(source, frame), metrics: { range: 128, border: 0, alpha: 0, ...metrics } };
}

type RGBA = [number, number, number, number];
const gray = (level: number, opacity = 255): RGBA => [level, level, level, opacity];

function image(pixel: (x: number, y: number) => RGBA, { width, height } = thumbnailSize) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
  }
  return { width, height, data };
}

describe("cover crop", () => {
  it("uses the same aspect ratio at export and thumbnail size, without resizing the source", () => {
    expect(coverSize).toEqual(full);
    expect(thumbnailSize).toEqual({ width: 202, height: 158 });
    expect(cropCover(full, center)).toEqual({
      ...full, left: 0, top: 0, edgeGap: 0.5, fraction: 1, adequate: true,
    });
    expect(cropCover(thumbnailSize, center)).toMatchObject({ ...thumbnailSize, fraction: 1, adequate: false });
  });

  it.each([
    [807, 632, 100, false], [808, 631, 100, false], [808, 632, 100, true], [808, 632, 101, false],
    [1600, 900, 142, true], [1600, 900, 143, false],
    [1616, 1264, 200, true], [1616, 1263, 200, false],
    [2424, 1896, 300, true], [2423, 1896, 300, false],
  ] as const)("checks available pixels at %i × %i, zoom %i%%", (width, height, zoom, adequate) => {
    const crop = cropCover({ width, height }, { ...center, zoom });
    expect(crop.adequate).toBe(adequate);
    if (adequate) {
      expect(crop.width).toBeGreaterThanOrEqual(808 - 1e-8);
      expect(crop.height).toBeGreaterThanOrEqual(632 - 1e-8);
    } else {
      expect(formatSize(crop)).not.toBe("808 × 632");
    }
  });

  it("retains the actual area of a 16:9 image or a square and floors fractional pixel counts", () => {
    const a = cropCover(wide, center);
    expect(a.height).toBe(900);
    expect(a.top).toBe(0);
    expect(a.left).toBeCloseTo(224.6835443, 6);
    expect(a.fraction).toBeCloseTo(0.71914557, 7);
    expect(formatSize(a)).toBe("1150 × 900");
    expect(pct(1 - a.fraction)).toBe(28);
    const b = cropCover(square, center);
    expect(b.width).toBe(1264);
    expect(b.left).toBe(0);
    expect(b.top).toBeCloseTo(137.6633663, 6);
    expect(b.fraction).toBeCloseTo(0.78217822, 7);
    expect(formatSize(b)).toBe("1264 × 988");
    expect(pct(1 - b.fraction)).toBe(22);
  });

  it.each([wide, square, { width: 793, height: 1221 }])(
    "keeps all four selected corners at every integer zoom for $width × $height", source => {
      const { width, height } = source;
      for (let zoom = 100; zoom <= 300; zoom++) {
        const w = Math.min(width, height * 101 / 79) * 100 / zoom;
        const h = Math.min(height, width * 79 / 101) * 100 / zoom;
        for (const x of [0, 100]) for (const y of [0, 100]) {
          const crop = cropCover(source, { x, y, zoom, light: true });
          expect(crop.width).toBeCloseTo(w, 8);
          expect(crop.height).toBeCloseTo(h, 8);
          expect(crop.left).toBeCloseTo(x ? width - w : 0, 8);
          expect(crop.top).toBeCloseTo(y ? height - h : 0, 8);
          expect(crop.edgeGap).toBeCloseTo(0, 10);
          expect(crop.fraction).toBeCloseTo(w * h / (width * height), 10);
        }
      }
    },
  );

  it("centers an interior subject when possible and clamps overshooting controls", () => {
    const source = { width: 1616, height: 1264 };
    expect(cropCover(source, { ...center, zoom: 200, x: 65, y: 30 })).toMatchObject({
      width: 808, height: 632, fraction: 0.25, adequate: true,
      left: expect.closeTo(646.4), top: expect.closeTo(63.2), edgeGap: expect.closeTo(0.5),
    });
    expect(cropCover(source, { x: -1, y: 175, zoom: 500, light: false }))
      .toEqual(cropCover(source, { ...center, x: 0, y: 100, zoom: 300 }));
    expect(cropCover(source, { ...center, zoom: 0 })).toEqual(cropCover(source, center));
  });

  it("rejects empty or non-finite dimensions and controls", () => {
    for (const source of [{ width: 0, height: 1 }, { width: 1, height: -1 }, { width: NaN, height: 2 }]) {
      expect(() => cropCover(source, center)).toThrow("dimensions");
    }
    for (const key of ["x", "y", "zoom"]) {
      expect(() => cropCover(full, { ...center, [key]: Infinity })).toThrow("dimensions");
    }
  });
});

describe("thumbnail pixels", () => {
  it("measures the middle 90% of weighted brightness without treating sparse outliers as contrast", () => {
    const gradient = image(x => gray(x));
    expect(measureThumbnail(gradient, true)).toEqual({ range: 181, border: 0, alpha: 0 });
    const outliers = image(x => gray(x < 8 ? 0 : x >= 194 ? 255 : 90));
    expect(measureThumbnail(outliers, true).range).toBe(0);
    const colors = image(x => x < 101 ? [255, 0, 0, 255] : [0, 0, 255, 255]);
    expect(measureThumbnail(colors, true).range).toBe(36);
  });

  it("composites transparent and partly transparent pixels onto the chosen background", () => {
    const half = image(x => gray(0, x < 101 ? 0 : 255));
    expect(measureThumbnail(half, true)).toMatchObject({ range: 255, alpha: 0.5 });
    expect(measureThumbnail(half, false)).toEqual({ range: 24, alpha: 0.5, border: 0 });
    const partial = image(x => gray(0, x < 101 ? 128 : 255));
    expect(measureThumbnail(partial, true)).toMatchObject({ range: 127, alpha: 0.5 });
    expect(measureThumbnail(partial, false)).toMatchObject({ range: 12, alpha: 0.5 });
    expect(measureThumbnail(image(() => gray(255, 0)), false)).toEqual({ range: 0, alpha: 1, border: 0 });
  });

  it("counts transitions starting at 28 levels only when at least 100 are present", () => {
    const stripe = (step: number, height: number) =>
      image(x => gray(x < 2 ? step : 0), { width: 100, height });
    expect(measureThumbnail(stripe(28, 99), true).border).toBe(0);
    expect(measureThumbnail(stripe(27, 100), true).border).toBe(0);
    expect(measureThumbnail(stripe(28, 100), true).border).toBe(1);
    expect(measureThumbnail(image(x => gray(x < 101 ? 255 : 0)), true).border).toBeCloseTo(14 / 158);
  });

  it("treats a sharp border at the outer 4% band consistently on all sides", () => {
    const edges = [
      image(x => gray(x < 7 ? 255 : 0)), image(x => gray(x >= 195 ? 255 : 0)),
      image((_, y) => gray(y < 7 ? 255 : 0)), image((_, y) => gray(y >= 151 ? 255 : 0)),
    ];
    expect(edges.map(pixels => measureThumbnail(pixels, true).border)).toEqual([1, 1, 1, 1]);
  });

  it("refuses incomplete pixel data", () => {
    expect(() => measureThumbnail({ ...thumbnailSize, data: new Uint8ClampedArray(4) }, true)).toThrow("pixels");
    expect(() => measureThumbnail(image(() => gray(0), { width: 1, height: 30 }), true)).toThrow("pixels");
  });

  it("reads a thumbnail before filling its background and keeps the original dimensions in the report", () => {
    const data = image(() => gray(32, 0));
    const ctx = {
      drawImage: vi.fn(), getImageData: vi.fn(() => data), fillRect: vi.fn(),
      globalCompositeOperation: "source-over", fillStyle: "",
    };
    const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
    const bitmap = { width: 1616, height: 1264 } as ImageBitmap;
    const frame = { ...center, zoom: 200, light: false };
    const checked = checkCover(bitmap, frame, canvas);
    expect(checked.source).toEqual({ width: 1616, height: 1264 });
    expect(checked.crop).toMatchObject({ ...full, left: 404, top: 316, fraction: 0.25 });
    expect(checked.metrics.alpha).toBe(1);
    expect(canvas).toMatchObject(thumbnailSize);
    expect(ctx.drawImage).toHaveBeenCalledWith(bitmap, 404, 316, 808, 632, 0, 0, 202, 158);
    expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, 202, 158);
    expect(ctx.getImageData).toHaveBeenCalledBefore(ctx.fillRect);
    expect(ctx.fillStyle).toBe("#181818");
    expect(ctx.globalCompositeOperation).toBe("source-over");
    expect(paintCrop(canvas, bitmap, checked.crop, coverSize, true)).toBeNull();
    expect(canvas).toMatchObject(full);
    expect(ctx.drawImage).toHaveBeenLastCalledWith(bitmap, 404, 316, 808, 632, 0, 0, 808, 632);
    expect(ctx.getImageData).toHaveBeenCalledTimes(1);
    expect(ctx.fillStyle).toBe("#ffffff");
  });
});

describe("cover recommendations and report", () => {
  it("distinguishes a small original from too much zoom and puts required fixes first", () => {
    const small = report(thumbnailSize, { ...center, x: 0 }, { range: 12, alpha: 1, border: 0.8 });
    const tips = recommendation(small, false, true);
    expect(tips.map(t => t.kind)).toEqual(["required", "review", "review", "review", "info"]);
    expect(tips[0].text).toContain("808 × 632");
    expect(tips[1].text).toContain("точка");
    expect(tips[2].text).toContain("яркост");
    expect(tips[3].text).toContain("границ");
    expect(tips[4].text).toContain("PNG");
    const zoomed = report(wide, { ...center, zoom: 143 });
    expect(recommendation(zoomed, false, false)[0].text).toContain("142%");
    expect(recommendation(zoomed, true, false)[0].text).toContain("142%");
  });

  it("warns only for explicitly selected points less than 8% from an edge, equally on opposite sides", () => {
    for (const axis of ["x", "y"]) {
      for (const value of [0, 7, 8, 92, 93, 100]) {
        const r = report(full, { ...center, [axis]: value });
        const near = value < 8 || value > 92;
        expect(recommendation(r, true, true).some(t => t.kind === "review"), axis + value).toBe(near);
        expect(recommendation(r, true, false).some(t => t.kind === "review")).toBe(false);
      }
    }
  });

  it("keeps brightness, edges and transparency advisory without making unsupported quality claims", () => {
    const pass = report(full, center, { range: 48, border: 0.34 });
    const reviews = report(full, center, { range: 47, border: 0.35, alpha: 0.01 });
    expect(recommendation(pass, true, false).map(t => t.kind)).toEqual(["info"]);
    expect(recommendation(reviews, true, false).map(t => t.kind)).toEqual(["review", "review", "info"]);
    expect(recommendation(reviews, true, false)[2].text).toContain("transparency");
  });

  it.each([false, true])("formats source, crop, origin, zoom, brightness and the official link (English %s)", en => {
    const r = report(wide);
    const text = coverReportText(r, en, false);
    expect(text.split("\n").slice(0, 6)).toEqual(en ? [
      "Cover check · BeRanked", "Source 1600 × 900 px", "Crop 1150 × 900 px · 72%",
      "Top left 224, 0 px", "Zoom 100%", "Thumbnail brightness range 128 / 255",
    ] : [
      "Проверка обложки · BeRanked", "Исходник 1600 × 900 px", "Кадр 1150 × 900 px · 72%",
      "Левый верхний угол 224, 0 px", "Масштаб 100%", "Разброс яркости миниатюры 128 / 255",
    ]);
    expect(text).toContain(en ? "Enough pixels" : "Разрешения хватает");
    expect(text).toContain("28%");
    expect(text.split("\n").at(-1)).toBe("https://help.behance.net/hc/en-us/articles/204483484-Guide-Cover-Image-Project-Title");
  });
});
