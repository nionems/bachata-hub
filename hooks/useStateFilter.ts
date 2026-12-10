'use client'

import { useState, useEffect, useMemo } from 'react'
import { useGeolocation } from './useGeolocation'

interface HasState {
  state: string
}

interface StateFilterOptions {
  useGeolocation?: boolean
  initialState?: string
}

/**
 * Custom hook for filtering a list of items based on a selected state.
 * 
 * @param items - Array of items that include a 'state' property
 * @param options - Configuration options including whether to use geolocation
 * @returns An object with the selectedState, a setter, and the filtered items
 */
export function useStateFilter<T extends HasState>(items: T[], options?: StateFilterOptions) {
  const { useGeolocation: shouldUseGeolocation = true, initialState } = options || {}
  // Skip client-side geo fetch when the server already resolved the state
  const skipGeo = !!initialState
  const { state: geoState, isLoading: isGeoLoading, error: geoError } = useGeolocation()
  const [selectedState, setSelectedState] = useState<string>(initialState || 'all')

  useEffect(() => {
    if (skipGeo) return
    if (shouldUseGeolocation && !isGeoLoading) {
      setSelectedState(geoState)
    }
  }, [geoState, isGeoLoading, shouldUseGeolocation])

  const filteredItems = useMemo(
    () => selectedState === 'all' ? items : items.filter(item => item.state === selectedState),
    [items, selectedState]
  )

  return {
    selectedState,
    setSelectedState,
    filteredItems,
    isGeoLoading: skipGeo ? false : (shouldUseGeolocation ? isGeoLoading : false),
    error: shouldUseGeolocation ? geoError : null
  }
}
