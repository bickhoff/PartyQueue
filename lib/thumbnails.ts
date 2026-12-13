/* Previews are generated in the browser, so the server needs no image tooling. */

const MAX_SIZE = 400;

function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIZE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No preview'))), 'image/jpeg', 0.7),
  );
}

async function imageThumbnail(url: string): Promise<Blob> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return toJpeg(image, image.width, image.height);
}

function videoThumbnail(url: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    // Corrupt files may never fire an event.
    const timeout = setTimeout(() => reject(new Error('Preview timed out')), 8000);
    const fail = () => {
      clearTimeout(timeout);
      reject(new Error('No preview'));
    };
    // Skip the first frame, which is often black.
    video.onloadeddata = () => (video.currentTime = Math.min(0.5, video.duration / 2));
    video.onseeked = () => {
      clearTimeout(timeout);
      toJpeg(video, video.videoWidth, video.videoHeight).then(resolve, fail);
    };
    video.onerror = fail;
    video.src = url;
  });
}

/** Returns null if the browser cannot read the file. */
export async function createThumbnail(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    return await (file.type.startsWith('video/') ? videoThumbnail(url) : imageThumbnail(url));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
