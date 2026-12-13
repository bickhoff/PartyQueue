import { route } from '@/server/http';
import { getStore } from '@/server/store';

export const POST = route({ limit: { name: 'view', perGuest: 60, perIp: 1200 } }, async ({ params }) => {
  const { photos } = getStore();
  if (await photos.get(params.id)) await photos.incrementViews(params.id);
});
