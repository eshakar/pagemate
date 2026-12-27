'use client';

import { Button } from '@/components/ui/button';
import { useLogout } from '@/lib/user';

export function LogoutButton() {
  const logout = useLogout();
  return (
    <Button variant="ghost" disabled={logout.isPending} onClick={() => logout.mutate()}>
      {logout.isError ? 'Couldn’t log out. Retry' : 'Log out'}
    </Button>
  );
}
