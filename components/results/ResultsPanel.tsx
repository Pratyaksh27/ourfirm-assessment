import { Region } from '@/types'
import RegionCard from './RegionCard'
import RegionCardSkeleton from './RegionCardSkeleton'

type Props = {
  regions?: Region[]
  isLoading: boolean
}

const REGION_NAMES: Region['name'][] = ['letterhead', 'signature', 'footer']

export default function ResultsPanel({ regions, isLoading }: Props) {
  return (
    <div className="flex flex-col gap-4 p-6">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        Extracted regions
      </p>
      {isLoading && (
        REGION_NAMES.map((name) => (
          <RegionCardSkeleton key={name} />
        ))
      )}
      {!isLoading && regions && (
        regions.map((region) => (
          <RegionCard key={region.name} region={region} />
        ))
      )}
      {!isLoading && !regions && (
        <p className="text-sm text-gray-400">No results yet.</p>
      )}
    </div>
  )
}