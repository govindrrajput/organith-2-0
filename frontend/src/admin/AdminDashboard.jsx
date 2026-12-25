import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Boxes,
  FileText,
  IndianRupee,
  LayoutDashboard,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/format';

const ORDER_STATUSES = [
  'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED',
  'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUND_INITIATED', 'REFUNDED',
];

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'logs', label: 'Logs & Inbox', icon: FileText },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category_id: '',
    short_description: '',
    full_description: '',
    ingredients: '',
    storage_instructions: '',
    variant_name: '500g',
    sku: '',
    regular_price: '',
    sale_price: '',
    stock_quantity: '25',
    image_url: '/images/prod-ghee.svg',
    is_featured: false,
    is_best_seller: false,
    is_weekly_deal: false,
  });
  const [imageFile, setImageFile] = useState(null);

  const user = useAppStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const isStaff = user && ['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'ORDER_MANAGER'].includes(user.role_code);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories/')).data,
    enabled: Boolean(isStaff),
  });

  const dashboardQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard/')).data,
    enabled: Boolean(isStaff),
  });

  const ordersQuery = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: async () => (await api.get('/admin/orders/')).data,
    enabled: Boolean(isStaff) && tab === 'orders',
  });

  const inventoryQuery = useQuery({
    queryKey: ['admin', 'inventory'],
    queryFn: async () => (await api.get('/admin/inventory/')).data,
    enabled: Boolean(isStaff) && tab === 'inventory',
  });

  const productsQuery = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: async () => (await api.get('/admin/products/')).data,
    enabled: Boolean(isStaff) && tab === 'products',
  });

  const couponsQuery = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: async () => (await api.get('/admin/coupons/')).data,
    enabled: Boolean(isStaff) && tab === 'coupons',
  });

  const customersQuery = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: async () => (await api.get('/admin/customers/')).data,
    enabled: Boolean(isStaff) && tab === 'customers',
  });

  const logsQuery = useQuery({
    queryKey: ['admin', 'logs'],
    queryFn: async () => (await api.get('/admin/logs/')).data,
    enabled: Boolean(isStaff) && tab === 'logs',
  });

  const updateOrderStatus = useMutation({
    mutationFn: async ({ order_number, status }) =>
      (await api.patch(`/admin/orders/${order_number}/status/`, { status })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      showToast('Order status updated');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const updateStock = useMutation({
    mutationFn: async ({ id, stock_quantity }) =>
      (await api.patch(`/admin/inventory/${id}/`, { stock_quantity })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      showToast('Inventory updated');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const createProduct = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      Object.entries(newProduct).forEach(([k, v]) => formData.append(k, String(v)));
      if (imageFile) formData.append('image_file', imageFile);
      return (
        await api.post('/admin/products/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      ).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setProductModalOpen(false);
      setImageFile(null);
      setNewProduct({
        name: '',
        category_id: '',
        short_description: '',
        full_description: '',
        ingredients: '',
        storage_instructions: '',
        variant_name: '500g',
        sku: '',
        regular_price: '',
        sale_price: '',
        stock_quantity: '25',
        image_url: '/images/prod-ghee.svg',
        is_featured: false,
        is_best_seller: false,
        is_weekly_deal: false,
      });
      showToast('New product added to store!');
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Could not create product'), 'error'),
  });

  const toggleProductActive = useMutation({
    mutationFn: async ({ id, is_active }) =>
      (await api.patch(`/admin/products/${id}/`, { is_active })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Product visibility updated');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id) => (await api.delete(`/admin/products/${id}/`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showToast('Product deleted');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <h1 className="font-display text-4xl font-bold text-forest">Admin Access Required</h1>
          <p className="text-sm text-charcoal-muted">
            Sign in with an authorized staff account to manage Organith products, inventory, orders, and content.
          </p>
          <Link to="/auth/login" className="btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  const metrics = dashboardQuery.data?.metrics;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Live Operations</p>
          <h1 className="font-display text-4xl font-bold text-forest sm:text-5xl">Admin Dashboard</h1>
        </div>
        <Link to="/" className="btn-secondary text-xs py-2">View Storefront</Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === id ? 'bg-forest text-ivory' : 'glass-panel text-forest hover:bg-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Revenue', val: formatINR(metrics?.total_revenue), icon: IndianRupee },
              { label: 'Total Orders', val: metrics?.total_orders ?? 0, icon: ShoppingBag },
              { label: 'Pending Orders', val: metrics?.pending_orders ?? 0, icon: Package },
              { label: 'Avg Order Value', val: formatINR(metrics?.average_order_value), icon: LayoutDashboard },
              { label: 'Completed Orders', val: metrics?.completed_orders ?? 0, icon: ShoppingBag },
              { label: 'Customers', val: metrics?.total_customers ?? 0, icon: Users },
              { label: 'Active Products', val: metrics?.total_products ?? 0, icon: Boxes },
              { label: 'Subscribers', val: metrics?.newsletter_subscribers ?? 0, icon: FileText },
            ].map(({ label, val, icon: Icon }) => (
              <div key={label} className="glass-panel rounded-3xl p-5 space-y-2">
                <div className="flex items-center justify-between text-charcoal-soft">
                  <span className="text-xs font-medium">{label}</span>
                  <Icon className="h-4 w-4 text-champagne-dark" />
                </div>
                <p className="font-display text-3xl font-bold text-forest tabular-nums">{val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                <h2 className="font-display text-2xl font-bold text-forest">Low Stock Alerts</h2>
              </div>
              {(dashboardQuery.data?.low_stock_products || []).length === 0 ? (
                <p className="text-sm text-charcoal-muted">All SKUs are comfortably stocked.</p>
              ) : (
                <div className="divide-y divide-forest/10 text-sm">
                  {dashboardQuery.data.low_stock_products.map((item) => (
                    <div key={item.inventory_id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-forest">{item.product_name} ({item.variant_name})</p>
                        <p className="text-xs text-charcoal-soft">{item.sku}</p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                        {item.available_quantity} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-forest">Recent Orders</h2>
              {(dashboardQuery.data?.recent_orders || []).length === 0 ? (
                <p className="text-sm text-charcoal-muted">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-forest/10 text-sm">
                  {dashboardQuery.data.recent_orders.map((ord) => (
                    <div key={ord.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-forest">{ord.order_number}</p>
                        <p className="text-xs text-charcoal-soft">{ord.customer_name} • {ord.status_display}</p>
                      </div>
                      <span className="font-bold text-forest tabular-nums">{formatINR(ord.total_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
          <h2 className="mb-4 font-display text-2xl font-bold text-forest">Order Management</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest/10 text-xs uppercase text-charcoal-soft">
              <tr>
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {(ordersQuery.data || []).map((ord) => (
                <tr key={ord.id}>
                  <td className="py-3 pr-4 font-semibold text-forest">{ord.order_number}</td>
                  <td className="py-3 pr-4">
                    <div>{ord.customer_name}</div>
                    <div className="text-xs text-charcoal-soft">{ord.customer_email}</div>
                  </td>
                  <td className="py-3 pr-4 text-xs">{ord.payment_method} ({ord.payment_status})</td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">{formatINR(ord.total_amount)}</td>
                  <td className="py-3">
                    <select
                      value={ord.status}
                      onChange={(e) => updateOrderStatus.mutate({ order_number: ord.order_number, status: e.target.value })}
                      className="input-glass w-auto py-1.5 text-xs"
                    >
                      {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inventory Tab */}
      {tab === 'inventory' && (
        <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
          <h2 className="mb-4 font-display text-2xl font-bold text-forest">Inventory & SKU Stock</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest/10 text-xs uppercase text-charcoal-soft">
              <tr>
                <th className="py-3 pr-4">Product / Variant</th>
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 pr-4">Price</th>
                <th className="py-3 pr-4">Available</th>
                <th className="py-3">Update Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {(inventoryQuery.data || []).map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 pr-4 font-semibold text-forest">
                    {inv.product_name} <span className="font-normal text-charcoal-muted">({inv.variant_name})</span>
                  </td>
                  <td className="py-3 pr-4 text-xs">{inv.sku}</td>
                  <td className="py-3 pr-4 tabular-nums">{formatINR(inv.sale_price)}</td>
                  <td className="py-3 pr-4 tabular-nums font-semibold">
                    <span className={inv.is_low_stock ? 'text-amber-700' : 'text-forest'}>{inv.available_quantity}</span>
                  </td>
                  <td className="py-3 flex gap-2">
                    <button
                      onClick={() => updateStock.mutate({ id: inv.id, stock_quantity: inv.stock_quantity + 10 })}
                      className="btn-secondary py-1 px-3 text-xs"
                    >
                      +10
                    </button>
                    <button
                      onClick={() => updateStock.mutate({ id: inv.id, stock_quantity: Math.max(0, inv.stock_quantity - 1) })}
                      className="btn-secondary py-1 px-3 text-xs"
                    >
                      -1
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="glass-panel rounded-3xl p-6 overflow-x-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-forest">Catalog Products</h2>
              <p className="text-xs text-charcoal-muted">Add new products, toggle visibility, or remove items from the storefront.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newProduct.category_id && categoriesQuery.data?.[0]?.id) {
                  setNewProduct((prev) => ({ ...prev, category_id: String(categoriesQuery.data[0].id) }));
                }
                setProductModalOpen(true);
              }}
              className="btn-primary text-xs py-2.5 px-5"
            >
              <Plus className="h-4 w-4" />
              Add New Product
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest/10 text-xs uppercase text-charcoal-soft">
              <tr>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Variants</th>
                <th className="py-3 pr-4">Starting Price</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {(productsQuery.data || []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image || '/images/prod-ghee.svg'}
                        alt={p.name}
                        className="h-10 w-10 rounded-xl object-cover bg-ivory-warm shrink-0"
                      />
                      <Link to={`/product/${p.slug}`} className="font-semibold text-forest hover:underline">
                        {p.name}
                      </Link>
                    </div>
                  </td>
                  <td className="py-3 pr-4">{p.category}</td>
                  <td className="py-3 pr-4 tabular-nums">{p.variant_count}</td>
                  <td className="py-3 pr-4 tabular-nums font-semibold">{formatINR(p.min_price)}</td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleProductActive.mutate({ id: p.id, is_active: !p.is_active })}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        p.is_active
                          ? 'bg-forest/10 text-forest hover:bg-forest/20'
                          : 'bg-charcoal/10 text-charcoal-soft hover:bg-charcoal/20'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${p.name}"?`)) {
                          deleteProduct.mutate(p.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full p-2 text-charcoal-soft hover:bg-red-50 hover:text-red-600 transition"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add New Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-sm"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-ivory/95 p-6 sm:p-8 shadow-glass-lg"
          >
            <div className="mb-6 flex items-center justify-between border-b border-forest/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Catalog</p>
                <h2 className="font-display text-3xl font-bold text-forest">Add New Product</h2>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-full p-2 text-charcoal-soft hover:bg-forest/5 hover:text-forest"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createProduct.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Product Name *</label>
                  <input
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="e.g. Raw Forest Honey"
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Category *</label>
                  <select
                    required
                    value={newProduct.category_id}
                    onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                    className="input-glass"
                  >
                    <option value="">Select category</option>
                    {(categoriesQuery.data || []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">Short Description *</label>
                <input
                  required
                  value={newProduct.short_description}
                  onChange={(e) => setNewProduct({ ...newProduct, short_description: e.target.value })}
                  placeholder="One-line summary shown on product cards"
                  className="input-glass"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-forest">Full Description</label>
                <textarea
                  rows={3}
                  value={newProduct.full_description}
                  onChange={(e) => setNewProduct({ ...newProduct, full_description: e.target.value })}
                  placeholder="Detailed story, sourcing, and benefits..."
                  className="input-glass"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Pack Size *</label>
                  <input
                    required
                    value={newProduct.variant_name}
                    onChange={(e) => setNewProduct({ ...newProduct, variant_name: e.target.value })}
                    placeholder="500g"
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">MRP (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={newProduct.regular_price}
                    onChange={(e) => setNewProduct({ ...newProduct, regular_price: e.target.value })}
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Sale Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={newProduct.sale_price}
                    onChange={(e) => setNewProduct({ ...newProduct, sale_price: e.target.value })}
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Stock Qty *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={newProduct.stock_quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, stock_quantity: e.target.value })}
                    className="input-glass"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">SKU (optional)</label>
                  <input
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value.toUpperCase() })}
                    placeholder="Auto-generated if blank"
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Upload Product Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="input-glass py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Ingredients</label>
                  <input
                    value={newProduct.ingredients}
                    onChange={(e) => setNewProduct({ ...newProduct, ingredients: e.target.value })}
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-forest">Storage Instructions</label>
                  <input
                    value={newProduct.storage_instructions}
                    onChange={(e) => setNewProduct({ ...newProduct, storage_instructions: e.target.value })}
                    className="input-glass"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium text-forest">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newProduct.is_best_seller}
                    onChange={(e) => setNewProduct({ ...newProduct, is_best_seller: e.target.checked })}
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newProduct.is_featured}
                    onChange={(e) => setNewProduct({ ...newProduct, is_featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newProduct.is_weekly_deal}
                    onChange={(e) => setNewProduct({ ...newProduct, is_weekly_deal: e.target.checked })}
                  />
                  Weekly Highlight
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-forest/10 pt-5">
                <button type="button" onClick={() => setProductModalOpen(false)} className="btn-secondary py-2.5">
                  Cancel
                </button>
                <button type="submit" disabled={createProduct.isPending} className="btn-primary py-2.5">
                  {createProduct.isPending ? 'Saving...' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coupons Tab */}
      {tab === 'coupons' && (
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-forest">Active Coupons</h2>
          <div className="divide-y divide-forest/10 text-sm">
            {(couponsQuery.data || []).map((c) => (
              <div key={c.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-bold text-forest">{c.code}</p>
                  <p className="text-xs text-charcoal-muted">{c.description}</p>
                </div>
                <span className="badge-champagne">{c.usage_count} used</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customers Tab */}
      {tab === 'customers' && (
        <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
          <h2 className="mb-4 font-display text-2xl font-bold text-forest">Users & Roles</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-forest/10 text-xs uppercase text-charcoal-soft">
              <tr>
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3">Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {(customersQuery.data || []).map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-semibold text-forest">{u.full_name}</td>
                  <td className="py-3 pr-4">{u.email}</td>
                  <td className="py-3 pr-4"><span className="badge-champagne">{u.role_name}</span></td>
                  <td className="py-3 text-xs">{u.is_email_verified ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Logs Tab */}
      {tab === 'logs' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold text-forest">Recent Audit Logs</h2>
            <div className="max-h-80 overflow-y-auto divide-y divide-forest/10 text-xs">
              {(logsQuery.data?.audit_logs || []).map((l) => (
                <div key={l.id} className="py-2 flex justify-between gap-2">
                  <span className="font-semibold text-forest">{l.action}</span>
                  <span className="text-charcoal-soft">{l.resource_type} {l.resource_id}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold text-forest">Email Delivery Logs</h2>
            <div className="max-h-80 overflow-y-auto divide-y divide-forest/10 text-xs">
              {(logsQuery.data?.email_logs || []).map((e) => (
                <div key={e.id} className="py-2 flex justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-forest">{e.subject}</p>
                    <p className="text-charcoal-soft">{e.recipient}</p>
                  </div>
                  <span className="badge-champagne shrink-0">{e.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
