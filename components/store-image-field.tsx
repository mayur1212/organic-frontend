const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const maxImageSize = 2 * 1024 * 1024;

export function isWebPath(value: string) {
  if (/^\/(?![\/\\])/.test(value) && !value.includes("\\")) return true;
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

export async function readImage(form: FormData, field: string, previous: string) {
  const file = form.get(`${field}File`);
  const url = String(form.get(field) ?? "").trim();
  if (file instanceof File && file.size > 0) {
    if (!imageTypes.includes(file.type) || file.size > maxImageSize) {
      throw new Error("Use a JPG, PNG, WebP, AVIF or GIF image up to 2 MB.");
    }
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.readAsDataURL(file);
    });
  }
  if (url && !isWebPath(url)) throw new Error("Use an HTTP(S) image URL or a site path starting with /.");
  if (form.has(`${field}Remove`)) return "";
  return url || (previous.startsWith("data:") ? previous : "");
}

export function ImageField({ name, label, value, allowRemove = true }: { name: string; label: string; value: string; allowRemove?: boolean }) {
  const uploaded = value.startsWith("data:");
  return <fieldset className="website-image-field stack">
    <legend>{label}</legend>
    <label>Image URL<input name={name} defaultValue={uploaded ? "" : value} placeholder="/store/image.jpg or https://…" /></label>
    <label>Upload image<input name={`${name}File`} type="file" accept={imageTypes.join(",")} /></label>
    {uploaded && allowRemove && <label className="inline"><input type="checkbox" name={`${name}Remove`} />Remove uploaded image</label>}
  </fieldset>;
}
