import { describe, expect, it } from 'vitest';
import { outputOptions } from '../src/admin/lib/compressImage.js';

/* Safari (every browser on an iPhone) can't write WebP. Asking it for one
   returned a PNG that the compressor then shrank to ~60% of the asked size to
   hit the size target, so boards put up from a phone looked blurry. */
describe('compressImage: output format per browser', () => {
  it('writes WebP where the browser can', () => {
    expect(outputOptions({ webp: true, transparent: false })).toEqual({ fileType: 'image/webp' });
    expect(outputOptions({ webp: true, transparent: true })).toEqual({ fileType: 'image/webp' });
  });

  it('without WebP, an ordinary photo becomes a JPEG', () => {
    expect(outputOptions({ webp: false, transparent: false })).toEqual({ fileType: 'image/jpeg' });
  });

  it('without WebP, a see-through picture stays a PNG at full size', () => {
    const o = outputOptions({ webp: false, transparent: true });
    expect(o.fileType).toBe('image/png');
    expect(o.alwaysKeepResolution).toBe(true);
    // roomy enough that the size target never forces another pass
    expect(o.maxSizeMB).toBeGreaterThanOrEqual(4);
  });
});
