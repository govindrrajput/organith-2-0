import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { api, extractErrorMessage } from '../../api/client';
import { useCart } from '../../hooks/useCart';
import { useAppStore } from '../../store/useAppStore';
import { formatINR } from '../../utils/format';
import { ProductDetailSkeleton } from '../../components/common/Skeletons';
import ProductCard from '../../components/product/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addItem } = useCart();
  const user = useAppStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);
  const guestWishlist = useAppStore((s) => s.guestWishlist);
  const toggleGuestWishlist = useAppStore((s) => s.toggleGuestWishlist);

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [openFaq, setOpenFaq] = useState(0);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });

  const { data: product, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: async ({ signal }) => (await api.get(`/products/${slug}/`, { signal })).data,
    staleTime: 60_000,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: async ({ signal }) => (await api.get(`/products/${slug}/reviews/`, { signal })).data,
    enabled: Boolean(product),
  });

  useEffect(() => {
    if (product?.variants?.length) {
      const def = product.variants.find((v) => v.is_default) || product.variants[0];
      setSelectedVariantId(def.id);
      setQuantity(1);
      setActiveImageIdx(0);
    }
  }, [product?.slug]);

  const submitReview = useMutation({
    mutationFn: async () => (await api.post(`/products/${slug}/reviews/`, reviewForm)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
      setReviewForm({ rating: 5, title: '', body: '' });
      showToast('Thank you for your review!');
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Please sign in to submit a review'), 'error'),
  });

  if (isLoading) return <ProductDetailSkeleton />;

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-12">
          <h1 className="font-display text-4xl font-bold text-forest">Unable to load product</h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            The product may be unavailable or your connection may be interrupted.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => refetch()} className="btn-primary">
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
            <Link to="/shop" className="btn-secondary">Back to Shop</Link>
          </div>
        </div>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const images = product.images?.length ? product.images : [{ url: '/images/prod-ghee.svg', alt_text: product.name }];
  const activeImage = images[activeImageIdx] || images[0];
  const isWishlisted = guestWishlist.some((p) => p.slug === product.slug);

  const handleBuyNow = async () => {
    if (!activeVariant?.in_stock) return;
    try {
      await addItem.mutateAsync({ variant_id: activeVariant.id, quantity });
      navigate('/checkout');
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-charcoal-soft">
        <Link to="/" className="hover:text-forest">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-forest">Shop</Link>
        <span>/</span>
        <Link to={`/categories/${product.primary_category?.slug}`} className="hover:text-forest">
          {product.primary_category?.name}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-forest">{product.name}</span>
        {isFetching && <span className="ml-auto text-[11px] text-champagne-dark">Refreshing...</span>}
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="group relative overflow-hidden rounded-[2rem] border border-white/80 bg-ivory-warm shadow-glass">
            <AnimatePresence mode="wait">
              <motion.img
                key={activeImage.url}
                src={activeImage.url}
                alt={activeImage.alt_text || product.name}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.25 }}
                className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105 cursor-zoom-in"
                onClick={() => setLightboxOpen(true)}
              />
            </AnimatePresence>
            {activeVariant?.discount_percent > 0 && (
              <span className="absolute left-5 top-5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-semibold text-champagne-light shadow-md">
                Save {activeVariant.discount_percent}%
              </span>
            )}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-forest backdrop-blur-md shadow-sm hover:bg-white transition"
              aria-label="Fullscreen image viewer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, i) => (
                <button
                  key={img.url + i}
                  onClick={() => setActiveImageIdx(i)}
                  className={`overflow-hidden rounded-2xl border-2 transition ${
                    i === activeImageIdx ? 'border-forest shadow-sm' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.alt_text} className="aspect-square w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="badge-champagne">{product.primary_category?.name}</span>
              {product.review_count > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold text-forest">
                  <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
                  {Number(product.average_rating).toFixed(1)} ({product.review_count})
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-forest sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
              {product.short_description}
            </p>
          </div>

          {/* Dynamic Price Block */}
          {activeVariant && (
            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-bold text-forest tabular-nums">
                  {formatINR(activeVariant.sale_price)}
                </span>
                {activeVariant.discount_percent > 0 && (
                  <>
                    <span className="text-lg text-charcoal-soft line-through tabular-nums">
                      {formatINR(activeVariant.regular_price)}
                    </span>
                    <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-semibold text-forest">
                      You save {formatINR(activeVariant.discount_amount)}
                    </span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">
                <span>SKU: <strong className="text-charcoal">{activeVariant.sku}</strong></span>
                <span className={`font-semibold ${activeVariant.in_stock ? 'text-forest' : 'text-red-600'}`}>
                  {activeVariant.in_stock
                    ? activeVariant.is_low_stock
                      ? `Only ${activeVariant.available_quantity} left`
                      : 'In Stock'
                    : 'Out of Stock'}
                </span>
              </div>
            </div>
          )}

          {/* Variant Selector */}
          {product.variants?.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                Select Pack Size
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                      }}
                      className={`rounded-full px-5 py-2.5 text-sm font-semibold transition border ${
                        selected
                          ? 'bg-forest text-ivory border-forest shadow-sm'
                          : 'bg-white/75 text-forest border-forest/15 hover:border-forest/40'
                      } ${!v.in_stock ? 'opacity-50 line-through' : ''}`}
                    >
                      {v.name} — {formatINR(v.sale_price)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center rounded-full border border-forest/20 bg-white/80">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-forest hover:bg-forest/5 rounded-l-full"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(activeVariant?.available_quantity || 10, q + 1))
                }
                className="p-3 text-forest hover:bg-forest/5 rounded-r-full"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVariant?.in_stock || addItem.isPending}
              onClick={() => addItem.mutate({ variant_id: activeVariant.id, quantity })}
              className="btn-primary flex-1 min-w-[160px]"
            >
              <ShoppingBag className="h-4 w-4" />
              {activeVariant?.in_stock ? 'Add to Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              disabled={!activeVariant?.in_stock || addItem.isPending}
              onClick={handleBuyNow}
              className="btn-secondary flex-1 min-w-[140px]"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => {
                const added = toggleGuestWishlist(product);
                showToast(added ? 'Saved to wishlist' : 'Removed from wishlist');
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-forest/20 bg-white/80 text-forest hover:bg-white transition"
              aria-label="Save to wishlist"
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-forest text-forest' : ''}`} />
            </button>
          </div>

          {/* Shipping & Trust Highlights */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 text-xs text-charcoal-muted">
            <div className="flex items-start gap-2.5 rounded-2xl bg-white/60 p-3.5 border border-forest/10">
              <Truck className="h-4 w-4 text-forest shrink-0 mt-0.5" />
              <span>{product.shipping_info}</span>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-white/60 p-3.5 border border-forest/10">
              <ShieldCheck className="h-4 w-4 text-forest shrink-0 mt-0.5" />
              <span>Cash on Delivery & Online Payment supported with order tracking.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-16">
        <div className="flex flex-wrap gap-2 border-b border-forest/10 pb-3">
          {[
            { id: 'description', label: 'Description' },
            { id: 'ingredients', label: 'Ingredients & Care' },
            { id: 'specs', label: 'Specifications' },
            { id: 'faqs', label: `FAQs (${product.faqs?.length || 0})` },
            { id: 'reviews', label: `Reviews (${reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-forest text-ivory'
                  : 'text-charcoal-muted hover:bg-forest/5 hover:text-forest'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="glass-panel mt-6 rounded-3xl p-6 sm:p-8">
          {activeTab === 'description' && (
            <p className="max-w-3xl text-sm leading-relaxed text-charcoal-muted sm:text-base whitespace-pre-line">
              {product.full_description}
            </p>
          )}

          {activeTab === 'ingredients' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3 text-sm">
              <div>
                <h3 className="font-display text-2xl font-semibold text-forest mb-2">Ingredients</h3>
                <p className="text-charcoal-muted leading-relaxed">{product.ingredients || 'See product packaging.'}</p>
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-forest mb-2">How to Use</h3>
                <p className="text-charcoal-muted leading-relaxed">{product.usage_instructions || 'See product packaging.'}</p>
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-forest mb-2">Storage</h3>
                <p className="text-charcoal-muted leading-relaxed">{product.storage_instructions || 'Store in a cool, dry place.'}</p>
              </div>
            </div>
          )}

          {activeTab === 'specs' && (
            <dl className="divide-y divide-forest/10 max-w-2xl">
              {(product.specifications || []).map((spec) => (
                <div key={spec.id} className="flex flex-col sm:flex-row sm:justify-between gap-1 py-3 text-sm">
                  <dt className="font-semibold text-forest">{spec.label}</dt>
                  <dd className="text-charcoal-muted">{spec.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {activeTab === 'faqs' && (
            <div className="space-y-3 max-w-3xl">
              {(product.faqs || []).map((faq, idx) => (
                <div key={faq.id} className="rounded-2xl border border-forest/10 bg-white/60 overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-semibold text-forest"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                  </button>
                  {openFaq === idx && (
                    <div className="border-t border-forest/10 px-5 py-3 text-sm text-charcoal-muted leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-charcoal-muted">No reviews yet. Be the first to share your experience!</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-forest/10 bg-white/70 p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-forest">{r.author_name}</span>
                        <span className="flex items-center gap-0.5">
                          {Array.from({ length: r.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-champagne text-champagne" />
                          ))}
                        </span>
                      </div>
                      {r.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-forest font-medium">
                          <CheckCircle2 className="h-3 w-3" /> Verified Purchase
                        </span>
                      )}
                      {r.title && <p className="text-sm font-semibold text-charcoal">{r.title}</p>}
                      <p className="text-sm text-charcoal-muted">{r.body}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-forest/10 bg-white/70 p-5 space-y-4">
                  <h3 className="font-display text-2xl font-semibold text-forest">Write a Review</h3>
                  {user ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitReview.mutate();
                      }}
                      className="space-y-3"
                    >
                      <select
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                        className="input-glass"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Title (optional)"
                        value={reviewForm.title}
                        onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                        className="input-glass"
                      />
                      <textarea
                        rows={3}
                        required
                        placeholder="Share how you enjoyed this product..."
                        value={reviewForm.body}
                        onChange={(e) => setReviewForm({ ...reviewForm, body: e.target.value })}
                        className="input-glass"
                      />
                      <button type="submit" disabled={submitReview.isPending} className="btn-primary w-full">
                        Submit Review
                      </button>
                    </form>
                  ) : (
                    <div className="text-sm text-charcoal-muted space-y-3">
                      <p>Sign in to share your verified review.</p>
                      <Link to="/auth/login" className="btn-secondary w-full">Sign In</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {product.related_products?.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-3xl font-bold text-forest">You May Also Like</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.related_products.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/85 p-4 backdrop-blur-md"
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute right-6 top-6 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
              aria-label="Close lightbox"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={activeImage.url}
              alt={product.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-[90vw] rounded-3xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
