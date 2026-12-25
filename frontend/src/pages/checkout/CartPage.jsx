import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { formatINR } from '../../utils/format';

export default function CartPage() {
  const { cart, updateItem, removeItem, applyCoupon } = useCart();
  const [couponInput, setCouponInput] = useState(cart.coupon_code || '');

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="glass-panel rounded-[2rem] p-12 space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest/10 text-forest">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h1 className="font-display text-4xl font-bold text-forest">Your bag is empty</h1>
          <p className="text-sm text-charcoal-muted">Discover our farm-fresh kitchen essentials and wellness blends.</p>
          <Link to="/shop" className="btn-primary mt-4">Explore Store</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-4xl font-bold text-forest sm:text-5xl">Shopping Bag</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="glass-card flex flex-col sm:flex-row gap-5 rounded-3xl p-4">
              <Link to={`/product/${item.product_slug}`} className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-ivory-warm">
                <img src={item.image || '/images/prod-ghee.svg'} alt={item.product_name} className="h-full w-full object-cover" />
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link to={`/product/${item.product_slug}`} className="font-display text-2xl font-semibold text-forest hover:underline">
                      {item.product_name}
                    </Link>
                    <p className="text-xs text-charcoal-muted mt-0.5">
                      Pack: {item.variant_name} • SKU: {item.sku}
                    </p>
                  </div>
                  <button
                    onClick={() => removeItem.mutate(item.id)}
                    className="rounded-full p-2 text-charcoal-soft hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center rounded-full border border-forest/15 bg-white/80">
                    <button onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity - 1 })} className="p-2 text-forest">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                    <button onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })} className="p-2 text-forest">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-forest tabular-nums">{formatINR(item.line_total)}</p>
                    <p className="text-xs text-charcoal-soft tabular-nums">{formatINR(item.sale_price)} each</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-forest">Order Summary</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyCoupon.mutate(couponInput.trim());
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-soft" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon (e.g. PURE10)"
                  className="input-glass pl-9 py-2 text-xs"
                />
              </div>
              <button type="submit" className="btn-secondary py-2 px-4 text-xs">
                Apply
              </button>
            </form>

            {cart.coupon_code && (
              <div className="flex items-center justify-between rounded-xl bg-forest/5 px-3 py-2 text-xs text-forest">
                <span>Applied: <strong>{cart.coupon_code}</strong></span>
                <button onClick={() => { setCouponInput(''); applyCoupon.mutate(''); }} className="underline">
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-2.5 border-t border-forest/10 pt-4 text-sm">
              <div className="flex justify-between text-charcoal-muted">
                <span>MRP Total</span>
                <span className="tabular-nums">{formatINR(cart.mrp_total)}</span>
              </div>
              {Number(cart.product_savings) > 0 && (
                <div className="flex justify-between text-forest">
                  <span>Product Savings</span>
                  <span className="tabular-nums">-{formatINR(cart.product_savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatINR(cart.subtotal)}</span>
              </div>
              {Number(cart.coupon_discount) > 0 && (
                <div className="flex justify-between text-forest font-medium">
                  <span>Coupon Discount</span>
                  <span className="tabular-nums">-{formatINR(cart.coupon_discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span>Shipping</span>
                <span className="tabular-nums font-medium">
                  {Number(cart.shipping_charge) === 0 ? 'FREE' : formatINR(cart.shipping_charge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-forest/10 pt-3 text-lg font-bold text-forest">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(cart.total_amount)}</span>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary w-full">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
