import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import ProductCard from '../../components/product/ProductCard';

export default function WishlistPage() {
  const guestWishlist = useAppStore((s) => s.guestWishlist);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Saved Favorites</p>
        <h1 className="font-display text-4xl font-bold text-forest sm:text-5xl">Your Wishlist</h1>
      </div>

      {guestWishlist.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
          <Heart className="mx-auto h-10 w-10 text-forest/40" />
          <h2 className="font-display text-3xl text-forest">No saved items yet</h2>
          <p className="text-sm text-charcoal-muted">Tap the heart icon on any product to keep it here.</p>
          <Link to="/shop" className="btn-primary">Browse Collection</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {guestWishlist.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
