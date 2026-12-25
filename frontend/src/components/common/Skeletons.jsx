export function ProductCardSkeleton() {
  return (
    <div className="glass-card rounded-3xl p-3">
      <div className="skeleton aspect-square w-full rounded-2xl" />
      <div className="mt-4 space-y-2.5 px-1 pb-2">
        <div className="skeleton h-3 w-20 rounded-full" />
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-4 w-2/3" />
        <div className="flex items-center justify-between pt-2">
          <div className="skeleton h-6 w-24" />
          <div className="skeleton h-9 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="skeleton mb-8 h-4 w-56 rounded-full" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="skeleton aspect-square w-full rounded-3xl" />
          <div className="grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton aspect-square rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="space-y-5">
          <div className="skeleton h-5 w-32 rounded-full" />
          <div className="skeleton h-12 w-4/5" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-10 w-48" />
          <div className="pt-2 space-y-2">
            <div className="skeleton h-4 w-28" />
            <div className="flex gap-3">
              <div className="skeleton h-10 w-24 rounded-full" />
              <div className="skeleton h-10 w-24 rounded-full" />
              <div className="skeleton h-10 w-24 rounded-full" />
            </div>
          </div>
          <div className="flex gap-4 pt-4">
            <div className="skeleton h-12 flex-1 rounded-full" />
            <div className="skeleton h-12 flex-1 rounded-full" />
          </div>
          <div className="skeleton h-32 w-full rounded-2xl mt-4" />
        </div>
      </div>
    </div>
  );
}
