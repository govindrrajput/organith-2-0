import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractErrorMessage } from '../api/client';
import { useAppStore } from '../store/useAppStore';

export function useCart() {
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);

  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: async ({ signal }) => (await api.get('/cart/', { signal })).data,
    staleTime: 30_000,
  });

  const addItem = useMutation({
    mutationFn: async ({ variant_id, quantity = 1 }) =>
      (await api.post('/cart/items/', { variant_id, quantity })).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
      showToast('Added to your bag');
      setCartDrawerOpen(true);
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Could not add item'), 'error'),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, quantity }) => (await api.patch(`/cart/items/${id}/`, { quantity })).data,
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
    onError: (err) => showToast(extractErrorMessage(err, 'Could not update quantity'), 'error'),
  });

  const removeItem = useMutation({
    mutationFn: async (id) => (await api.delete(`/cart/items/${id}/`)).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
      showToast('Item removed');
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Could not remove item'), 'error'),
  });

  const applyCoupon = useMutation({
    mutationFn: async (code) => (await api.post('/cart/coupon/', { code })).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
      showToast(data.coupon_code ? `Coupon ${data.coupon_code} applied!` : 'Coupon removed');
    },
    onError: (err) => showToast(extractErrorMessage(err, 'Invalid coupon code'), 'error'),
  });

  return {
    cart: cartQuery.data || {
      items: [],
      item_count: 0,
      mrp_total: '0.00',
      subtotal: '0.00',
      product_savings: '0.00',
      coupon_code: '',
      coupon_discount: '0.00',
      shipping_charge: '0.00',
      free_shipping_threshold: '499.00',
      amount_for_free_shipping: '499.00',
      total_amount: '0.00',
    },
    isLoading: cartQuery.isLoading,
    addItem,
    updateItem,
    removeItem,
    applyCoupon,
    refetch: cartQuery.refetch,
  };
}
