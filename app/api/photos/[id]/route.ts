import { route } from '@/server/http';
import { deletePhoto } from '@/server/services/photos';

export const DELETE = route({ admin: true }, async ({ params }) => {
  await deletePhoto(params.id);
});
