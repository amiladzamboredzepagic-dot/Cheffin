import type { Dispatch, SetStateAction } from 'react'
import type { DiscoveryFilters } from '../discovery.data'
import { DiscoveryFilterPanel } from './DiscoveryFilterPanel'

interface DiscoveryFiltersSidebarProps {
  dietaryPreferences: string[]
  customDietaryPreferences: string[]
  cuisines: string[]
  customCuisines: string[]
  difficulties: string[]
  metadataLoading: boolean
  filters: DiscoveryFilters
  onFiltersChange: Dispatch<SetStateAction<DiscoveryFilters>>
}

export function DiscoveryFiltersSidebar({
  dietaryPreferences,
  customDietaryPreferences,
  cuisines,
  customCuisines,
  difficulties,
  metadataLoading,
  filters,
  onFiltersChange,
}: DiscoveryFiltersSidebarProps) {
  return (
    <aside aria-labelledby="discovery-filters">
      <DiscoveryFilterPanel
        dietaryPreferences={dietaryPreferences}
        customDietaryPreferences={customDietaryPreferences}
        cuisines={cuisines}
        customCuisines={customCuisines}
        difficulties={difficulties}
        metadataLoading={metadataLoading}
        filters={filters}
        onFiltersChange={onFiltersChange}
      />
    </aside>
  )
}
