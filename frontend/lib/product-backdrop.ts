const transparentPhotos: Record<string, string> = {
  "/images/watch1.jpg": "/images/cutouts/watch1.webp",
  "/images/watch2.jpg": "/images/cutouts/watch2.webp",
  "/images/perfume.jpg": "/images/cutouts/perfume.webp",
  "/images/glasses.jpg": "/images/cutouts/glasses.webp",
  "/images/keyboard.jpg": "/images/cutouts/keyboard.webp",
  "/images/coat.jpg": "/images/cutouts/coat.webp",
};

export function productDisplayImage(source: string): string {
  return transparentPhotos[source] ?? source;
}

export function clearProductBackdrop(image: ImageData): boolean {
  const { data, width, height } = image;
  const corners = [0, width - 1, width * (height - 1), width * height - 1].map((index) =>
    Array.from(data.subarray(index * 4, index * 4 + 4)),
  );
  const isLightNeutral = ([r, g, b, alpha]: number[]) =>
    alpha >= 245 && Math.min(r, g, b) >= 180 && Math.max(r, g, b) - Math.min(r, g, b) <= 22;
  if (!corners.every(isLightNeutral)) return false;

  const variation = Math.max(...[0, 1, 2].map((channel) => {
    const values = corners.map((pixel) => pixel[channel]);
    return Math.max(...values) - Math.min(...values);
  }));
  const tolerance = variation > 10 ? 15 : 8;
  const brightBackdrop = corners.every(([r, g, b]) => Math.min(r, g, b) >= 245) &&
    corners.reduce((total, [r, g, b]) => total + Math.min(r, g, b), 0) / corners.length >= 250;
  const remove = new Uint8Array(width * height);
  let cleared = 0;
  let foreground = 0;

  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    const left = Array.from(data.subarray(row, row + 4));
    const right = Array.from(data.subarray(row + (width - 1) * 4, row + width * 4));
    const vertical = y / Math.max(1, height - 1);
    const leftColor = isLightNeutral(left) ? left : corners[0].map(
      (value, channel) => value + vertical * (corners[2][channel] - value),
    );
    const rightColor = isLightNeutral(right) ? right : corners[1].map(
      (value, channel) => value + vertical * (corners[3][channel] - value),
    );

    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const offset = index * 4;
      if (data[offset + 3] < 16) continue;
      const horizontal = x / Math.max(1, width - 1);
      const distance = Math.max(
        Math.abs(data[offset] - (leftColor[0] + horizontal * (rightColor[0] - leftColor[0]))),
        Math.abs(data[offset + 1] - (leftColor[1] + horizontal * (rightColor[1] - leftColor[1]))),
        Math.abs(data[offset + 2] - (leftColor[2] + horizontal * (rightColor[2] - leftColor[2]))),
      );
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const nearWhite = brightBackdrop && Math.min(r, g, b) >= 220 && Math.max(r, g, b) - Math.min(r, g, b) <= 12;
      if (distance <= tolerance || nearWhite) {
        remove[index] = 1;
        cleared++;
      } else {
        foreground++;
      }
    }
  }

  if (cleared < width * height * 0.05 || foreground < width * height * 0.04) return false;
  for (let index = 0; index < remove.length; index++) {
    if (remove[index]) data[index * 4 + 3] = 0;
  }
  return true;
}
