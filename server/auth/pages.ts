import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { readSessionToken, SESSION_COOKIE } from './session';

/** Sends visitors without a host session to the login page. */
export async function requireAdminPage(path: string): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (readSessionToken(token) !== 'admin') redirect(`/login?next=${encodeURIComponent(path)}`);
}
