import { createContext, useCallback, useContext, useState } from "react";

// Only a successful sign-in or /auth/me can establish an account owner.
// A remembered userId is only a hint for discarding old state sooner.
type Owner = "guest" | `account:${string}` | null;
type Scope = { owner: Owner; epoch: number; suspended: boolean };
const guest: Scope = { owner:"guest", epoch:0, suspended:false };
export const CaseOwner = createContext<Scope>(guest);

export function useCaseOwner(hasToken: boolean) {
  const [scope, setScope] = useState<Scope>(() => hasToken ? { ...guest, owner:null } : guest);
  const confirm = useCallback((id: string, localLogin = false) => {
    const owner: Owner = `account:${id}`;
    setScope(old => {
      // Only a deliberate sign-in in this tab can continue an anonymous
      // comparison. Sending it to monitoring still requires a separate click.
      const keep = old.owner === owner || old.owner === null || (localLogin && old.owner === "guest");
      return { owner, epoch:old.epoch + (keep ? 0 : 1), suspended:false };
    });
  }, []);
  const signedOut = useCallback(() => {
    setScope(old => old.owner === "guest" ? old : { ...guest, epoch:old.epoch + 1 });
  }, []);
  const recheck = useCallback((cachedId: string | null) => {
    setScope(old => old.owner !== null && old.owner === `account:${cachedId}`
      ? { ...old, suspended:true }
      : { owner:null, epoch:old.epoch + 1, suspended:false });
  }, []);
  const unverified = useCallback(() => {
    // Don't permanently block public tools on a failed profile refresh.
    setScope(old => old.suspended ? { owner:null, epoch:old.epoch + 1, suspended:false } : old);
  }, []);
  return { scope, confirm, signedOut, recheck, unverified };
}

export function useTabDraft<T>(
  read: (owner: string) => T | null,
  write: (value: T | null, owner: string) => boolean,
) {
  const { owner, suspended } = useContext(CaseOwner);
  const load = () => ({ owner, value: owner ? read(owner) : null });
  const [item, setItem] = useState(load);
  if (item.owner !== owner) setItem(load());
  return [
    item.owner === owner ? item.value : null,
    (value: T | null) => setItem({ owner, value }),
    (value: T | null) => !!owner && !suspended && write(value, owner),
  ] as const;
}
