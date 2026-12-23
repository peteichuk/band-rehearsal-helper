import { useSyncExternalStore } from 'react';
import { getWishlistSnapshot, subscribeWishlist, toggleWishlist } from '@/lib/localWishlist';

/** The songs the user keeps with the heart, for the open sheet. */
export function useLocalWishlist() {
  const wishlist = useSyncExternalStore(subscribeWishlist, getWishlistSnapshot);

  return {
    wishlist,
    isWishlisted: (name: string) => wishlist.has(name),
    toggleWishlist,
  };
}
