import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../../api/client';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const category = searchParams.get('category') || '';
  const ordering = searchParams.get('ordering') || 'popular';
  const page = Number(searchParams.get('page') || 1);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async ({ signal }) => (await api.get('/categories/', { signal })).data,
    staleTime: 120_000,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', 'shop', category, ordering, page, searchParams.get('search') || ''],
    queryFn: async ({ signal }) => {
      const qs = new URLSearchParams();
      if (category) qs.set('category', category);
      if (ordering) qs.set('ordering', ordering);
      if (searchParams.get('search')) qs.set('search', searchParams.get('search'));
      qs.set('page', String(page));
      return (await api.get(`/products/?${qs.toString()}`, { signal })).data;
    },
    staleTime: 60_000,
  });

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const products = data?.results || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne-dark">Complete Collection</p>
        <h1 className="font-display text-4xl font-bold text-forest sm:text-5xl">Shop Organith</h1>
        <p className="max-w-2xl text-sm text-charcoal-muted">
          Pure traditional staples crafted without preservatives — browse by category, pack size, or price.
        </p>
      </div>

      {/* Filter Glass Bar */}
      <div className="glass-panel mb-8 flex flex-col gap-4 rounded-3xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products or ingredients..."
            className="input-glass pl-10"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-forest">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filter:</span>
          </div>
          <select
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="input-glass w-auto py-2 pr-8"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            value={ordering}
            onChange={(e) => updateParam('ordering', e.target.value)}
            className="input-glass w-auto py-2 pr-8"
          >
            <option value="popular">Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {isError ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <h3 className="font-display text-3xl text-forest">Unable to load products</h3>
          <p className="mt-2 text-sm text-charcoal-muted">Please check your connection and try again.</p>
          <button onClick={() => refetch()} className="btn-primary mt-6">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : products.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <h3 className="font-display text-3xl text-forest">No matching products found</h3>
          <p className="mt-2 text-sm text-charcoal-muted">Try clearing your search or choosing another category.</p>
          <button
            onClick={() => {
              setSearchInput('');
              setSearchParams({});
            }}
            className="btn-secondary mt-6"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {data?.total_pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: data.total_pages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => updateParam('page', String(p))}
                  className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
                    p === page
                      ? 'bg-forest text-ivory'
                      : 'glass-panel text-forest hover:bg-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
