'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { getStored, setStored, removeStored } from '@/lib/safeStorage';

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = getStored('wishlist');
    if (stored) {
      try { setWishlistItems(JSON.parse(stored)); } catch { /* تخزين تالف */ }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return; // لا نكتب فوق المخزّن بالفراغ الأولي قبل الترطيب
    setStored('wishlist', JSON.stringify(wishlistItems));
  }, [wishlistItems, hydrated]);

  const addToWishlist = (product) => {
    setWishlistItems((prev) => {
      if (prev.find((item) => item.id === product.id)) return prev;
      return [...prev, {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0]?.src || product.image || '/placeholder.jpg',
        slug: product.slug,
      }];
    });
  };

  const removeFromWishlist = (productId) => {
    setWishlistItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some((item) => item.id === productId);
  };

  const clearWishlist = () => {
    setWishlistItems([]);
    removeStored('wishlist');
  };

  return (
    <WishlistContext.Provider value={{ wishlistItems, addToWishlist, removeFromWishlist, isInWishlist, clearWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);