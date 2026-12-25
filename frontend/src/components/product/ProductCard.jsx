import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../../utils/format';
import { useCart } from '../../hooks/useCart';
import { useAppStore } from '../../store/useAppStore';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const guestWishlist = useAppStore((s) => s.guestWishlist);
  const toggleGuestWishlist = useAppStore((s) => s.toggleGuestWishlist);
  const showToast = useAppStore((s) => s.showToast);

  const variant = product.default_variant || product.variants?.[0];
  const isWishlisted = guestWishlist.some((p) => p.slug === product.slug);
  const discount = variant?.discount_percent || 0;

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleGuestWishlist(product);
    showToast(added ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variant?.id) return;
    addItem.mutate({ variant_id: variant.id, quantity: 1 });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35 }}
      className="glass-card group flex flex-col rounded-3xl p-3"
    >
      <Link
        to={`/product/${product.slug}`}
        className="glass-sheen relative block aspect-square overflow-hidden rounded-2xl bg-ivory-warm"
      >
        <img
          src={product.primary_image || '/images/prod-ghee.png'}
          alt={product.name}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discount > 0 && (
            <span className="rounded-full bg-forest px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-champagne-light shadow-sm">
              {discount}% OFF
            </span>
          )}
          {product.is_best_seller && (
            <span className="rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-forest backdrop-blur-md">
              Best Seller
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-forest shadow-sm backdrop-blur-md transition hover:bg-white hover:scale-105"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-forest text-forest' : ''}`} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col justify-between px-1.5 pb-1.5 pt-4">
        <div>
          <div className="flex items-center justify-between text-[11px] text-charcoal-soft">
            <span className="uppercase tracking-wider">{product.primary_category?.name}</span>
            {product.review_count > 0 && (
              <span className="flex items-center gap-0.5 text-champagne-dark font-semibold">
                <Star className="h-3 w-3 fill-champagne text-champagne" />
                {Number(product.average_rating).toFixed(1)}
              </span>
            )}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1.5 block font-display text-xl font-semibold leading-snug text-forest hover:text-forest-500 transition line-clamp-2"
          >
            {product.name}
          </Link>
          {variant && (
            <p className="mt-1 text-xs text-charcoal-muted">
              Pack: {variant.name}
              {product.variants?.length > 1 ? ` • +${product.variants.length - 1} more` : ''}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-forest/5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold text-forest tabular-nums">
              {formatINR(variant?.sale_price)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-charcoal-soft line-through tabular-nums">
                {formatINR(variant?.regular_price)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!variant?.in_stock || addItem.isPending}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-xs font-semibold text-ivory transition hover:bg-forest-600 disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{variant?.in_stock ? 'Add' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
