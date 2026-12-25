import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useCart } from '../../hooks/useCart';
import { formatINR } from '../../utils/format';

export default function CartDrawer() {
  const open = useAppStore((s) => s.cartDrawerOpen);
  const setOpen = useAppStore((s) => s.setCartDrawerOpen);
  const { cart, updateItem, removeItem } = useCart();

  const threshold = Number(cart.free_shipping_threshold || 499);
  const remaining = Number(cart.amount_for_free_shipping || 0);
  const progress = Math.min(100, Math.round(((threshold - remaining) / threshold) * 100));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 bg-charcoal/35 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-ivory/95 shadow-glass-lg backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-forest/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-forest" />
                <h2 className="font-display text-2xl font-semibold text-forest">Your Bag</h2>
                <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-semibold text-forest tabular-nums">
                  {cart.item_count}
                </span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-charcoal-soft hover:bg-forest/5 hover:text-forest"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.items.length > 0 && (
              <div className="border-b border-forest/10 bg-forest-50/70 px-6 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-forest">
                  <Truck className="h-4 w-4 shrink-0" />
                  {remaining > 0 ? (
                    <span>Add <strong>{formatINR(remaining)}</strong> more for <strong>Free Shipping</strong></span>
                  ) : (
                    <span>You&apos;ve unlocked <strong>Free Shipping</strong> across India!</span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-forest/15">
                  <div
                    className="h-full rounded-full bg-forest transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-forest/5 text-forest/50">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <h3 className="font-display text-2xl text-forest">Your bag is empty</h3>
                  <p className="mt-1 text-sm text-charcoal-muted">Explore pure Bilona ghee, jaggery, herbal teas, and more.</p>
                  <Link
                    to="/shop"
                    onClick={() => setOpen(false)}
                    className="btn-primary mt-6"
                  >
                    Browse Store
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.items.map((item) => (
                    <div key={item.id} className="glass-card flex gap-4 rounded-2xl p-3">
                      <Link
                        to={`/product/${item.product_slug}`}
                        onClick={() => setOpen(false)}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ivory-warm"
                      >
                        <img
                          src={item.image || '/images/prod-ghee.svg'}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${item.product_slug}`}
                              onClick={() => setOpen(false)}
                              className="truncate text-sm font-semibold text-forest hover:underline"
                            >
                              {item.product_name}
                            </Link>
                            <button
                              onClick={() => removeItem.mutate(item.id)}
                              className="text-charcoal-soft hover:text-red-600 p-1"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-charcoal-muted">{item.variant_name}</p>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-forest/15 bg-white/80">
                            <button
                              onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity - 1 })}
                              className="p-1.5 text-forest hover:bg-forest/5 rounded-l-full"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">{item.quantity}</span>
                            <button
                              onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })}
                              className="p-1.5 text-forest hover:bg-forest/5 rounded-r-full"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-forest tabular-nums">
                            {formatINR(item.line_total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="border-t border-forest/10 bg-white/75 px-6 py-5 backdrop-blur-xl space-y-3">
                <div className="flex justify-between text-sm text-charcoal-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium">{formatINR(cart.subtotal)}</span>
                </div>
                {Number(cart.coupon_discount) > 0 && (
                  <div className="flex justify-between text-sm text-forest">
                    <span>Coupon ({cart.coupon_code})</span>
                    <span className="tabular-nums font-medium">-{formatINR(cart.coupon_discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-charcoal-muted">
                  <span>Shipping</span>
                  <span className="tabular-nums font-medium">
                    {Number(cart.shipping_charge) === 0 ? 'FREE' : formatINR(cart.shipping_charge)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-forest/10 pt-3 text-base font-bold text-forest">
                  <span>Total</span>
                  <span className="tabular-nums">{formatINR(cart.total_amount)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/cart"
                    onClick={() => setOpen(false)}
                    className="btn-secondary text-xs py-2.5"
                  >
                    View Cart
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setOpen(false)}
                    className="btn-primary text-xs py-2.5"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
