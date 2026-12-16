import imageCompression from 'browser-image-compression';

/* Shrinks a picked photo before it's uploaded.

   WebP is the format we want (small, keeps see-through backgrounds), but
   Safari — and so every browser on an iPhone or iPad — can't write WebP: asked
   for one, its canvas quietly hands back a PNG. A PNG ignores the quality
   setting, so the compressor's only way to reach the size target was to keep
   shrinking the picture (to ~60% of the asked size), which made photos put up
   from a phone look blurry. So where WebP can't be written we pick a format
   the browser can:

     • JPEG for an ordinary photo — small, and the size target works.
     • PNG for a picture with a see-through background (a cut-out board), at
       full size. The file is bigger than a WebP would be, but it stays sharp. */

let webpSupport;
export function canEncodeWebp() {
  if (webpSupport === undefined) {
    try {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      webpSupport = c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch {
      webpSupport = false;
    }
  }
  return webpSupport;
}

/** True when the picture has see-through pixels. Says yes when it can't tell,
    so a cut-out never loses its background to a JPEG. */
export async function hasTransparency(file) {
  if (file.type === 'image/jpeg') return false;
  let url = '';
  try {
    url = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const n = 64;
    const c = document.createElement('canvas');
    c.width = n;
    c.height = n;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, n, n);
    const { data } = ctx.getImageData(0, 0, n, n);
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    return false;
  } catch {
    return true;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

/** The compressor settings for this browser and picture. */
export function outputOptions({ webp, transparent }) {
  if (webp) return { fileType: 'image/webp' };
  if (!transparent) return { fileType: 'image/jpeg' };
  // a PNG can't trade quality for size, so don't chase the size target by
  // shrinking the picture: resize once to the preset's dimensions and stop
  return { fileType: 'image/png', alwaysKeepResolution: true, maxSizeMB: 4, maxIteration: 2 };
}

/** Resize + compress `file` for a preset ({ maxWidthOrHeight, maxSizeMB }). */
export async function compressImage(file, preset) {
  const webp = canEncodeWebp();
  const transparent = webp ? false : await hasTransparency(file);
  return imageCompression(file, {
    ...preset,
    useWebWorker: true,
    initialQuality: 0.82,
    ...outputOptions({ webp, transparent }),
  });
}
