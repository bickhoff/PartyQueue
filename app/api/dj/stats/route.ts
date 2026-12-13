import { route } from '@/server/http';
import { getStats } from '@/server/services/stats';

export const GET = route({ admin: true }, () => getStats());
