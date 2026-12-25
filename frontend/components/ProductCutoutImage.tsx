"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { clearProductBackdrop, productDisplayImage } from "@/lib/product-backdrop";

export default function ProductCutoutImage({ src, ...props }: ImageProps) {
  const [cutout, setCutout] = useState<{ source: ImageProps["src"]; url: string } | null>(null);
  const displaySource = typeof src === "string" ? productDisplayImage(src) : src;
  if (displaySource !== src) return <Image {...props} src={displaySource} />;
  if (cutout?.source === src) return <Image {...props} src={cutout.url} unoptimized />;

  return (
    <Image
      {...props}
      src={src}
      onLoad={(event) => {
        const image = event.currentTarget;
        const scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) return;
        try {
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          if (!clearProductBackdrop(pixels)) return;
          context.putImageData(pixels, 0, 0);
          setCutout({ source: src, url: canvas.toDataURL("image/png") });
        } catch {
          // Keep the source photo when the browser cannot read its pixels.
        }
      }}
    />
  );
}
