export default function RegionCardSkeleton() {
  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded shimmer" />
          <div className="w-20 h-3 rounded shimmer" />
        </div>
        <div className="w-12 h-5 rounded-full shimmer" />
      </div>
      <div className="px-4 py-3">
        <div className="w-full h-14 rounded shimmer" />
        <div className="flex items-center justify-between mt-3">
          <div className="w-24 h-3 rounded shimmer" />
          <div className="w-24 h-7 rounded-lg shimmer" />
        </div>
      </div>
    </div>
  )
}