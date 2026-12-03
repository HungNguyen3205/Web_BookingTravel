/** Shown while an admin page loads its data (also gives every route its own Suspense boundary). */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Đang tải">
      <div className="mb-8 h-48 animate-pulse rounded-[28px] bg-night/80" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[22px] bg-white/70" />
        ))}
      </div>
    </div>
  );
}
