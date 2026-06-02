import { Region } from '@/types'

type Props = {
  region: Region
}

const REGION_META: Record<Region['name'], { label: string; icon: string }> = {
  letterhead: { label: 'Letterhead', icon: '🏢' },
  signature:  { label: 'Signature',  icon: '✍️' },
  footer:     { label: 'Footer',     icon: '📄' },
}

const STATUS_BADGE: Record<Region['status'], { label: string; className: string }> = {
  found:     { label: 'Found',     className: 'bg-emerald-50 text-emerald-700' },
  not_found: { label: 'Not found', className: 'bg-orange-50 text-orange-700' },
  error:     { label: 'Error',     className: 'bg-red-50 text-red-600' },
}

export default function RegionCard({ region }: Props) {
  const meta  = REGION_META[region.name]
  const badge = STATUS_BADGE[region.status]

  const handleDownload = () => {
    if (!region.imageUrl) return
    const a = document.createElement('a')
    a.href = region.imageUrl
    a.download = `${region.name}.png`
    a.click()
  }

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-base">{meta.icon}</span>
          <span className="text-sm font-medium text-gray-800">{meta.label}</span>
        </div>
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${badge.className}`}>
          {badge.label}
        </span>
      </div>
      <div className="px-4 py-3">
        {region.status === 'found' && region.imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={region.imageUrl}
              alt={`Extracted ${meta.label}`}
              className="w-full rounded object-contain bg-gray-50"
            />
            <div className="flex justify-end mt-3">
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 text-xs px-3 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                ↓ Download
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-400 py-3">
            {region.errorMessage ?? 'No region detected in this document.'}
          </p>
        )}
      </div>
    </div>
  )
}