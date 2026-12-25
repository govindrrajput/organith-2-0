import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { api } from '../../api/client';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [input, setInput] = useState(query);

  const { data, isLoading } = useQuery({
    queryKey: ['search', query],
    queryFn: async ({ signal }) =>
      (await api.get(`/products/search/?q=${encodeURIComponent(query)}`, { signal })).data,
    staleTime: 30_000,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(input.trim() ? { q: input.trim() } : {});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center mb-10">
        <h1 className="font-display text-4xl font-bold text-forest sm:text-5xl">Search Organith</h1>
        <form onSubmit={handleSubmit} className="mt-6 flex gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search Bilona ghee, jaggery, Aprajita tea..."
              className="input-glass pl-11 py-3"
            />
          </div>
          <button type="submit" className="btn-primary">Search</button>
        </form>

        {data?.popular_searches && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-charcoal-soft">Popular:</span>
            {data.popular_searches.map((term) => (
              <button
                key={term}
                onClick={() => {
                  setInput(term);
                  setSearchParams({ q: term });
                }}
                className="rounded-full border border-forest/15 bg-white/75 px-3 py-1 text-xs font-medium text-forest hover:bg-forest hover:text-ivory transition"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-charcoal-muted">
            {data?.count || 0} result(s){query ? ` for “${query}”` : ''}
          </p>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.results || []).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
