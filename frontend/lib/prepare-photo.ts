export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_PHOTO_EDGE = 1280;

export async function preparePhoto(photo: File, format: "image/jpeg" | "image/webp" = "image/jpeg"): Promise<File> {
  const source = URL.createObjectURL(photo);
  try {
    const image = new window.Image();
    image.src = source;
    try {
      await image.decode();
    } catch {
      throw new Error("Votre navigateur ne peut pas lire cette photo. Exportez-la en JPG, PNG ou WebP, puis réessayez.");
    }

    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: format === "image/webp" });
    if (!context) throw new Error("Impossible de préparer la photo dans ce navigateur.");
    if (format === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const encoded = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, 0.85));
    if (!encoded || encoded.size > MAX_PHOTO_BYTES) {
      throw new Error("Impossible de compresser cette photo. Essayez une autre image.");
    }
    const extension = encoded.type === "image/webp" ? "webp" : encoded.type === "image/png" ? "png" : "jpg";
    const name = photo.name.replace(/\.[^.]+$/, "");
    return new File([encoded], `${name}.${extension}`, { type: encoded.type });
  } finally {
    URL.revokeObjectURL(source);
  }
}
