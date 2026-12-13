import { route } from '@/server/http';
import { vote } from '@/server/services/suggestions';

export const POST = route({ limit: { name: 'vote', perGuest: 30, perIp: 600 } }, ({ params, guestId, role }) =>
  vote(params.id, { key: guestId, isKiosk: role === 'kiosk' }),
);
