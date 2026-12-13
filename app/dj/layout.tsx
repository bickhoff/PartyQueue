import { requireAdminPage } from '@/server/auth/pages';

export default async function DjLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage('/dj');
  return children;
}
