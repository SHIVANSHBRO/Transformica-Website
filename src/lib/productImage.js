// Prepares a product picture for the shop: checks that the file really is a
// photo (whatever its name says), shrinks it, and re-encodes it as WebP. The
// new file holds only the picture: no location, camera details or anything
// else that was tucked inside the original.
export const IMAGE_BUCKET_PATH = "/storage/v1/object/public/product-images/";
const MAX_SIDE = 1000;
const MAX_FILE = 15 * 1024 * 1024;

const isPhoto = (b) =>
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || // JPEG
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || // PNG
  (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50); // WebP

export async function prepareImage(file) {
  if (file.size > MAX_FILE) throw new Error("That picture is over 15 MB. Choose a smaller one.");
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!isPhoto(head)) throw new Error("That file isn't a photo. Choose a JPG, PNG or WebP picture.");
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This picture couldn't be opened. It may be damaged: try another one.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type, q) => new Promise((done) => canvas.toBlob(done, type, q));
  // older Safari can't write WebP and hands back a PNG instead
  const blob = await encode("image/webp", 0.86);
  if (!blob) throw new Error("This picture couldn't be converted. Try another one.");
  return { blob, name: `${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "png"}` };
}
