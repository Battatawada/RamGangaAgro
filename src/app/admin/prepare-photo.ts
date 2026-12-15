// Leave enough room in the server action request for the multipart envelope.
export async function preparePhoto(file: File): Promise<File> {
  if (file.size <= 900000) return file;
  if (file.size > 25000000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Unsupported image");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.78, 0.6, 0.4]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= 900000)
        return new File([blob], "farm.jpg", { type: blob.type });
    }
    throw new Error("Image too large");
  } finally {
    bitmap.close();
  }
}
