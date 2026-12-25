import { create } from 'zustand';

const GUEST_WISHLIST_KEY = 'organith_guest_wishlist';
const CHECKOUT_DRAFT_KEY = 'organith_checkout_draft';
const THEME_KEY = 'organith_theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function applyThemeClass(theme) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

const initialTheme = getInitialTheme();
applyThemeClass(initialTheme);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export const useAppStore = create((set, get) => ({
  theme: initialTheme,
  user: null,
  authLoaded: false,
  cartDrawerOpen: false,
  mobileMenuOpen: false,
  searchOpen: false,
  networkState: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online',
  toast: null,
  guestWishlist: readJson(GUEST_WISHLIST_KEY, []),
  checkoutDraft: readJson(CHECKOUT_DRAFT_KEY, {
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postal_code: '',
    payment_method: 'COD',
    notes: '',
  }),

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyThemeClass(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
    set({ theme: next });
  },
  setUser: (user) => set({ user, authLoaded: true }),
  clearUser: () => set({ user: null, authLoaded: true }),
  setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  setNetworkState: (networkState) => set({ networkState }),

  showToast: (message, type = 'success') => {
    set({ toast: { message, type, id: Date.now() } });
    setTimeout(() => {
      const current = get().toast;
      if (current && Date.now() - current.id >= 3200) {
        set({ toast: null });
      }
    }, 3400);
  },
  dismissToast: () => set({ toast: null }),

  toggleGuestWishlist: (product) => {
    const list = get().guestWishlist;
    const exists = list.some((p) => p.slug === product.slug);
    const next = exists ? list.filter((p) => p.slug !== product.slug) : [product, ...list];
    writeJson(GUEST_WISHLIST_KEY, next);
    set({ guestWishlist: next });
    return !exists;
  },

  updateCheckoutDraft: (patch) => {
    const next = { ...get().checkoutDraft, ...patch };
    writeJson(CHECKOUT_DRAFT_KEY, next);
    set({ checkoutDraft: next });
  },

  clearCheckoutDraft: () => {
    const empty = {
      customer_name: '',
      customer_email: '',
      customer_phone: '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      payment_method: 'COD',
      notes: '',
    };
    writeJson(CHECKOUT_DRAFT_KEY, empty);
    set({ checkoutDraft: empty });
  },
}));
