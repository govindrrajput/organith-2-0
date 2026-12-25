import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { api, extractErrorMessage } from '../../api/client';
import { useCart } from '../../hooks/useCart';
import { useAppStore } from '../../store/useAppStore';
import { formatINR, makeIdempotencyKey, toTitleCaseInput } from '../../utils/format';

export default function CheckoutPage() {
  const queryClient = useQueryClient();
  const { cart } = useCart();
  const user = useAppStore((s) => s.user);
  const authLoaded = useAppStore((s) => s.authLoaded);
  const draft = useAppStore((s) => s.checkoutDraft);
  const updateDraft = useAppStore((s) => s.updateCheckoutDraft);
  const clearDraft = useAppStore((s) => s.clearCheckoutDraft);
  const showToast = useAppStore((s) => s.showToast);

  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const idempotencyRef = useRef(makeIdempotencyKey('order'));

  useEffect(() => {
    if (user && !draft.customer_email) {
      updateDraft({
        customer_name: user.full_name || '',
        customer_email: user.email || '',
        customer_phone: user.mobile_number || '',
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || cart.items.length === 0) return;
    setSubmitting(true);
    try {
      const payload = {
        customer_name: draft.customer_name,
        customer_email: draft.customer_email,
        customer_phone: draft.customer_phone,
        payment_method: draft.payment_method,
        notes: draft.notes,
        shipping_address: {
          recipient_name: draft.customer_name,
          phone: draft.customer_phone,
          line1: draft.line1,
          line2: draft.line2,
          city: draft.city,
          state: draft.state,
          postal_code: draft.postal_code,
          country: 'India',
        },
      };
      const res = await api.post('/orders/', payload, {
        headers: { 'Idempotency-Key': idempotencyRef.current },
      });
      setPlacedOrder(res.data);
      clearDraft();
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      idempotencyRef.current = makeIdempotencyKey('order');
      showToast('Order placed successfully!');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not place order. Please review your details.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="glass-panel rounded-[2rem] p-8 sm:p-12 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest/10 text-forest">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Order Confirmed</p>
          <h1 className="font-display text-4xl font-bold text-forest">Thank you, {placedOrder.customer_name}!</h1>
          <p className="text-sm text-charcoal-muted">
            Your order <strong className="text-forest">{placedOrder.order_number}</strong> has been received. A confirmation email has been logged/sent to <strong>{placedOrder.customer_email}</strong>.
          </p>
          <div className="rounded-2xl bg-white/70 border border-forest/10 p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Payment Method</span>
              <span className="font-semibold text-forest">{placedOrder.payment_method}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-muted">Status</span>
              <span className="font-semibold text-forest">{placedOrder.status_display}</span>
            </div>
            <div className="flex justify-between border-t border-forest/10 pt-2 text-base font-bold text-forest">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatINR(placedOrder.total_amount)}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user && (
              <Link to={`/account/orders/${placedOrder.order_number}`} className="btn-primary">
                View Order Details
              </Link>
            )}
            <Link to="/shop" className="btn-secondary">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (authLoaded && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="glass-panel rounded-[2rem] p-10 space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest/10 text-forest">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-4xl font-bold text-forest">Sign in to Checkout</h1>
          <p className="text-sm text-charcoal-muted">
            Please sign in or create an account to place your order. Your cart items will be saved and merged automatically after login.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/auth/login" className="btn-primary">Sign In</Link>
            <Link to="/auth/register" className="btn-secondary">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-12 space-y-4">
          <h1 className="font-display text-4xl font-bold text-forest">Your bag is empty</h1>
          <p className="text-sm text-charcoal-muted">Add items to your bag before checking out.</p>
          <Link to="/shop" className="btn-primary">Go to Shop</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-4xl font-bold text-forest sm:text-5xl">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Details */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-forest">1. Contact Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-forest">Full Name *</label>
                <input
                  required
                  value={draft.customer_name}
                  onChange={(e) => updateDraft({ customer_name: toTitleCaseInput(e.target.value) })}
                  className="input-glass"
                  autoCapitalize="words"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">Email Address *</label>
                <input
                  required
                  type="email"
                  value={draft.customer_email}
                  onChange={(e) => updateDraft({ customer_email: e.target.value })}
                  className="input-glass"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">Mobile Number *</label>
                <input
                  required
                  value={draft.customer_phone}
                  onChange={(e) => updateDraft({ customer_phone: e.target.value })}
                  className="input-glass"
                  placeholder="+91 9XXXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-forest">2. Delivery Address</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-forest">Address Line 1 *</label>
                <input
                  required
                  value={draft.line1}
                  onChange={(e) => updateDraft({ line1: e.target.value })}
                  className="input-glass"
                  placeholder="House / Flat, Building, Street"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-forest">Landmark / Area (optional)</label>
                <input
                  value={draft.line2}
                  onChange={(e) => updateDraft({ line2: e.target.value })}
                  className="input-glass"
                  placeholder="Near landmark or colony"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">City *</label>
                <input
                  required
                  value={draft.city}
                  onChange={(e) => updateDraft({ city: toTitleCaseInput(e.target.value) })}
                  className="input-glass"
                  autoCapitalize="words"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">State *</label>
                <input
                  required
                  value={draft.state}
                  onChange={(e) => updateDraft({ state: toTitleCaseInput(e.target.value) })}
                  className="input-glass"
                  autoCapitalize="words"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">PIN Code *</label>
                <input
                  required
                  value={draft.postal_code}
                  onChange={(e) => updateDraft({ postal_code: e.target.value })}
                  className="input-glass"
                  placeholder="6-digit PIN"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">Country</label>
                <input value="India" disabled className="input-glass opacity-70" />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-forest">3. Payment Method</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateDraft({ payment_method: 'COD' })}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  draft.payment_method === 'COD'
                    ? 'border-forest bg-forest/5'
                    : 'border-forest/15 bg-white/60 hover:bg-white'
                }`}
              >
                <Truck className="h-5 w-5 text-forest mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-forest">Cash on Delivery</p>
                  <p className="text-xs text-charcoal-muted">Pay when your order arrives.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => updateDraft({ payment_method: 'ONLINE' })}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  draft.payment_method === 'ONLINE'
                    ? 'border-forest bg-forest/5'
                    : 'border-forest/15 bg-white/60 hover:bg-white'
                }`}
              >
                <CreditCard className="h-5 w-5 text-forest mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-forest">Online (Razorpay)</p>
                  <p className="text-xs text-charcoal-muted">UPI, Cards, Net Banking (requires gateway keys in .env).</p>
                </div>
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest">Order Notes (optional)</label>
              <textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => updateDraft({ notes: e.target.value })}
                className="input-glass"
                placeholder="Delivery instructions or preferences..."
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="glass-panel sticky top-28 rounded-3xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-forest">Order Summary</h2>
            <div className="max-h-72 overflow-y-auto divide-y divide-forest/10 pr-1">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image || '/images/prod-ghee.svg'}
                      alt={item.product_name}
                      className="h-12 w-12 rounded-xl object-cover shrink-0 bg-ivory-warm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-forest">{item.product_name}</p>
                      <p className="text-xs text-charcoal-muted">{item.variant_name} × {item.quantity}</p>
                    </div>
                  </div>
                  <span className="font-semibold text-forest tabular-nums shrink-0">{formatINR(item.line_total)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-forest/10 pt-4 text-sm">
              <div className="flex justify-between text-charcoal-muted">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(cart.subtotal)}</span>
              </div>
              {Number(cart.coupon_discount) > 0 && (
                <div className="flex justify-between text-forest">
                  <span>Discount ({cart.coupon_code})</span>
                  <span className="tabular-nums">-{formatINR(cart.coupon_discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span>Shipping</span>
                <span className="tabular-nums">{Number(cart.shipping_charge) === 0 ? 'FREE' : formatINR(cart.shipping_charge)}</span>
              </div>
              <div className="flex justify-between border-t border-forest/10 pt-3 text-lg font-bold text-forest">
                <span>Final Total</span>
                <span className="tabular-nums">{formatINR(cart.total_amount)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Placing Order...' : `Place Order • ${formatINR(cart.total_amount)}`}
            </button>
            <p className="text-center text-[11px] text-charcoal-soft">
              All totals and inventory are verified atomically on the server. Protected against duplicate submissions.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
