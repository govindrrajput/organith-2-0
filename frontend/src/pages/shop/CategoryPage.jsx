import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../api/client';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';

export default function CategoryPage() {
  const { slug } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['category', slug],
    queryFn: async ({ signal }) => (await api.get(`/categories/${slug}/`, { signal })).data,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="skeleton h-48 w-full rounded-[2rem] mb-10" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (isError || !data?.category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-bold text-forest">Category not found</h1>
        <Link to="/shop" className="btn-primary mt-6">Back to Shop</Link>
      </div>
    );
  }

  const { category, products } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/shop" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline">
        <ArrowLeft className="h-4 w-4" /> All Products
      </Link>

      <div className="relative mb-10 overflow-hidden rounded-[2rem] shadow-glass-lg">
        <img
          src={category.resolved_banner || '/images/cat-bestseller.svg'}
          alt={category.name}
          className="h-52 w-full object-cover sm:h-64"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-900/85 via-forest-900/50 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-12 text-ivory">
          <p className="text-xs font-semibold uppercase tracking-widest text-champagne-light">
            {products.length} {products.length === 1 ? 'Product' : 'Products'}
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">{category.name}</h1>
          <p className="mt-2 max-w-xl text-sm text-ivory/85 sm:text-base">{category.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
