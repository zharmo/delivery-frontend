// lib/shrinkPhoto.ts
// Phone photos are often 5–12 MB. Make a photo smaller before sending it: it
// uploads fast on a slow connection and stays under the server's 6 MB.
export async function shrinkPhoto(file: File, max = 1600): Promise<File> {
  if (file.size < 700_000) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // an old browser: send it as it is
  }
}
