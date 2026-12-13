import { requireAdminPage } from '@/server/auth/pages';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage('/admin');
  return children;
}
