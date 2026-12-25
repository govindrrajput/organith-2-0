import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Package, User as UserIcon } from 'lucide-react';
import { api, extractErrorMessage } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';
import { formatINR } from '../../utils/format';

export function AccountPage() {
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const clearUser = useAppStore((s) => s.clearUser);
  const showToast = useAppStore((s) => s.showToast);

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders/')).data,
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <UserIcon className="mx-auto h-10 w-10 text-forest/50" />
          <h1 className="font-display text-3xl font-bold text-forest">Sign in to your account</h1>
          <Link to="/auth/login" className="btn-primary w-full">Sign In</Link>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout/');
    } finally {
      clearUser();
      showToast('Signed out');
      navigate('/');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">{user.role_name}</p>
          <h1 className="font-display text-4xl font-bold text-forest">{user.full_name}</h1>
          <p className="text-sm text-charcoal-muted">{user.email} • {user.is_email_verified ? 'Verified' : 'Unverified email'}</p>
        </div>
        <button onClick={handleLogout} className="btn-secondary text-xs py-2.5">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-forest" />
          <h2 className="font-display text-3xl font-bold text-forest">Your Orders</h2>
        </div>

        {orders.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <p className="text-sm text-charcoal-muted">You haven&apos;t placed any orders yet.</p>
            <Link to="/shop" className="btn-primary mt-4">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <Link
                key={ord.id}
                to={`/account/orders/${ord.order_number}`}
                className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
              >
                <div>
                  <p className="font-semibold text-forest">{ord.order_number}</p>
                  <p className="text-xs text-charcoal-muted">
                    {new Date(ord.created_at).toLocaleDateString('en-IN')} • {ord.items?.length || 0} item(s) • {ord.payment_method}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="badge-champagne">{ord.status_display}</span>
                  <span className="font-bold text-forest tabular-nums">{formatINR(ord.total_amount)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => (await api.get(`/orders/${id}/`)).data,
  });

  const cancelOrder = useMutation({
    mutationFn: async () => (await api.post(`/orders/${id}/cancel/`)).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['order', id], data);
      showToast('Order cancelled and stock restored.');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading || !order) {
    return <div className="mx-auto max-w-4xl px-4 py-12"><div className="skeleton h-64 rounded-3xl" /></div>;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Order Detail</p>
          <h1 className="font-display text-4xl font-bold text-forest">{order.order_number}</h1>
        </div>
        <span className="badge-champagne">{order.status_display}</span>
      </div>

      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="divide-y divide-forest/10">
          {order.items?.map((item) => (
            <div key={item.id} className="flex justify-between py-3 text-sm">
              <div>
                <p className="font-semibold text-forest">{item.product_name}</p>
                <p className="text-xs text-charcoal-muted">{item.variant_name} × {item.quantity}</p>
              </div>
              <span className="font-semibold text-forest tabular-nums">{formatINR(item.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5 border-t border-forest/10 pt-4 text-sm text-right">
          <div className="text-charcoal-muted">Subtotal: <span className="tabular-nums">{formatINR(order.subtotal)}</span></div>
          {Number(order.discount_amount) > 0 && (
            <div className="text-forest">Discount: -<span className="tabular-nums">{formatINR(order.discount_amount)}</span></div>
          )}
          <div className="text-charcoal-muted">Shipping: <span className="tabular-nums">{Number(order.shipping_charge) === 0 ? 'FREE' : formatINR(order.shipping_charge)}</span></div>
          <div className="text-lg font-bold text-forest">Total: <span className="tabular-nums">{formatINR(order.total_amount)}</span></div>
        </div>
        {['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status) && (
          <div className="pt-2">
            <button onClick={() => cancelOrder.mutate()} className="btn-secondary text-xs text-red-700 border-red-200 hover:bg-red-50">
              Cancel Order
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
