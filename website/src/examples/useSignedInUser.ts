import { useEffect, useState } from 'react';
import { readUser } from '@eavfw/core';
import type { EavUser } from '@eavfw/core';

/** Undefined until the server has answered, and null when nobody is signed in. */
export function useSignedInUser(): EavUser | null | undefined {
  const [user, setUser] = useState<EavUser | null>();
  useEffect(() => {
    fetch('/.auth/me', { credentials: 'include' })
      .then(async (response) => (response.ok ? readUser(await response.json()) : null))
      .catch(() => null)
      .then(setUser);
  }, []);
  return user;
}
