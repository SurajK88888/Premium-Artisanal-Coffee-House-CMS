import { useEffect, useRef, useState } from 'react';
import { AccountRole, CustomerUser, Order } from '../types';

export const CHECKOUT_GUEST_REGISTERED_EVENT = 'aroma_checkout_guest_registered';
export const POST_REGISTRATION_SYNC_EVENT = 'post-registration-sync';

export interface CheckoutGuestRegisteredDetail {
  customer: CustomerUser | null;
  sourceOrder: Order | null;
}

export interface PostRegistrationSyncDetail {
  userId: string;
  email: string;
  name?: string;
  sourceOrderId?: string;
}

export function emitCheckoutGuestRegistered(detail: CheckoutGuestRegisteredDetail): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<CheckoutGuestRegisteredDetail>(CHECKOUT_GUEST_REGISTERED_EVENT, {
        detail,
      })
    );
  }
}

export function emitPostRegistrationSync(detail: PostRegistrationSyncDetail): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<PostRegistrationSyncDetail>(POST_REGISTRATION_SYNC_EVENT, {
        detail,
      })
    );
  }
}

interface UseCheckoutAccountSyncOptions {
  orderedAsGuest: boolean;
  guestAccountCreated: boolean;
  completedOrder: Order | null;
  currentCustomer: CustomerUser | null;
  userRole: AccountRole;
  syncCustomerAccount: (options?: {
    sourceOrder?: Order | null;
    email?: string;
  }) => Promise<CustomerUser | null>;
}

/**
 * State listener hook that watches guest-to-member registration during checkout
 * and automatically triggers a full account + session + Supabase sync so the user
 * session immediately reflects the new 'Member' role.
 */
export function useCheckoutAccountSync({
  orderedAsGuest,
  guestAccountCreated,
  completedOrder,
  currentCustomer,
  userRole,
  syncCustomerAccount,
}: UseCheckoutAccountSyncOptions) {
  const [isSyncingAccount, setIsSyncingAccount] = useState(false);
  const [isAccountSynced, setIsAccountSynced] = useState(false);
  const syncedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!orderedAsGuest || !guestAccountCreated || !completedOrder) {
      syncedKeyRef.current = null;
      setIsAccountSynced(false);
      setIsSyncingAccount(false);
      return;
    }

    const customerKey = currentCustomer?.id || currentCustomer?.email || completedOrder.customerEmail;
    const syncKey = `${completedOrder.id}:${customerKey}`;

    if (syncedKeyRef.current === syncKey) {
      return;
    }
    syncedKeyRef.current = syncKey;

    let cancelled = false;
    setIsSyncingAccount(true);

    emitCheckoutGuestRegistered({
      customer: currentCustomer,
      sourceOrder: completedOrder,
    });

    syncCustomerAccount({
      sourceOrder: completedOrder,
      email: currentCustomer?.email || completedOrder.customerEmail,
    })
      .then((syncedUser) => {
        if (!cancelled && syncedUser) {
          setIsAccountSynced(true);
        }
      })
      .catch((err) => {
        console.warn('Checkout account sync hook warning:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsSyncingAccount(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderedAsGuest, guestAccountCreated, completedOrder, currentCustomer, syncCustomerAccount]);

  return {
    isSyncingAccount,
    isAccountSynced: isAccountSynced || (guestAccountCreated && userRole === 'Member'),
    userRole,
  };
}
