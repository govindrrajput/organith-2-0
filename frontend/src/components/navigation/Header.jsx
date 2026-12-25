import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Heart,
  Leaf,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useCart } from '../../hooks/useCart';

const NAV_LINKS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Kitchen Essentials', to: '/categories/kitchen-essentials' },
  { label: 'Natural Wellness', to: '/categories/natural-wellness' },
  { label: 'Blue Tea', to: '/categories/beverages-health-tonics' },
  { label: 'Ritual & Pooja', to: '/categories/ritual-pooja-items' },
  { label: 'Offers', to: '/offers' },
];

export default function Header() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const mobileMenuOpen = useAppStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useAppStore((s) => s.setMobileMenuOpen);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);
  const searchOpen = useAppStore((s) => s.searchOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const guestWishlist = useAppStore((s) => s.guestWishlist);
  const { cart } = useCart();

  const isStaff = user && ['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'ORDER_MANAGER'].includes(user.role_code);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement Bar */}
      <div className="bg-forest text-ivory text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide">
        <span>Free shipping across India on orders ₹499+</span>
        <span className="mx-2 text-champagne">•</span>
        <span>Use code <strong className="text-champagne-light">PURE10</strong> for 10% off</span>
      </div>

      {/* Main Sticky Glass Navbar */}
      <nav className="glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-full p-2 text-forest hover:bg-forest/5 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex items-center group" aria-label="Organith Home">
              <img
                src={theme === 'dark' ? '/images/organith-logo-dark.png' : '/images/organith-logo.png'}
                alt="Organith"
                className="h-10 sm:h-11 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>
          </div>

          {/* Desktop Centered Floating Glass Pill Navigation */}
          <div className="hidden lg:flex items-center gap-1 rounded-full border border-white/60 bg-white/45 p-1.5 shadow-glass backdrop-blur-2xl dark:border-white/15 dark:bg-white/10">
            {NAV_LINKS.slice(0, 4).map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-full px-4 py-1.5 text-[13px] font-medium text-charcoal/85 transition hover:bg-white/60 hover:text-forest dark:text-ivory/85 dark:hover:bg-white/10"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/shop"
              className="rounded-full bg-[#F4DA3B] px-5 py-1.5 text-[13px] font-semibold text-[#111E17] shadow-sm transition hover:bg-[#fae45c] hover:scale-[1.02]"
            >
              Explore
            </Link>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-full p-2.5 text-forest transition hover:bg-forest/5"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-champagne-light" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-full p-2.5 text-forest transition hover:bg-forest/5"
              aria-label="Search products"
            >
              <Search className="h-4.5 w-4.5" />
            </button>

            <Link
              to="/wishlist"
              className="relative rounded-full p-2.5 text-forest transition hover:bg-forest/5"
              aria-label="Wishlist"
            >
              <Heart className="h-4.5 w-4.5" />
              {guestWishlist.length > 0 && !user && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-champagne" />
              )}
            </Link>

            {isStaff && (
              <Link
                to="/admin"
                className="hidden sm:flex rounded-full p-2.5 text-forest transition hover:bg-forest/5"
                aria-label="Admin Dashboard"
                title="Admin Dashboard"
              >
                <LayoutDashboard className="h-4.5 w-4.5" />
              </Link>
            )}

            <Link
              to={user ? '/account' : '/auth/login'}
              className="rounded-full p-2.5 text-forest transition hover:bg-forest/5"
              aria-label="Account"
            >
              <User className="h-4.5 w-4.5" />
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative flex items-center gap-2 rounded-full bg-forest px-3.5 py-2 text-xs font-semibold text-ivory transition hover:bg-forest-600"
              aria-label="Open cart"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">{cart.item_count || 0}</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-forest/10 bg-ivory/95 backdrop-blur-xl"
            >
              <form onSubmit={handleSearch} className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
                <Search className="h-4 w-4 text-charcoal-soft shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Bilona ghee, desi gud, blue tea, hawan samagri..."
                  className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-soft focus:outline-none"
                />
                <button type="submit" className="btn-primary py-1.5 px-4 text-xs">
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full p-1.5 text-charcoal-soft hover:bg-forest/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] bg-ivory/95 p-6 shadow-glass-lg backdrop-blur-2xl lg:hidden"
            >
              <div className="flex items-center justify-between pb-6 border-b border-forest/10">
                <img
                  src={theme === 'dark' ? '/images/organith-logo-dark.png' : '/images/organith-logo.png'}
                  alt="Organith"
                  className="h-10 w-auto object-contain"
                />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full p-2 text-forest hover:bg-forest/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-medium text-charcoal hover:bg-forest/5 hover:text-forest"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-charcoal hover:bg-forest/5"
                >
                  About Us
                </Link>
                <Link
                  to="/delivery"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-charcoal hover:bg-forest/5"
                >
                  Delivery Info
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-charcoal hover:bg-forest/5"
                >
                  Contact
                </Link>
                {isStaff && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-4 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-ivory text-center"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
