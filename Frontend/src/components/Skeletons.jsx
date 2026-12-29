export function CardSkeleton({ count = 5 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-3 w-20 rounded-full skeleton" />
            <div className="h-9 w-9 rounded-2xl skeleton" />
          </div>
          <div className="h-8 w-16 rounded-xl skeleton" />
          <div className="h-3 w-24 rounded-full skeleton" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-10 h-10 rounded-2xl skeleton shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <div className="h-3.5 w-2/3 rounded-full skeleton" />
              <div className="h-3 w-1/2 rounded-full skeleton" />
            </div>
          </div>
          <div className="h-6 w-20 rounded-full skeleton hidden sm:block" />
          <div className="h-8 w-24 rounded-xl skeleton" />
        </div>
      ))}
    </div>
  );
}
