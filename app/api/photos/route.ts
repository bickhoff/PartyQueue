import { HttpError } from '@/server/errors';
import { route } from '@/server/http';
import { guestName } from '@/server/schemas';
import { listPhotos, MAX_VIDEO_BYTES, uploadPhoto } from '@/server/services/photos';

/** Room for the file, its thumbnail and the form encoding. */
const MAX_BODY_BYTES = MAX_VIDEO_BYTES + 2 * 1024 * 1024;

export const GET = route({}, async () => ({ photos: await listPhotos() }));

export const POST = route({ limit: { name: 'upload', perGuest: 20, perIp: 120 } }, async ({ request }) => {
  const length = Number(request.headers.get('content-length'));
  if (!length || length > MAX_BODY_BYTES) throw new HttpError(413, 'Die Datei ist zu groß');

  const form = await request.formData();
  const file = form.get('file');
  const thumbnail = form.get('thumbnail');
  if (!(file instanceof File)) throw new HttpError(400, 'Es wurde keine Datei gesendet');

  return uploadPhoto(file, thumbnail instanceof File ? thumbnail : null, guestName.parse(form.get('uploadedBy')));
});
