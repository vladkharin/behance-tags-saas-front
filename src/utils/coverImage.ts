const maxBytes = 20 * 1024 * 1024;
type Dimensions = readonly [number, number];

function dimensions(width: number, height: number): Dimensions {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width > 16_000 || height > 16_000 || width * height > 40_000_000) {
    throw new Error("dimensions");
  }
  return [width, height];
}

function check(valid: boolean): asserts valid {
  if (!valid) throw new Error("decode");
}

function fourCC(view: DataView, at: number) {
  return String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
}

// Walk segment boundaries rather than scanning EXIF thumbnails for frame markers.
// A browser can otherwise return a partial image from a truncated JPEG.
function jpeg(view: DataView): Dimensions {
  const bytes = new Uint8Array(view.buffer);
  let size: Dimensions | undefined;
  let scan = false;
  let hasData = false;
  let at = 2;
  while (at < bytes.length) {
    if (scan) {
      const next = bytes.indexOf(0xff, at);
      check(next !== -1);
      if (next > at) hasData = true;
      at = next;
    }
    check(bytes[at] === 0xff);
    while (bytes[at] === 0xff) at++;
    const marker = bytes[at++];
    // Stuffed FF and restart markers are part of the compressed scan.
    if (scan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    scan = false;
    if (marker === 0xd9) {
      check(!!size && hasData);
      return size;
    }
    check(marker >= 0xc0 && !(marker >= 0xd0 && marker <= 0xd8) && at + 2 <= bytes.length);
    const length = view.getUint16(at);
    check(length >= 2 && at + length <= bytes.length);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      check(!size && length >= 8);
      size = dimensions(view.getUint16(at + 5), view.getUint16(at + 3));
      check(length === 8 + 3 * bytes[at + 7]);
    } else if (marker === 0xda) {
      check(!!size && length >= 8 && length === 6 + 2 * bytes[at + 2]);
      scan = true;
    }
    at += length;
  }
  throw new Error("decode");
}

// Native decoders may accept a PNG with damaged chunks. Check each checksum
// over the type and payload, without inflating the pixel data.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});

function png(view: DataView): Dimensions {
  const bytes = new Uint8Array(view.buffer);
  let at = 8;
  let size: Dimensions | undefined;
  let hasData = false;
  while (at + 12 <= view.byteLength) {
    const length = view.getUint32(at);
    const chunk = fourCC(view, at + 4);
    check(at + 12 + length <= view.byteLength);
    if (chunk === "acTL" || chunk === "fcTL" || chunk === "fdAT") throw new Error("animated");
    if (chunk === "IHDR") {
      check(at === 8 && length === 13);
      size = dimensions(view.getUint32(at + 8), view.getUint32(at + 12));
    } else {
      check(!!size);
      if (chunk === "IDAT" && length) hasData = true;
    }
    let crc = 0xffffffff;
    for (let i = at + 4; i < at + 8 + length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    check((~crc >>> 0) === view.getUint32(at + 8 + length));
    if (chunk === "IEND") {
      check(!!size && length === 0 && hasData && at + 12 === view.byteLength);
      return size;
    }
    at += 12 + length;
  }
  throw new Error("decode");
}

function webp(view: DataView): Dimensions {
  check(view.getUint32(4, true) + 8 === view.byteLength);
  let canvas: Dimensions | undefined;
  let frame: Dimensions | undefined;
  let at = 12;
  while (at + 8 <= view.byteLength) {
    const chunk = fourCC(view, at);
    const length = view.getUint32(at + 4, true);
    const data = at + 8;
    at = data + length + (length % 2);
    check(at <= view.byteLength);
    if (chunk === "ANIM" || chunk === "ANMF") throw new Error("animated");
    if (chunk === "VP8X") {
      check(data === 20 && length === 10);
      if (view.getUint8(data) & 2) throw new Error("animated");
      // Canvas dimensions are two little-endian 24-bit values, both minus one.
      const w = view.getUint16(data + 4, true) + view.getUint8(data + 6) * 65536;
      const h = view.getUint16(data + 7, true) + view.getUint8(data + 9) * 65536;
      canvas = dimensions(w + 1, h + 1);
    } else if (chunk === "VP8L") {
      check(!frame && length >= 5 && view.getUint8(data) === 0x2f);
      const bits = view.getUint32(data + 1, true);
      check((bits >>> 29) === 0);
      frame = dimensions((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
    } else if (chunk === "VP8 ") {
      check(!frame && length >= 10 && !(view.getUint8(data) & 1));
      check((view.getUint32(data + 2) & 0xffffff) === 0x9d012a);
      frame = dimensions(view.getUint16(data + 6, true) & 0x3fff, view.getUint16(data + 8, true) & 0x3fff);
    }
  }
  // An extended WebP declares dimensions twice. Check both before decoding.
  check(at === view.byteLength && !!frame);
  if (canvas) check(canvas[0] === frame[0] && canvas[1] === frame[1]);
  return frame;
}

function inspect(buffer: ArrayBuffer, type: string): Dimensions {
  const view = new DataView(buffer);
  const matches = (mime: string) => !type || type === "application/octet-stream" || type === mime;
  if (view.byteLength >= 2 && view.getUint16(0) === 0xffd8 && (matches("image/jpeg") || type === "image/jpg")) {
    return jpeg(view);
  }
  if (view.byteLength >= 8 && view.getUint32(0) === 0x89504e47 &&
      view.getUint32(4) === 0x0d0a1a0a && matches("image/png")) return png(view);
  if (view.byteLength >= 12 && fourCC(view, 0) === "RIFF" && fourCC(view, 8) === "WEBP" &&
      matches("image/webp")) return webp(view);
  throw new Error("type");
}

/** Decode entirely in-browser. The caller owns the returned bitmap and must close it. */
export async function decodeCover(file: File): Promise<ImageBitmap> {
  if (typeof File === "undefined") throw new Error("browser");
  if (!(file instanceof File)) throw new Error("type");
  if (!file.size || file.size > maxBytes) throw new Error("size");
  if (typeof file.arrayBuffer !== "function" || typeof createImageBitmap !== "function") throw new Error("browser");

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new Error("decode");
  }
  check(buffer.byteLength === file.size);
  const [width, height] = inspect(buffer, file.type);
  let bitmap: ImageBitmap;
  try {
    // Let the browser apply EXIF exactly once, including mirrored orientations.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("decode");
  }
  // A quarter-turn can swap the axes, but cannot change the image's area.
  if ((bitmap.width === width && bitmap.height === height) ||
      (bitmap.width === height && bitmap.height === width)) return bitmap;
  bitmap.close();
  throw new Error("dimensions");
}
